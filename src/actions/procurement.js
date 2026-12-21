"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventAccess } from "@/lib/auth";
import { procurementFields,procurementSchema } from "@/lib/validators/procurement";
import { fieldErrors,readForm } from "@/lib/validators/helpers";
import { getEventReturnPath } from "@/lib/events/return-path";
import { getTodayJakartaDate } from "@/lib/dates";

const empty={message:"",errors:{},values:{}};
const purchasedStatuses=new Set(["purchased","ready"]);
const procurementTypes=new Set(["purchase","borrow","inventory","sponsor"]);

function procurementPaths(eventId,returnPath){
 revalidatePath("/events/"+eventId);
 revalidatePath("/events/"+eventId+"/pengadaan");
 revalidatePath("/events/"+eventId+"/pengadaan/all");
 revalidatePath("/events/"+eventId+"/keuangan");
 revalidatePath("/events/"+eventId+"/sponsors");
 revalidatePath("/panitia/events/"+eventId);
 revalidatePath("/panitia/events/"+eventId+"/pengadaan");
 revalidatePath("/panitia/events/"+eventId+"/pengadaan/all");
 revalidatePath("/panitia/events/"+eventId+"/keuangan");
 revalidatePath("/panitia/events/"+eventId+"/sponsors");
 if(returnPath)revalidatePath(returnPath);
}

function validateTypeAndExpense(parsed,hasLinkedExpense,values){
 const isPurchase=parsed.procurement_type==="purchase";
 if(!isPurchase){
  if(hasLinkedExpense)return {...empty,message:"Item yang sudah terhubung ke Keuangan tidak dapat diubah menjadi Peminjaman atau Inventaris.",values};
  if(["ordered","purchased"].includes(parsed.status))return {...empty,message:"Status Dipesan/Sudah dibeli hanya berlaku untuk jenis Pembelian.",errors:{status:"Pilih status yang sesuai dengan jenis pengadaan."},values};
  return null;
 }

 const shouldSync=purchasedStatuses.has(parsed.status)||hasLinkedExpense;
 if(!shouldSync)return null;
 if(!parsed.actual_unit_price||parsed.actual_unit_price<=0){
  return {...empty,message:"Isi harga aktual lebih dari Rp0 sebelum item berstatus Sudah dibeli atau Siap digunakan.",errors:{actual_unit_price:"Harga aktual wajib lebih dari Rp0 agar tercatat di Keuangan."},values};
 }
 const total=Math.round(parsed.actual_unit_price*parsed.quantity);
 if(!Number.isSafeInteger(total)||total<=0){
  return {...empty,message:"Total pembelian tidak valid. Periksa jumlah dan harga aktual.",errors:{actual_unit_price:"Total pembelian harus lebih dari Rp0 dan tidak melebihi batas nominal."},values};
 }
 return null;
}

