"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventAccess } from "@/lib/auth";
import { getEventReturnPath } from "@/lib/events/return-path";
import { readForm } from "@/lib/validators/helpers";
import {
  checkSponsorReceiptEligibility,
  eventSponsorSchema,
  eventSponsorStatusSchema,
  sponsorBenefitSchema,
  sponsorBenefitStatusSchema,
  sponsorContributionSchema,
  sponsorReceiptSchema,
} from "@/lib/validators/sponsor";

const path = (eventId, role = "owner") =>
  `${role === "panitia" ? "/panitia/events/" : "/events/"}${eventId}/sponsors`;

async function validateEvent(supabase, eventId, groupId) {
  const { data } = await supabase
    .from("events")
    .select("id")
    .eq("id", eventId)
    .eq("group_id", groupId)
    .maybeSingle();
  return data;
}

function refresh(eventId) {
  revalidatePath(`/events/${eventId}/sponsors`);
  revalidatePath(`/events/${eventId}`);
  revalidatePath(`/events/${eventId}/keuangan`);
  revalidatePath(`/events/${eventId}/pengadaan`);
  revalidatePath(`/panitia/events/${eventId}/sponsors`);
  revalidatePath(`/panitia/events/${eventId}`);
  revalidatePath(`/panitia/events/${eventId}/keuangan`);
  revalidatePath(`/panitia/events/${eventId}/pengadaan`);
}

export async function createEventSponsor(formData) {
  const eventId = String(formData.get("event_id") || "");
  if (!eventId) return;
  const access = await requireEventAccess(eventId);
  if (!access) redirect("/panitia");
  const { user, groupId, role, supabase } = access;
  const returnPath = getEventReturnPath(eventId, formData, path(eventId, role));

  const parsed = eventSponsorSchema.safeParse(
    readForm(formData, [
      "sponsor_name",
      "contact_name",
      "email",
      "phone",
      "package_name",
      "agreed_value",
      "notes",
    ])
  );
  if (!parsed.success) redirect(returnPath + "?sponsor_error=invalid");
  if (!(await validateEvent(supabase, eventId, groupId))) {
    redirect(role === "panitia" ? "/panitia" : "/events");
  }

  const { error } = await supabase.from("event_sponsors").insert({
    group_id: groupId,
    event_id: eventId,
    ...parsed.data,
    created_by: user.id,
  });
  if (error) {
    console.error("[createEventSponsor]", error.code, error.message);
    redirect(returnPath + "?sponsor_error=save_failed");
  }
  refresh(eventId);
  redirect(returnPath);
}

export async function addSponsorContribution(formData) {
  const eventId = String(formData.get("event_id") || "");
  if (!eventId) return;
  const access = await requireEventAccess(eventId);
  if (!access) redirect("/panitia");
  const { groupId, role, supabase } = access;
  const returnPath = getEventReturnPath(eventId, formData, path(eventId, role));

  const parsed = sponsorContributionSchema.safeParse(
    readForm(formData, [
      "event_sponsor_id",
      "contribution_type",
      "title",
      "quantity",
      "unit",
      "estimated_value",
      "status",
      "notes",
    ])
  );
  if (!parsed.success) redirect(returnPath + "?sponsor_error=invalid");

  const { data: sponsor } = await supabase
    .from("event_sponsors")
    .select("id")
    .eq("id", parsed.data.event_sponsor_id)
    .eq("event_id", eventId)
    .eq("group_id", groupId)
    .maybeSingle();
  if (!sponsor) redirect(returnPath + "?sponsor_error=save_failed");

  const { error } = await supabase.from("sponsor_contributions").insert({
    group_id: groupId,
    event_id: eventId,
    ...parsed.data,
  });
  if (error) {
    console.error("[addSponsorContribution]", error.code, error.message);
    redirect(returnPath + "?sponsor_error=save_failed");
  }
  refresh(eventId);
  redirect(returnPath);
}

export async function addSponsorBenefit(formData) {
  const eventId = String(formData.get("event_id") || "");
  if (!eventId) return;
  const access = await requireEventAccess(eventId);
  if (!access) redirect("/panitia");
  const { groupId, role, supabase } = access;
  const returnPath = getEventReturnPath(eventId, formData, path(eventId, role));

  const parsed = sponsorBenefitSchema.safeParse(
    readForm(formData, [
      "event_sponsor_id",
      "title",
      "description",
      "quantity",
      "unit",
      "due_date",
      "notes",
    ])
  );
  if (!parsed.success) redirect(returnPath + "?sponsor_error=invalid");

  const { data: sponsor } = await supabase
    .from("event_sponsors")
    .select("id")
    .eq("id", parsed.data.event_sponsor_id)
    .eq("event_id", eventId)
    .eq("group_id", groupId)
    .maybeSingle();
  if (!sponsor) redirect(returnPath + "?sponsor_error=save_failed");

  const { error } = await supabase.from("sponsor_benefits").insert({
    group_id: groupId,
    event_id: eventId,
    ...parsed.data,
  });
  if (error) {
    console.error("[addSponsorBenefit]", error.code, error.message);
    redirect(returnPath + "?sponsor_error=save_failed");
  }
  refresh(eventId);
  redirect(returnPath);
}

