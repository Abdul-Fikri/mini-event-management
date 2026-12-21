"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventAccess } from "@/lib/auth";
import {
 scheduleEventIdSchema,
 scheduleFields,
 scheduleItemIdSchema,
 scheduleSchema,
} from "@/lib/validators/schedule";
import { fieldErrors,readForm } from "@/lib/validators/helpers";
import { getEventReturnPath } from "@/lib/events/return-path";
const empty={message:"",errors:{},values:{}};

function revalidateSchedulePaths(eventId,returnPath){
 revalidatePath("/events/"+eventId);
 revalidatePath("/panitia/events/"+eventId);
 revalidatePath("/panitia/events/"+eventId+"/rundown");
 revalidatePath(returnPath);
}

function readDeleteIds(formData){
 return {
  eventId:String(formData.get("event_id")||""),
  itemId:String(formData.get("item_id")||""),
 };
}

export async function saveScheduleItem(eventId,itemId,_prev,formData){
 const parsedEventId=scheduleEventIdSchema.safeParse(eventId);
 const parsedItemId=scheduleItemIdSchema.safeParse(itemId??null);
 if(!parsedEventId.success||!parsedItemId.success)return {...empty,message:"ID event atau kegiatan rundown tidak valid."};
 const access=await requireEventAccess(eventId);
 if(!access)return {...empty,message:"Event tidak ditemukan atau Anda tidak memiliki akses."};
 const {groupId,role,supabase}=access;
 const returnPath=getEventReturnPath(eventId,formData,(role==="panitia"?"/panitia/events/":"/events/")+eventId);
 const values=readForm(formData,scheduleFields); const parsed=scheduleSchema.safeParse(values);
 if(!parsed.success)return {...empty,message:"Periksa kembali data rundown.",errors:fieldErrors(parsed.error),values};
 const {data:event,error:eventError}=await supabase.from("events").select("id,start_date,end_date").eq("id",eventId).eq("group_id",groupId).maybeSingle();
 if(eventError){console.error("[saveScheduleItem:event]",eventError.code,eventError.message);return {...empty,message:"Data event gagal dimuat. Coba lagi.",values};}
 if(!event)return {...empty,message:"Event tidak ditemukan.",values};
 if(parsed.data.item_date<event.start_date||(event.end_date&&parsed.data.item_date>event.end_date))return {...empty,message:"Tanggal kegiatan harus berada dalam rentang tanggal event.",values};
 if(parsed.data.pic_member_id){
  const {data:assignment,error:assignmentError}=await supabase.from("event_members").select("member_id").eq("event_id",eventId).eq("group_id",groupId).eq("member_id",parsed.data.pic_member_id).maybeSingle();
  if(assignmentError){console.error("[saveScheduleItem:roster]",assignmentError.code,assignmentError.message);return {...empty,message:"Data panitia event gagal dimuat. Coba lagi.",values};}
  if(!assignment)return {...empty,message:"PIC harus terdaftar sebagai panitia event ini terlebih dahulu.",values};
 }
 let sort_order=0;
 if(!itemId){
  const {data:last,error:lastError}=await supabase.from("schedule_items").select("sort_order").eq("event_id",eventId).eq("group_id",groupId).order("sort_order",{ascending:false}).limit(1).maybeSingle();
  if(lastError){console.error("[saveScheduleItem:sort-order]",lastError.code,lastError.message);return {...empty,message:"Urutan kegiatan gagal dimuat. Coba lagi.",values};}
  sort_order=(last?.sort_order??-1)+1;
 }
 const payload={...parsed.data,group_id:groupId,event_id:eventId,...(!itemId?{sort_order}:{})};
 const query=itemId?supabase.from("schedule_items").update(payload).eq("id",itemId).eq("event_id",eventId).eq("group_id",groupId).select("id").maybeSingle():supabase.from("schedule_items").insert(payload).select("id").single();
 const {data,error}=await query;
 if(error||!data){console.error("[saveScheduleItem]",error?.code,error?.message);return {...empty,message:"Kegiatan rundown gagal disimpan. Coba periksa kembali datanya.",values};}
 revalidateSchedulePaths(eventId,returnPath);redirect(returnPath);
}

export async function deleteScheduleItem(formData){
 const {eventId,itemId}=readDeleteIds(formData);
 if(!scheduleEventIdSchema.safeParse(eventId).success||!scheduleItemIdSchema.safeParse(itemId).success)throw new Error("ID event atau kegiatan rundown tidak valid.");
 const access=await requireEventAccess(eventId);if(!access)throw new Error("Event tidak ditemukan atau Anda tidak memiliki akses.");
 const {groupId,role,supabase}=access;
 const returnPath=getEventReturnPath(eventId,formData,(role==="panitia"?"/panitia/events/":"/events/")+eventId);
 const {data,error}=await supabase.from("schedule_items").delete().eq("id",itemId).eq("event_id",eventId).eq("group_id",groupId).select("id").maybeSingle();
 if(error){console.error("[deleteScheduleItem]",error.code,error.message);throw new Error("Kegiatan rundown gagal dihapus.");}
 if(!data)throw new Error("Kegiatan rundown tidak ditemukan.");
 revalidateSchedulePaths(eventId,returnPath);redirect(returnPath);
}