export async function saveProcurementItem(eventId,itemId,_prev,formData){
 const access=await requireEventAccess(eventId);
 if(!access)return {...empty,message:"Event tidak ditemukan atau Anda tidak memiliki akses."};
 const {groupId,role,supabase}=access;
 const group={id:groupId};
 const returnPath=getEventReturnPath(eventId,formData,(role==="panitia"?"/panitia/events/":"/events/")+eventId);
 const values=readForm(formData,procurementFields);
 const parsed=procurementSchema.safeParse(values);
 if(!parsed.success)return {...empty,message:"Periksa kembali data kebutuhan perlengkapan.",errors:fieldErrors(parsed.error),values};
 if(!procurementTypes.has(parsed.data.procurement_type))return {...empty,message:"Jenis pengadaan tidak valid.",values};

 const {data:event}=await supabase.from("events").select("id").eq("id",eventId).eq("group_id",group.id).maybeSingle();
 if(!event)return {...empty,message:"Event tidak ditemukan.",values};

 if(parsed.data.pic_member_id){
  const {data:assignment}=await supabase.from("event_members").select("member_id").eq("event_id",eventId).eq("group_id",group.id).eq("member_id",parsed.data.pic_member_id).maybeSingle();
  if(!assignment)return {...empty,message:"PIC harus terdaftar sebagai panitia event ini terlebih dahulu.",values};
 }
 if(parsed.data.category_id){
  const {data:category}=await supabase.from("budget_categories").select("id").eq("id",parsed.data.category_id).eq("event_id",eventId).eq("group_id",group.id).maybeSingle();
  if(!category)return {...empty,message:"Kategori anggaran tidak valid untuk event ini.",errors:{category_id:"Pilih kategori dari event ini."},values};
 }
 let selectedVendor=null;
 let selectedSponsorContribution=null;

 let existingItem=null;
 let existingVendorId=null;
 let hasLinkedExpense=false;
 if(itemId){
  const {data,error:existingError}=await supabase.from("procurement_items").select("id,status,purchased_date,actual_unit_price,procurement_type,returned_at").eq("id",itemId).eq("event_id",eventId).eq("group_id",group.id).maybeSingle();
  if(existingError){
   if(existingError.code==="42703"||existingError.code==="PGRST204")return {...empty,message:"Kolom jenis pengadaan belum tersedia. Terapkan migration 20261126_procurement_types_and_loans.sql terlebih dahulu.",values};
   return {...empty,message:"Gagal memuat data pengadaan yang akan diedit.",values};
  }
  if(!data)return {...empty,message:"Data pengadaan tidak ditemukan.",values};
  existingItem=data;
  const {data:vendorRef,error:vendorRefError}=await supabase.from("procurement_items").select("vendor_id").eq("id",itemId).eq("event_id",eventId).eq("group_id",group.id).maybeSingle();
  if(!vendorRefError)existingVendorId=vendorRef?.vendor_id??null;
  const {data:linked,error:linkedError}=await supabase.from("transactions").select("id").eq("procurement_item_id",itemId).eq("event_id",eventId).eq("group_id",group.id).maybeSingle();
  if(linkedError)return {...empty,message:"Gagal memeriksa hubungan transaksi pengadaan. Pastikan migration integrasi Pengadaan–Keuangan sudah diterapkan.",values};
  hasLinkedExpense=Boolean(linked);
  if(hasLinkedExpense&&!purchasedStatuses.has(parsed.data.status)){
   return {...empty,message:"Pembelian ini sudah tercatat sebagai pengeluaran. Status tidak dapat dikembalikan ke Belum dimulai, Diminta, Dipesan, atau Tidak diperlukan; gunakan Sudah dibeli atau Siap digunakan.",values};
  }
  if(existingItem?.returned_at&&parsed.data.procurement_type!=="borrow"){
   return {...empty,message:"Item yang sudah ditandai dikembalikan tidak dapat diubah jenisnya.",values};
  }
  if(existingItem?.procurement_type==="purchase"&&purchasedStatuses.has(existingItem.status)&&parsed.data.procurement_type!=="purchase"){
   return {...empty,message:"Pembelian yang sudah berstatus Sudah dibeli/Siap digunakan tidak dapat diubah menjadi Peminjaman atau Inventaris. Buat item baru jika barang lain yang dimaksud.",values};
  }
 }

 if(parsed.data.fulfillment_source==="sponsor"){
  if(parsed.data.procurement_type!=="sponsor"||parsed.data.vendor_id||!parsed.data.sponsor_contribution_id){
   return {...empty,message:"Pemenuhan dari Sponsor harus menggunakan jenis Sponsor dan memilih kontribusi non-tunai.",errors:{sponsor_contribution_id:"Pilih kontribusi barang/jasa sponsor dan gunakan jenis Sponsor."},values};
  }
  const {data:contribution,error:contributionError}=await supabase.from("sponsor_contributions").select("id,contribution_type,status,title").eq("id",parsed.data.sponsor_contribution_id).eq("event_id",eventId).eq("group_id",group.id).maybeSingle();
  if(contributionError||!contribution||contribution.contribution_type==="cash"||contribution.status==="cancelled"){
   return {...empty,message:"Kontribusi sponsor tidak tersedia atau bukan kontribusi non-tunai.",errors:{sponsor_contribution_id:"Pilih kontribusi barang, jasa, fasilitas, atau lainnya yang aktif."},values};
  }
  selectedSponsorContribution=contribution;
 }else{
  if(parsed.data.sponsor_contribution_id||parsed.data.procurement_type==="sponsor"){
   return {...empty,message:"Jenis Sponsor harus menggunakan sumber pemenuhan Sponsor.",errors:{fulfillment_source:"Pilih sumber Sponsor untuk item kontribusi sponsor."},values};
  }
  if(parsed.data.fulfillment_source==="vendor"&&!parsed.data.vendor_id){
   return {...empty,message:"Pilih Vendor Event untuk sumber Vendor, atau gunakan sumber Lainnya.",errors:{vendor_id:"Pilih Vendor Event."},values};
  }
 }
 if(parsed.data.vendor_id){
  const {data:eventVendor,error:eventVendorError}=await supabase.from("event_vendors").select("id,status,booking_status").eq("event_id",eventId).eq("group_id",group.id).eq("vendor_id",parsed.data.vendor_id).maybeSingle();
  if(eventVendorError||!eventVendor)return {...empty,message:"Tambahkan Vendor ke menu Vendor Event terlebih dahulu.",errors:{vendor_id:"Vendor harus terhubung ke event ini sebelum digunakan di Pengadaan."},values};
  if((eventVendor.status!=="active"||eventVendor.booking_status==="cancelled")&&parsed.data.vendor_id!==existingVendorId)return {...empty,message:"Vendor yang diarsipkan atau dibatalkan tidak dapat dipilih untuk pengadaan baru.",errors:{vendor_id:"Aktifkan Vendor Event kembali atau pilih Vendor lain."},values};
  const {data:vendor,error:vendorError}=await supabase.from("vendors").select("id,name,status").eq("id",parsed.data.vendor_id).eq("group_id",group.id).maybeSingle();
  if(vendorError||!vendor)return {...empty,message:"Vendor tidak ditemukan pada grup ini.",errors:{vendor_id:"Pilih Vendor dari Master Vendor grup."},values};
  if(vendor.status!=="active"&&parsed.data.vendor_id!==existingVendorId)return {...empty,message:"Vendor arsip tidak dapat dipilih untuk pengadaan baru.",errors:{vendor_id:"Pilih Vendor yang aktif."},values};
  selectedVendor=vendor;
 }

 const expenseError=validateTypeAndExpense(parsed.data,hasLinkedExpense,values);
 if(expenseError)return expenseError;

 const {error:vendorColumnError}=await supabase.from("procurement_items").select("vendor_id").limit(1);
 const hasVendorColumn=!vendorColumnError;
 if(!hasVendorColumn&&parsed.data.vendor_id){
  return {...empty,message:"Master Vendor belum tersedia pada database. Terapkan migration Vendor terlebih dahulu.",errors:{vendor_id:"Migration Master Vendor belum diterapkan."},values};
 }

 const isPurchase=parsed.data.procurement_type==="purchase";
 const isBorrow=parsed.data.procurement_type==="borrow";
 const transitioningToPurchased=isPurchase&&purchasedStatuses.has(parsed.data.status)&&(!existingItem||!purchasedStatuses.has(existingItem.status)||existingItem.procurement_type!=="purchase");
 const payload={
  ...parsed.data,
  supplier:selectedVendor?.name??(selectedSponsorContribution ? selectedSponsorContribution.title : parsed.data.supplier),
  fulfillment_source:parsed.data.fulfillment_source,
  sponsor_contribution_id:selectedSponsorContribution?.id??null,
  est_unit_price:isPurchase?parsed.data.est_unit_price:null,
  actual_unit_price:isPurchase?parsed.data.actual_unit_price:null,
  category_id:isPurchase?parsed.data.category_id:null,
  purchased_date:isPurchase?(parsed.data.purchased_date||existingItem?.purchased_date||(transitioningToPurchased?getTodayJakartaDate():null)):null,
  expected_return_date:isBorrow?parsed.data.expected_return_date:null,
  returned_at:isBorrow?(existingItem?.returned_at??null):null,
  group_id:group.id,
  event_id:eventId
 };
 if(!hasVendorColumn)delete payload.vendor_id;
 const query=itemId
  ?supabase.from("procurement_items").update(payload).eq("id",itemId).eq("event_id",eventId).eq("group_id",group.id).select("id").maybeSingle()
  :supabase.from("procurement_items").insert(payload).select("id").single();
 const {data,error}=await query;
 if(error||!data){
  console.error("[saveProcurementItem]",error?.code,error?.message);
  if(error?.code==="42703"||error?.code==="PGRST204")return {...empty,message:"Kolom jenis pengadaan belum tersedia. Terapkan migration 20261126_procurement_types_and_loans.sql terlebih dahulu.",values};
  if(error?.code==="23514")return {...empty,message:"Data pengadaan tidak sesuai jenisnya. Periksa jenis, status, dan harga.",errors:{status:"Periksa status dan data harga sesuai jenis pengadaan."},values};
  return {...empty,message:"Data perlengkapan gagal disimpan. Periksa kembali datanya.",values};
 }
 procurementPaths(eventId,returnPath);
 redirect(returnPath);
}

