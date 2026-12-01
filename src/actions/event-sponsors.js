"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireGroup } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const path = (eventId) => `/events/${eventId}/sponsors`;
const textValue = (formData, key, max) => String(formData.get(key) || "").trim().slice(0, max);
const amountValue = (formData, key) => {
  const raw = String(formData.get(key) || "").replace(/[,$\s]/g, "");
  const amount = Number(raw);
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : null;
};
async function validateEvent(supabase, eventId, groupId) {
  const { data } = await supabase.from("events").select("id").eq("id", eventId).eq("group_id", groupId).maybeSingle();
  return data;
}
function refresh(eventId) {
  revalidatePath(path(eventId));
  revalidatePath(`/events/${eventId}`);
  revalidatePath(`/events/${eventId}/keuangan`);
  revalidatePath(`/events/${eventId}/pengadaan`);
}

export async function createEventSponsor(formData) {
  const { owner, group } = await requireGroup();
  const eventId = String(formData.get("event_id") || "");
  const sponsorName = textValue(formData, "sponsor_name", 160);
  const agreedValue = amountValue(formData, "agreed_value");
  if (!eventId || !sponsorName || agreedValue === null) redirect(path(eventId) + "?sponsor_error=invalid");
  const supabase = await createClient();
  if (!await validateEvent(supabase, eventId, group.id)) redirect("/events");
  const { error } = await supabase.from("event_sponsors").insert({
    group_id: group.id, event_id: eventId, sponsor_name: sponsorName,
    contact_name: textValue(formData, "contact_name", 120) || null,
    email: textValue(formData, "email", 254) || null,
    phone: textValue(formData, "phone", 40) || null,
    package_name: textValue(formData, "package_name", 120) || null,
    agreed_value: agreedValue,
    notes: textValue(formData, "notes", 2000) || null,
    created_by: owner.id,
  });
  if (error) {
    console.error("[createEventSponsor]", error.code, error.message);
    redirect(path(eventId) + "?sponsor_error=save_failed");
  }
  refresh(eventId);
  redirect(path(eventId));
}

export async function addSponsorContribution(formData) {
  const { group } = await requireGroup();
  const eventId = String(formData.get("event_id") || "");
  const sponsorId = String(formData.get("event_sponsor_id") || "");
  const type = String(formData.get("contribution_type") || "");
  const title = textValue(formData, "title", 160);
  const estimatedValue = amountValue(formData, "estimated_value");
  const quantityRaw = String(formData.get("quantity") || "").trim();
  const quantity = quantityRaw ? Number(quantityRaw) : null;
  if (!eventId || !sponsorId || !title || estimatedValue === null ||
      !["cash","product","service","facility","other"].includes(type) ||
      (quantity !== null && (!Number.isFinite(quantity) || quantity <= 0 || quantity > 9999999999.99))) {
    redirect(path(eventId) + "?sponsor_error=invalid");
  }
  const supabase = await createClient();
  const { data: sponsor } = await supabase.from("event_sponsors").select("id").eq("id", sponsorId).eq("event_id", eventId).eq("group_id", group.id).maybeSingle();
  if (!sponsor) redirect(path(eventId) + "?sponsor_error=save_failed");
  const { error } = await supabase.from("sponsor_contributions").insert({
    group_id: group.id, event_id: eventId, event_sponsor_id: sponsorId,
    contribution_type: type, title, quantity, unit: textValue(formData, "unit", 40) || null,
    estimated_value: estimatedValue,
    status: String(formData.get("status") || "committed"),
    notes: textValue(formData, "notes", 1000) || null,
  });
  if (error) {
    console.error("[addSponsorContribution]", error.code, error.message);
    redirect(path(eventId) + "?sponsor_error=save_failed");
  }
  refresh(eventId);
  redirect(path(eventId));
}

