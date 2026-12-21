import { notFound } from "next/navigation";
import { requireGroup, requirePanitia } from "@/lib/auth";
import { getEffectiveEventStatus } from "@/lib/events/status";
import { createClient } from "@/lib/supabase/server";

export async function getEventContext(eventId) {
  const { group } = await requireGroup();
  const supabase = await createClient();
  const { data: event, error } = await supabase
    .from("events")
    .select("*, coordinator:members(full_name)")
    .eq("id", eventId)
    .eq("group_id", group.id)
    .maybeSingle();

  if (error) throw new Error("Gagal memuat data event.");
  if (!event) notFound();

  return {
    event: {
      ...event,
      effective_status: getEffectiveEventStatus(event),
    },
    group,
    supabase,
  };
}

export async function getPanitiaEventContext(eventId) {
  const { member, supabase } = await requirePanitia();
  const { data: assignment, error: assignmentError } = await supabase
    .from("event_members")
    .select("id,division_id,division,position_title,responsibility")
    .eq("event_id", eventId)
    .eq("member_id", member.id)
    .eq("group_id", member.group_id)
    .maybeSingle();

  if (assignmentError) throw new Error("Gagal memeriksa keanggotaan event.");
  if (!assignment) notFound();

  const { data: event, error } = await supabase
    .from("events")
    .select("*, coordinator:members(full_name)")
    .eq("id", eventId)
    .eq("group_id", member.group_id)
    .maybeSingle();

  if (error) throw new Error("Gagal memuat data event.");
  if (!event) notFound();

  return {
    event: {
      ...event,
      effective_status: getEffectiveEventStatus(event),
    },
    member,
    assignment,
    groupId: member.group_id,
    supabase,
  };
}
