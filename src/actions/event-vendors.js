"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireGroup } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const bookingStatuses = new Set(["planned", "contacted", "booked", "completed", "cancelled"]);
const eventVendorPath = (eventId) => "/events/" + eventId + "/vendors";

function refreshEventVendorPaths(eventId) {
  revalidatePath(eventVendorPath(eventId));
  revalidatePath("/events/" + eventId);
  revalidatePath("/events/" + eventId + "/pengadaan");
  revalidatePath("/events/" + eventId + "/pengadaan/all");
  revalidatePath("/events/" + eventId + "/keuangan");
}

export async function addVendorToEvent(formData) {
  const { owner, group } = await requireGroup();
  const eventId = String(formData.get("event_id") || "");
  const vendorId = String(formData.get("vendor_id") || "");
  const service = String(formData.get("service_snapshot") || "").trim();
  const notes = String(formData.get("notes") || "").trim();

  if (!eventId || !vendorId || service.length > 300 || notes.length > 1000) {
    redirect(eventVendorPath(eventId) + "?vendor_event_error=invalid");
  }

  const supabase = await createClient();
  const { data: event } = await supabase
    .from("events")
    .select("id")
    .eq("id", eventId)
    .eq("group_id", group.id)
    .maybeSingle();
  if (!event) redirect("/events");

  const { data: vendor, error: vendorError } = await supabase
    .from("vendors")
    .select("id,status")
    .eq("id", vendorId)
    .eq("group_id", group.id)
    .maybeSingle();
  if (vendorError || !vendor || vendor.status !== "active") {
    redirect(eventVendorPath(eventId) + "?vendor_event_error=vendor_unavailable");
  }

  const { error } = await supabase.from("event_vendors").insert({
    group_id: group.id,
    event_id: eventId,
    vendor_id: vendorId,
    service_snapshot: service || null,
    notes: notes || null,
    created_by: owner.id,
  });

  if (error) {
    console.error("[addVendorToEvent]", error.code, error.message);
    redirect(eventVendorPath(eventId) + (error.code === "23505" ? "?vendor_event_error=already_added" : "?vendor_event_error=save_failed"));
  }

  refreshEventVendorPaths(eventId);
  redirect(eventVendorPath(eventId));
}

export async function updateEventVendorBookingStatus(formData) {
  const { group } = await requireGroup();
  const eventId = String(formData.get("event_id") || "");
  const eventVendorId = String(formData.get("event_vendor_id") || "");
  const bookingStatus = String(formData.get("booking_status") || "");
  if (!eventId || !eventVendorId || !bookingStatuses.has(bookingStatus)) return;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("event_vendors")
    .update({ booking_status: bookingStatus })
    .eq("id", eventVendorId)
    .eq("event_id", eventId)
    .eq("group_id", group.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("[updateEventVendorBookingStatus]", error?.code, error?.message);
    redirect(eventVendorPath(eventId) + "?vendor_event_error=save_failed");
  }

  refreshEventVendorPaths(eventId);
  redirect(eventVendorPath(eventId));
}

export async function setEventVendorStatus(formData) {
  const { group } = await requireGroup();
  const eventId = String(formData.get("event_id") || "");
  const eventVendorId = String(formData.get("event_vendor_id") || "");
  const status = String(formData.get("status") || "");
  if (!eventId || !eventVendorId || !["active", "archived"].includes(status)) return;

  const supabase = await createClient();
  let association = null;
  if (status === "active") {
    const { data: currentAssociation } = await supabase
      .from("event_vendors")
      .select("vendor_id,booking_status")
      .eq("id", eventVendorId)
      .eq("event_id", eventId)
      .eq("group_id", group.id)
      .maybeSingle();
    association = currentAssociation;
    if (!association) redirect(eventVendorPath(eventId) + "?vendor_event_error=save_failed");
    const { data: vendor } = await supabase
      .from("vendors")
      .select("status")
      .eq("id", association.vendor_id)
      .eq("group_id", group.id)
      .maybeSingle();
    if (!vendor || vendor.status !== "active") {
      redirect(eventVendorPath(eventId) + "?vendor_event_error=vendor_unavailable");
    }
  }
  const updatePayload = { status };
  if (status === "active" && association?.booking_status === "cancelled") {
    updatePayload.booking_status = "planned";
  }
  const { data, error } = await supabase
    .from("event_vendors")
    .update(updatePayload)
    .eq("id", eventVendorId)
    .eq("event_id", eventId)
    .eq("group_id", group.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("[setEventVendorStatus]", error?.code, error?.message);
    redirect(eventVendorPath(eventId) + "?vendor_event_error=save_failed");
  }

  refreshEventVendorPaths(eventId);
  redirect(eventVendorPath(eventId));
}
