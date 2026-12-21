"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventAccess } from "@/lib/auth";
import { getEventReturnPath } from "@/lib/events/return-path";
import { readForm } from "@/lib/validators/helpers";
import {
  addEventVendorSchema,
  buildEventVendorStatusPayload,
  eventVendorIdSchema,
  setEventVendorStatusSchema,
  updateEventVendorBookingStatusSchema,
} from "@/lib/validators/event-vendor";

const eventVendorPath = (eventId, role = "owner") =>
  (role === "panitia" ? "/panitia/events/" : "/events/") + eventId + "/vendors";

function refreshEventVendorPaths(eventId) {
  revalidatePath("/events/" + eventId + "/vendors");
  revalidatePath("/events/" + eventId);
  revalidatePath("/events/" + eventId + "/pengadaan");
  revalidatePath("/events/" + eventId + "/pengadaan/all");
  revalidatePath("/events/" + eventId + "/keuangan");
  revalidatePath("/panitia/events/" + eventId + "/vendors");
  revalidatePath("/panitia/events/" + eventId);
  revalidatePath("/panitia/events/" + eventId + "/pengadaan");
  revalidatePath("/panitia/events/" + eventId + "/pengadaan/all");
  revalidatePath("/panitia/events/" + eventId + "/keuangan");
}

export async function addVendorToEvent(formData) {
  const eventIdCheck = eventVendorIdSchema.safeParse(String(formData.get("event_id") || ""));
  if (!eventIdCheck.success) return;
  const eventId = eventIdCheck.data;
  const access = await requireEventAccess(eventId);
  if (!access) redirect("/panitia");
  const { user, groupId, role, supabase } = access;
  const returnPath = getEventReturnPath(eventId, formData, eventVendorPath(eventId, role));

  const parsed = addEventVendorSchema.safeParse(
    readForm(formData, ["event_id", "vendor_id", "service_snapshot", "notes"])
  );
  if (!parsed.success) {
    redirect(returnPath + "?vendor_event_error=invalid");
  }

  const { data: event } = await supabase
    .from("events")
    .select("id")
    .eq("id", eventId)
    .eq("group_id", groupId)
    .maybeSingle();
  if (!event) redirect(role === "panitia" ? "/panitia" : "/events");

  const { data: vendor, error: vendorError } = await supabase
    .from("vendors")
    .select("id,status")
    .eq("id", parsed.data.vendor_id)
    .eq("group_id", groupId)
    .maybeSingle();
  if (vendorError || !vendor || vendor.status !== "active") {
    redirect(returnPath + "?vendor_event_error=vendor_unavailable");
  }

  const { error } = await supabase.from("event_vendors").insert({
    group_id: groupId,
    event_id: eventId,
    vendor_id: parsed.data.vendor_id,
    service_snapshot: parsed.data.service_snapshot,
    notes: parsed.data.notes,
    created_by: user.id,
  });

  if (error) {
    console.error("[addVendorToEvent]", error.code, error.message);
    redirect(
      returnPath +
        (error.code === "23505"
          ? "?vendor_event_error=already_added"
          : "?vendor_event_error=save_failed")
    );
  }

  refreshEventVendorPaths(eventId);
  redirect(returnPath);
}

export async function updateEventVendorBookingStatus(formData) {
  const parsed = updateEventVendorBookingStatusSchema.safeParse(
    readForm(formData, ["event_id", "event_vendor_id", "booking_status"])
  );
  if (!parsed.success) return;

  const { event_id: eventId, event_vendor_id: eventVendorId, booking_status: bookingStatus } =
    parsed.data;
  const access = await requireEventAccess(eventId);
  if (!access) redirect("/panitia");
  const { groupId, role, supabase } = access;
  const returnPath = getEventReturnPath(eventId, formData, eventVendorPath(eventId, role));

  const { data, error } = await supabase
    .from("event_vendors")
    .update({ booking_status: bookingStatus })
    .eq("id", eventVendorId)
    .eq("event_id", eventId)
    .eq("group_id", groupId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("[updateEventVendorBookingStatus]", error?.code, error?.message);
    redirect(returnPath + "?vendor_event_error=save_failed");
  }

  refreshEventVendorPaths(eventId);
  redirect(returnPath);
}

export async function setEventVendorStatus(formData) {
  const parsed = setEventVendorStatusSchema.safeParse(
    readForm(formData, ["event_id", "event_vendor_id", "status"])
  );
  if (!parsed.success) return;

  const { event_id: eventId, event_vendor_id: eventVendorId, status } = parsed.data;
  const access = await requireEventAccess(eventId);
  if (!access) redirect("/panitia");
  const { groupId, role, supabase } = access;
  const returnPath = getEventReturnPath(eventId, formData, eventVendorPath(eventId, role));

  let association = null;
  if (status === "active") {
    const { data: currentAssociation, error: associationError } = await supabase
      .from("event_vendors")
      .select("vendor_id,booking_status")
      .eq("id", eventVendorId)
      .eq("event_id", eventId)
      .eq("group_id", groupId)
      .maybeSingle();
    if (associationError || !currentAssociation) {
      if (associationError) {
        console.error("[setEventVendorStatus:lookup]", associationError.code, associationError.message);
      }
      redirect(returnPath + "?vendor_event_error=save_failed");
    }
    association = currentAssociation;

    const { data: vendor, error: vendorError } = await supabase
      .from("vendors")
      .select("status")
      .eq("id", association.vendor_id)
      .eq("group_id", groupId)
      .maybeSingle();
    if (vendorError || !vendor || vendor.status !== "active") {
      redirect(returnPath + "?vendor_event_error=vendor_unavailable");
    }
  }

  const updatePayload = buildEventVendorStatusPayload(status, association);
  const { data, error } = await supabase
    .from("event_vendors")
    .update(updatePayload)
    .eq("id", eventVendorId)
    .eq("event_id", eventId)
    .eq("group_id", groupId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("[setEventVendorStatus]", error?.code, error?.message);
    redirect(returnPath + "?vendor_event_error=save_failed");
  }

  refreshEventVendorPaths(eventId);
  redirect(returnPath);
}