export async function addSponsorBenefit(formData) {
  const { group } = await requireGroup();
  const eventId = String(formData.get("event_id") || "");
  const sponsorId = String(formData.get("event_sponsor_id") || "");
  const title = textValue(formData, "title", 160);
  if (!eventId || !sponsorId || !title) redirect(path(eventId) + "?sponsor_error=invalid");
  const supabase = await createClient();
  const { data: sponsor } = await supabase.from("event_sponsors").select("id").eq("id", sponsorId).eq("event_id", eventId).eq("group_id", group.id).maybeSingle();
  if (!sponsor) redirect(path(eventId) + "?sponsor_error=save_failed");
  const quantityRaw = String(formData.get("quantity") || "").trim();
  const quantity = quantityRaw ? Number(quantityRaw) : null;
  if (quantity !== null && (!Number.isFinite(quantity) || quantity <= 0)) redirect(path(eventId) + "?sponsor_error=invalid");
  const { error } = await supabase.from("sponsor_benefits").insert({
    group_id: group.id, event_id: eventId, event_sponsor_id: sponsorId,
    title, description: textValue(formData, "description", 1000) || null,
    quantity, unit: textValue(formData, "unit", 40) || null,
    due_date: String(formData.get("due_date") || "") || null,
    notes: textValue(formData, "notes", 1000) || null,
  });
  if (error) {
    console.error("[addSponsorBenefit]", error.code, error.message);
    redirect(path(eventId) + "?sponsor_error=save_failed");
  }
  refresh(eventId);
  redirect(path(eventId));
}

export async function updateSponsorBenefitStatus(formData) {
  const { group } = await requireGroup();
  const eventId = String(formData.get("event_id") || "");
  const benefitId = String(formData.get("benefit_id") || "");
  const status = String(formData.get("status") || "");
  if (!eventId || !benefitId || !["pending","in_progress","completed","not_applicable"].includes(status)) return;
  const supabase = await createClient();
  const { data, error } = await supabase.from("sponsor_benefits").update({ status }).eq("id", benefitId).eq("event_id", eventId).eq("group_id", group.id).select("id").maybeSingle();
  if (error || !data) redirect(path(eventId) + "?sponsor_error=save_failed");
  refresh(eventId);
  redirect(path(eventId));
}

export async function updateEventSponsorStatus(formData) {
  const { group } = await requireGroup();
  const eventId = String(formData.get("event_id") || "");
  const sponsorId = String(formData.get("event_sponsor_id") || "");
  const status = String(formData.get("status") || "");
  if (!eventId || !sponsorId || !["prospect","contacted","negotiating","confirmed","fulfilled","cancelled"].includes(status)) return;
  const supabase = await createClient();
  const { data, error } = await supabase.from("event_sponsors").update({ status }).eq("id", sponsorId).eq("event_id", eventId).eq("group_id", group.id).select("id").maybeSingle();
  if (error || !data) redirect(path(eventId) + "?sponsor_error=save_failed");
  refresh(eventId);
  redirect(path(eventId));
}

export async function recordSponsorCashReceipt(formData) {
  const { owner, group } = await requireGroup();
  const eventId = String(formData.get("event_id") || "");
  const contributionId = String(formData.get("contribution_id") || "");
  const amount = amountValue(formData, "amount");
  const receivedAt = String(formData.get("received_at") || "");
  if (!eventId || !contributionId || amount === null || amount <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(receivedAt)) {
    redirect(path(eventId) + "?sponsor_error=invalid");
  }
  const supabase = await createClient();
  const { data: contribution } = await supabase.from("sponsor_contributions").select("id,contribution_type,estimated_value,title").eq("id", contributionId).eq("event_id", eventId).eq("group_id", group.id).maybeSingle();
  if (!contribution || contribution.contribution_type !== "cash") redirect(path(eventId) + "?sponsor_error=invalid");
  const { data: receipts, error: receiptsError } = await supabase.from("sponsor_receipts").select("amount").eq("contribution_id", contributionId).eq("event_id", eventId).eq("group_id", group.id);
  if (receiptsError) redirect(path(eventId) + "?sponsor_error=save_failed");
  const received = (receipts || []).reduce((sum, receipt) => sum + Number(receipt.amount || 0), 0);
  if (received + amount > Number(contribution.estimated_value)) redirect(path(eventId) + "?sponsor_error=over_receipt");
  const { error } = await supabase.from("sponsor_receipts").insert({
    group_id: group.id, event_id: eventId, contribution_id: contributionId,
    amount, received_at: receivedAt, notes: textValue(formData, "notes", 500) || null,
    recorded_by: owner.id,
  });
  if (error) {
    console.error("[recordSponsorCashReceipt]", error.code, error.message);
    redirect(path(eventId) + "?sponsor_error=save_failed");
  }
  refresh(eventId);
  redirect(path(eventId));
}
