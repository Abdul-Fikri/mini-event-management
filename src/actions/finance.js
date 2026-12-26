"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventAccess } from "@/lib/auth";
import { budgetCategoryFields, budgetCategorySchema, transactionFields, transactionSchema } from "@/lib/validators/finance";
import { fieldErrors, readForm } from "@/lib/validators/helpers";
import { getEventReturnPath } from "@/lib/events/return-path";

const empty = { message: "", errors: {}, values: {} };

async function ownedEvent(supabase, eventId, groupId) {
  const { data } = await supabase.from("events").select("id").eq("id", eventId).eq("group_id", groupId).maybeSingle();
  return data;
}

function revalidateFinancePaths(eventId, returnPath) {
  revalidatePath(`/events/${eventId}`);
  revalidatePath(`/events/${eventId}/pengadaan`);
  revalidatePath(`/panitia/events/${eventId}`);
  revalidatePath(`/panitia/events/${eventId}/pengadaan`);
  revalidatePath(`/panitia/events/${eventId}/keuangan`);
  revalidatePath(returnPath);
}

export async function saveBudgetCategory(eventId, categoryId, _prev, formData) {
  const access = await requireEventAccess(eventId);
  if (!access) return { ...empty, message: "Event tidak ditemukan atau Anda tidak memiliki akses." };
  const { groupId, role, supabase } = access;
  const returnPath = getEventReturnPath(eventId, formData, `${role === "panitia" ? "/panitia/events/" : "/events/"}${eventId}`);
  const values = readForm(formData, budgetCategoryFields);
  const parsed = budgetCategorySchema.safeParse(values);
  if (!parsed.success) return { ...empty, message: "Periksa kembali kategori anggaran.", errors: fieldErrors(parsed.error), values };
  if (!await ownedEvent(supabase, eventId, groupId)) return { ...empty, message: "Event tidak ditemukan.", values };
  const payload = { ...parsed.data, group_id: groupId, event_id: eventId };
  const query = categoryId
    ? supabase.from("budget_categories").update(payload).eq("id", categoryId).eq("event_id", eventId).eq("group_id", groupId).select("id").maybeSingle()
    : supabase.from("budget_categories").insert(payload).select("id").single();
  const { data, error } = await query;
  if (error || !data) {
    const message = error?.code === "23505" ? "Nama kategori tersebut sudah digunakan pada event ini." : "Kategori anggaran gagal disimpan.";
    return { ...empty, message, values };
  }
  revalidateFinancePaths(eventId, returnPath);
  redirect(returnPath);
}

export async function deleteBudgetCategory(formData) {
  const eventId = String(formData.get("event_id") || "");
  const categoryId = String(formData.get("category_id") || "");
  if (!eventId || !categoryId) return;
  const access = await requireEventAccess(eventId);
  if (!access) throw new Error("Akses ditolak.");
  const { groupId, role, supabase } = access;
  const returnPath = getEventReturnPath(eventId, formData, `${role === "panitia" ? "/panitia/events/" : "/events/"}${eventId}`);
  const { error } = await supabase.from("budget_categories").delete().eq("id", categoryId).eq("event_id", eventId).eq("group_id", groupId);
  if (error) {
    if (error.code === "23503") redirect(`${returnPath}?finance_error=category_in_use`);
    throw new Error("Kategori anggaran gagal dihapus.");
  }
  revalidateFinancePaths(eventId, returnPath);
  redirect(returnPath);
}

export async function saveTransaction(eventId, transactionId, _prev, formData) {
  const access = await requireEventAccess(eventId);
  if (!access) return { ...empty, message: "Event tidak ditemukan atau Anda tidak memiliki akses." };
  const { groupId, role, supabase } = access;
  const returnPath = getEventReturnPath(eventId, formData, `${role === "panitia" ? "/panitia/events/" : "/events/"}${eventId}`);
  const values = readForm(formData, transactionFields);
  const parsed = transactionSchema.safeParse(values);
  if (!parsed.success) return { ...empty, message: "Periksa kembali data transaksi.", errors: fieldErrors(parsed.error), values };
  if (!await ownedEvent(supabase, eventId, groupId)) return { ...empty, message: "Event tidak ditemukan.", values };
  if (parsed.data.category_id) {
    const { data: category } = await supabase.from("budget_categories").select("id").eq("id", parsed.data.category_id).eq("event_id", eventId).eq("group_id", groupId).maybeSingle();
    if (!category) return { ...empty, message: "Kategori tidak valid untuk event ini.", values };
  }
  if (parsed.data.recorded_by) {
    const { data: member } = await supabase.from("event_members").select("member_id").eq("event_id", eventId).eq("group_id", groupId).eq("member_id", parsed.data.recorded_by).maybeSingle();
    if (!member) return { ...empty, message: "Pencatat transaksi harus terdaftar pada event ini.", values };
  }
  if (transactionId) {
    const { data: existing } = await supabase.from("transactions").select("procurement_item_id,sponsor_receipt_id").eq("id", transactionId).eq("event_id", eventId).eq("group_id", groupId).maybeSingle();
    if (existing?.procurement_item_id) return { ...empty, message: "Transaksi ini berasal dari Pengadaan. Ubah nominal, tanggal, atau kategorinya melalui halaman Pengadaan agar kedua halaman tetap sinkron.", values };
    if (existing?.sponsor_receipt_id) return { ...empty, message: "Transaksi ini berasal dari penerimaan Sponsor. Perubahan dilakukan melalui halaman Sponsor Event agar penerimaan dan Finance tetap sinkron.", values };
  }
  const payload = { ...parsed.data, group_id: groupId, event_id: eventId };
  const query = transactionId
    ? supabase.from("transactions").update(payload).eq("id", transactionId).eq("event_id", eventId).eq("group_id", groupId).select("id").maybeSingle()
    : supabase.from("transactions").insert(payload).select("id").single();
  const { data, error } = await query;
  if (error || !data) return { ...empty, message: "Transaksi gagal disimpan. Periksa kembali datanya.", values };
  revalidateFinancePaths(eventId, returnPath);
  redirect(returnPath);
}

export async function deleteTransaction(formData) {
  const eventId = String(formData.get("event_id") || "");
  const transactionId = String(formData.get("transaction_id") || "");
  if (!eventId || !transactionId) return;
  const access = await requireEventAccess(eventId);
  if (!access) throw new Error("Akses ditolak.");
  const { groupId, role, supabase } = access;
  const returnPath = getEventReturnPath(eventId, formData, `${role === "panitia" ? "/panitia/events/" : "/events/"}${eventId}`);
  const { data: transaction } = await supabase.from("transactions").select("procurement_item_id,sponsor_receipt_id").eq("id", transactionId).eq("event_id", eventId).eq("group_id", groupId).maybeSingle();
  if (transaction?.procurement_item_id) redirect(`${returnPath}?finance_error=procurement_managed`);
  if (transaction?.sponsor_receipt_id) redirect(`${returnPath}?finance_error=sponsor_managed`);
  const { error } = await supabase.from("transactions").delete().eq("id", transactionId).eq("event_id", eventId).eq("group_id", groupId);
  if (error) throw new Error("Transaksi gagal dihapus.");
  revalidateFinancePaths(eventId, returnPath);
  redirect(returnPath);
}
