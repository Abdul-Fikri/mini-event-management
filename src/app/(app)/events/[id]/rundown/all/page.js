import { getEventContext } from "@/lib/events/get-event-context";
import { getEventRoster } from "@/lib/events/get-event-roster";
import ScheduleSection from "@/components/events/ScheduleSection";

export const metadata = { title: "Semua Rundown Event" };

export default async function AllSchedulePage({ params }) {
  const { id } = await params;
  const { group, event, supabase } = await getEventContext(id);
  const [{ data: schedule, error: scheduleError }, { activeMembers }] = await Promise.all([
    supabase
      .from("schedule_items")
      .select("*")
      .eq("event_id", id)
      .eq("group_id", group.id)
      .order("item_date")
      .order("start_time")
      .order("sort_order"),
    getEventRoster({
      supabase,
      eventId: id,
      groupId: group.id,
      errorMessage: "Gagal memuat daftar PIC rundown.",
    }),
  ]);
  if (scheduleError) throw new Error("Gagal memuat seluruh rundown event.");

  return (
    <ScheduleSection
      eventId={id}
      eventStartDate={event.start_date}
      schedule={schedule ?? []}
      members={activeMembers}
      standalone
    />
  );
}
