"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireGroup } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getEventReturnPath } from "@/lib/events/return-path";
import { fieldErrors, readForm } from "@/lib/validators/helpers";
import {
  eventDivisionEventIdSchema,
  eventDivisionFields,
  eventDivisionIdSchema,
  eventDivisionSchema,
} from "@/lib/validators/event-division";

const empty = { message: "", errors: {}, values: {} };

async function verifyEvent(supabase, eventId, groupId) {
  const { data, error } = await supabase
    .from("events")
    .select("id")
    .eq("id", eventId)
    .eq("group_id", groupId)
    .maybeSingle();
  return { data, error };
}

function refreshDivisionPaths(eventId) {
  revalidatePath(`/events/${eventId}`);
  revalidatePath(`/events/${eventId}/panitia`);
  revalidatePath(`/events/${eventId}/panitia/divisions`);
  revalidatePath(`/events/${eventId}/panitia/committee`);
  revalidatePath("/panitia");
  revalidatePath(`/panitia/events/${eventId}`);
}

export async function saveEventDivision(eventId, divisionId, _prev, formData) {
  if (
    !eventDivisionEventIdSchema.safeParse(eventId).success ||
    !eventDivisionIdSchema.safeParse(divisionId ?? null).success
  ) {
    return { ...empty, message: "ID event atau divisi tidak valid." };
  }

  const { group } = await requireGroup();
  const returnPath = getEventReturnPath(eventId, formData);
  const values = readForm(formData, eventDivisionFields);
  const parsed = eventDivisionSchema.safeParse(values);

  if (!parsed.success) {
    return {
      ...empty,
      message: "Periksa kembali data divisi.",
      errors: fieldErrors(parsed.error),
      values,
    };
  }

  const supabase = await createClient();
  const { data: event, error: eventError } = await verifyEvent(
    supabase,
    eventId,
    group.id
  );
  if (eventError) {
    console.error("[saveEventDivision:event]", eventError.code, eventError.message);
    return { ...empty, message: "Event gagal diverifikasi. Coba lagi.", values };
  }
  if (!event) {
    return { ...empty, message: "Event tidak ditemukan.", values };
  }

  const payload = {
    ...parsed.data,
    event_id: eventId,
    group_id: group.id,
  };
  const query = divisionId
    ? supabase.from("event_divisions")
        .update(payload)
        .eq("id", divisionId)
        .eq("event_id", eventId)
        .eq("group_id", group.id)
        .select("id")
        .maybeSingle()
    : supabase.from("event_divisions")
        .insert(payload)
        .select("id")
        .single();

  const { data, error } = await query;
  if (error || !data) {
    console.error("[saveEventDivision]", error?.code, error?.message);
    return {
      ...empty,
      message: error?.code === "23505"
        ? "Nama divisi tersebut sudah digunakan pada event ini."
        : "Divisi gagal disimpan. Periksa kembali lalu coba lagi.",
      values,
    };
  }

  refreshDivisionPaths(eventId);
  revalidatePath(returnPath);
  redirect(returnPath);
}

export async function deleteEventDivision(eventId, divisionId, _prev, formData) {
  if (
    !eventDivisionEventIdSchema.safeParse(eventId).success ||
    !eventDivisionIdSchema.safeParse(divisionId).success
  ) {
    return { ...empty, message: "ID event atau divisi tidak valid." };
  }

  const { group } = await requireGroup();
  const returnPath = getEventReturnPath(eventId, formData);
  const supabase = await createClient();

  const { data: event, error: eventError } = await verifyEvent(
    supabase,
    eventId,
    group.id
  );
  if (eventError) {
    console.error("[deleteEventDivision:event]", eventError.code, eventError.message);
    return { ...empty, message: "Event gagal diverifikasi. Coba lagi." };
  }
  if (!event) {
    return { ...empty, message: "Event tidak ditemukan." };
  }

  const { data, error } = await supabase
    .from("event_divisions")
    .delete()
    .eq("id", divisionId)
    .eq("event_id", eventId)
    .eq("group_id", group.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("[deleteEventDivision]", error.code, error.message);
    return { ...empty, message: "Divisi gagal dihapus. Coba muat ulang halaman." };
  }
  if (!data) return { ...empty, message: "Divisi tidak ditemukan." };

  refreshDivisionPaths(eventId);
  revalidatePath(returnPath);
  redirect(returnPath);
}