export async function updateSponsorBenefitStatus(formData) {
  const eventId = String(formData.get("event_id") || "");
  if (!eventId) return;
  const parsed = sponsorBenefitStatusSchema.safeParse(
    readForm(formData, ["benefit_id", "status"])
  );
  if (!parsed.success) return;

  const access = await requireEventAccess(eventId);
  if (!access) redirect("/panitia");
  const { groupId, role, supabase } = access;
  const returnPath = getEventReturnPath(eventId, formData, path(eventId, role));

  const { data, error } = await supabase
    .from("sponsor_benefits")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.benefit_id)
    .eq("event_id", eventId)
    .eq("group_id", groupId)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("[updateSponsorBenefitStatus]", error.code, error.message);
    redirect(returnPath + "?sponsor_error=save_failed");
  }
  refresh(eventId);
  redirect(returnPath);
}

export async function updateEventSponsorStatus(formData) {
  const eventId = String(formData.get("event_id") || "");
  if (!eventId) return;
  const parsed = eventSponsorStatusSchema.safeParse(
    readForm(formData, ["event_sponsor_id", "status"])
  );
  if (!parsed.success) return;

  const access = await requireEventAccess(eventId);
  if (!access) redirect("/panitia");
  const { groupId, role, supabase } = access;
  const returnPath = getEventReturnPath(eventId, formData, path(eventId, role));

  const { data, error } = await supabase
    .from("event_sponsors")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.event_sponsor_id)
    .eq("event_id", eventId)
    .eq("group_id", groupId)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("[updateEventSponsorStatus]", error.code, error.message);
    redirect(returnPath + "?sponsor_error=save_failed");
  }
  refresh(eventId);
  redirect(returnPath);
}

export async function recordSponsorCashReceipt(formData) {
  const eventId = String(formData.get("event_id") || "");
  if (!eventId) return;
  const access = await requireEventAccess(eventId);
  if (!access) redirect("/panitia");
  const { user, groupId, role, supabase } = access;
  const returnPath = getEventReturnPath(eventId, formData, path(eventId, role));

  const parsed = sponsorReceiptSchema.safeParse(
    readForm(formData, ["contribution_id", "amount", "received_at", "notes"])
  );
  if (!parsed.success) redirect(returnPath + "?sponsor_error=invalid");

  const { data: contribution, error: contributionError } = await supabase
    .from("sponsor_contributions")
    .select("id,contribution_type,status,estimated_value,title")
    .eq("id", parsed.data.contribution_id)
    .eq("event_id", eventId)
    .eq("group_id", groupId)
    .maybeSingle();
  if (contributionError) {
    console.error("[recordSponsorCashReceipt:contribution]", contributionError.code, contributionError.message);
    redirect(returnPath + "?sponsor_error=save_failed");
  }
  if (!contribution || contribution.contribution_type !== "cash") {
    redirect(returnPath + "?sponsor_error=invalid");
  }
  if (contribution.status === "cancelled") {
    redirect(returnPath + "?sponsor_error=contribution_cancelled");
  }

  const { data: receipts, error: receiptsError } = await supabase
    .from("sponsor_receipts")
    .select("amount")
    .eq("contribution_id", parsed.data.contribution_id)
    .eq("event_id", eventId)
    .eq("group_id", groupId);
  if (receiptsError) {
    console.error("[recordSponsorCashReceipt:receipts]", receiptsError.code, receiptsError.message);
    redirect(returnPath + "?sponsor_error=save_failed");
  }

  const eligibility = checkSponsorReceiptEligibility({
    contribution,
    existingReceipts: receipts || [],
    amount: parsed.data.amount,
  });
  if (!eligibility.ok) {
    redirect(returnPath + `?sponsor_error=${eligibility.errorCode}`);
  }

  const { error } = await supabase.from("sponsor_receipts").insert({
    group_id: groupId,
    event_id: eventId,
    ...parsed.data,
    recorded_by: user.id,
  });
  if (error) {
    console.error("[recordSponsorCashReceipt]", error.code, error.message);
    const errorCode = error.code === "23514" ? "over_receipt" : "save_failed";
    redirect(returnPath + `?sponsor_error=${errorCode}`);
  }
  refresh(eventId);
  redirect(returnPath);
}
