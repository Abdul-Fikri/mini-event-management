import { getPanitiaEventContext } from "@/lib/events/get-event-context";
import { getEventRoster } from "@/lib/events/get-event-roster";
import TaskKanbanBoard from "@/components/events/TaskKanbanBoard";

export const metadata = { title: "Tugas Event" };

export default async function PanitiaTasksPage({ params }) {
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
  if (taskError) throw new Error("Gagal memuat tugas event.");

  return (
    <TaskKanbanBoard
      eventId={id}
      tasks={tasks ?? []}
      members={activeMembers}
      eventBasePath={`/panitia/events/${id}`}
    />
  );
}
