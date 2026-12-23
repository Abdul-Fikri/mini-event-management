"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { updateTaskStatus } from "@/actions/tasks";
import TaskForm from "@/components/events/TaskForm";
import { Button } from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import TaskKanbanColumn from "@/components/events/tasks/TaskKanbanColumn";
import { TASK_KANBAN_STATUSES } from "@/lib/events/task-kanban";

export default function TaskKanbanBoard({ eventId, tasks, members, eventBasePath = `/events/${eventId}` }) {
  const [boardTasks, setBoardTasks] = useState(tasks);
  const [prevTasks, setPrevTasks] = useState(tasks);
  if (prevTasks !== tasks) {
    setPrevTasks(tasks);
    setBoardTasks(tasks);
  }
  const [activeTask, setActiveTask] = useState(null);
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dropTargetStatus, setDropTargetStatus] = useState(null);
  const [pendingTaskIds, setPendingTaskIds] = useState(() => new Set());
  const pendingTaskIdsRef = useRef(new Set());
  const [feedback, setFeedback] = useState("");
  const basePath = `${eventBasePath}/tugas`;
  const memberById = new Map(members.map((member) => [member.id, member]));

  async function changeTaskStatus(taskId, nextStatus) {
    const task = boardTasks.find((item) => item.id === taskId);
    if (!task || task.status === nextStatus || pendingTaskIdsRef.current.has(taskId)) return;

    // Optimistically move the card before waiting for the Server Action round-trip.
    pendingTaskIdsRef.current.add(taskId);
    setPendingTaskIds(new Set(pendingTaskIdsRef.current));
    setBoardTasks((current) =>
      current.map((item) => item.id === taskId ? { ...item, status: nextStatus } : item)
    );
    setDraggedTaskId(null);
    setDropTargetStatus(null);
    setFeedback("");

    const rollback = () => {
      setBoardTasks((current) =>
        current.map((item) => item.id === taskId ? { ...item, status: task.status } : item)
      );
    };

    try {
      const result = await updateTaskStatus(eventId, taskId, nextStatus);
      if (!result?.success) {
        rollback();
        setFeedback(result?.message || "Status tugas gagal diperbarui. Status dikembalikan.");
      }
    } catch {
      rollback();
      setFeedback("Status tugas gagal diperbarui. Periksa koneksi lalu coba lagi.");
    } finally {
      pendingTaskIdsRef.current.delete(taskId);
      setPendingTaskIds(new Set(pendingTaskIdsRef.current));
    }
  }

  function handleDragStart(event, taskId) {
    if (event.target.closest?.("button, a, select, input, textarea, form")) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", taskId);
    setDraggedTaskId(taskId);
    setFeedback("");
  }

  function handleDrop(event, status) {
    event.preventDefault();
    const taskId = event.dataTransfer.getData("text/plain") || draggedTaskId;
    setDropTargetStatus(null);
    if (taskId) changeTaskStatus(taskId, status);
  }

  return (
    <section className="management-panel space-y-5 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Papan Kanban Tugas</h2>
          <p className="mt-1 max-w-2xl text-sm text-zinc-600">
            Pantau progres pekerjaan berdasarkan status. Tarik kartu ke kolom lain untuk memperbarui status tugas.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`${basePath}/all`}
            className="inline-flex items-center rounded-xl border border-[#D7E5F1] bg-[#EDF4FA] px-3.5 py-2.5 text-sm font-semibold text-[#32628E] transition-colors hover:bg-[#E5EFF8]"
          >
            Detail seluruh tugas
          </Link>
          <Button type="button" onClick={() => setActiveTask({ mode: "add" })}>
            + Tambah tugas
          </Button>
        </div>
      </div>

      {feedback ? (
        <p role="status" aria-live="polite" className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {feedback}
        </p>
      ) : null}



      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {TASK_KANBAN_STATUSES.map((status) => (
          <TaskKanbanColumn
            key={status.key}
            eventId={eventId}
            status={status}
            tasks={boardTasks}
            memberById={memberById}
            basePath={basePath}
            isDropTarget={dropTargetStatus === status.key}
            draggedTaskId={draggedTaskId}
            pendingTaskIds={pendingTaskIds}
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setDropTargetStatus(status.key);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setDropTargetStatus(null);
              }
            }}
            onDrop={handleDrop}
            onDragStart={handleDragStart}
            onDragEnd={() => {
              setDraggedTaskId(null);
              setDropTargetStatus(null);
            }}
            onChangeStatus={changeTaskStatus}
            onEdit={setActiveTask}
          />
        ))}
      </div>

      <p className="text-xs text-zinc-500">
        {boardTasks.length} tugas · {boardTasks.filter((task) => task.status === "done").length} selesai · Drag kartu untuk memindahkan status, atau gunakan pilihan status pada kartu.
      </p>
      <Modal
        open={Boolean(activeTask)}
        onClose={() => setActiveTask(null)}
        title={activeTask?.mode === "edit" ? "Edit tugas" : "Tambah tugas"}
        description={activeTask?.mode === "edit" ? "Perbarui informasi tugas tanpa meninggalkan papan Kanban." : "Tambahkan tugas baru ke papan Kanban event."}
      >
        {activeTask ? <TaskForm key={activeTask.mode === "edit" ? activeTask.task.id : "new-kanban-task"} eventId={eventId} members={members} task={activeTask.task ?? null} returnTo={basePath} /> : null}
      </Modal>
    </section>
  );
}
