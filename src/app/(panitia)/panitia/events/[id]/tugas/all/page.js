import { getPanitiaEventContext } from "@/lib/events/get-event-context";
import { getEventRoster } from "@/lib/events/get-event-roster";
import TaskSection from "@/components/events/TaskSection";

export const metadata = { title: "Semua Tugas Event" };

export default async function PanitiaAllTasksPage({ params }) {
  const { id } = await params;
  const { groupId, supabase } = await getPanitiaEventContext(id);
  const [{ data: tasks, error: taskError }, { activeMembers }] = await Promise.all([
    supabase
      .from("tasks")
      .select("*")
      .eq("event_id", id)
      .eq("group_id", groupId)
      .order("due_date")
      .order("created_at"),
    getEventRoster({
      supabase,
      eventId: id,
      groupId,
      errorMessage: "Gagal memuat daftar penanggung jawab tugas.",
    }),
  ]);
  if (taskError) throw new Error("Gagal memuat seluruh tugas event.");

  return (
    <TaskSection
      eventId={id}
      tasks={tasks ?? []}
      members={activeMembers}
      eventBasePath={`/panitia/events/${id}`}
    />
  );
}