export async function markProcurementReturned(formData){
 const eventId=String(formData.get("event_id")||"");
 const itemId=String(formData.get("item_id")||"");
 if(!eventId||!itemId)return;
 const access=await requireEventAccess(eventId);
 if(!access)throw new Error("Akses ditolak.");
 const {groupId,role,supabase}=access;
 const group={id:groupId};
 const returnPath=getEventReturnPath(eventId,formData,(role==="panitia"?"/panitia/events/":"/events/")+eventId);
 const {data:item,error:readError}=await supabase.from("procurement_items").select("id,procurement_type,status,returned_at").eq("id",itemId).eq("event_id",eventId).eq("group_id",group.id).maybeSingle();
 if(readError||!item)redirect(`${returnPath}?procurement_error=item_not_found`);
 if(item.procurement_type!=="borrow"||item.status!=="ready")redirect(`${returnPath}?procurement_error=not_returnable`);
 if(item.returned_at)redirect(returnPath);
 const {error}=await supabase.from("procurement_items").update({returned_at:new Date().toISOString()}).eq("id",itemId).eq("event_id",eventId).eq("group_id",group.id).is("returned_at",null);
 if(error){
  console.error("[markProcurementReturned]",error.code,error.message);
  redirect(`${returnPath}?procurement_error=return_failed`);
 }
 procurementPaths(eventId,returnPath);
 redirect(returnPath);
}

export async function syncProcurementItemToFinance(formData){
 const eventId=String(formData.get("event_id")||"");
 const itemId=String(formData.get("item_id")||"");
 if(!eventId||!itemId)return;
 const access=await requireEventAccess(eventId);
 if(!access)throw new Error("Akses ditolak.");
 const {groupId,role,supabase}=access;
 const group={id:groupId};
 const returnPath=getEventReturnPath(eventId,formData,(role==="panitia"?"/panitia/events/":"/events/")+eventId);
 const {data:item,error:itemError}=await supabase.from("procurement_items").select("id,procurement_type,status,actual_unit_price,purchased_date").eq("id",itemId).eq("event_id",eventId).eq("group_id",group.id).maybeSingle();
 if(itemError)redirect(`${returnPath}?procurement_error=sync_failed`);
 if(!item)redirect(`${returnPath}?procurement_error=item_not_found`);
 if(item.procurement_type!=="purchase")redirect(`${returnPath}?procurement_error=not_purchase`);
 if(!purchasedStatuses.has(item.status))redirect(`${returnPath}?procurement_error=not_purchased`);
 if(!item.actual_unit_price||item.actual_unit_price<=0)redirect(`${returnPath}?procurement_error=missing_actual_price`);
 if(!item.purchased_date)redirect(`${returnPath}?procurement_error=missing_purchase_date`);
 const {error:syncError}=await supabase.rpc("upsert_procurement_expense_for_item",{
  p_item_id:itemId,
  p_event_id:eventId,
  p_group_id:group.id
 });
 if(syncError){
  console.error("[syncProcurementItemToFinance:rpc]",syncError.code,syncError.message);
  redirect(`${returnPath}?procurement_error=sync_failed`);
 }
 procurementPaths(eventId,returnPath);
 redirect(returnPath);
}

export async function deleteProcurementItem(formData){
 const eventId=String(formData.get("event_id")||"");
 const itemId=String(formData.get("item_id")||"");
 if(!eventId||!itemId)return;
 const access=await requireEventAccess(eventId);
 if(!access)throw new Error("Akses ditolak.");
 const {groupId,role,supabase}=access;
 const group={id:groupId};
 const returnPath=getEventReturnPath(eventId,formData,(role==="panitia"?"/panitia/events/":"/events/")+eventId);
 const {error}=await supabase.from("procurement_items").delete().eq("id",itemId).eq("event_id",eventId).eq("group_id",group.id);
 if(error)throw new Error("Data perlengkapan gagal dihapus.");
 procurementPaths(eventId,returnPath);
 redirect(returnPath);
}