"use client";

import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  Clock3,
} from "lucide-react";
import TaskKanbanCard from "@/components/events/tasks/TaskKanbanCard";

const COLUMN_PRESENTATION = {
  todo: {
    icon: CircleDashed,
    column: "border-slate-200 bg-slate-50",
    heading: "bg-slate-100 text-slate-800",
    count: "bg-slate-200 text-slate-700",
    accent: "border-l-slate-400",
  },
  in_progress: {
    icon: Clock3,
    column: "border-blue-200 bg-blue-50/60",
    heading: "bg-blue-100 text-blue-800",
    count: "bg-blue-200 text-blue-800",
    accent: "border-l-blue-500",
  },
  done: {
    icon: CheckCircle2,
    column: "border-emerald-200 bg-emerald-50/60",
    heading: "bg-emerald-100 text-emerald-800",
    count: "bg-emerald-200 text-emerald-800",
    accent: "border-l-emerald-500",
  },
  blocked: {
    icon: AlertTriangle,
    column: "border-rose-200 bg-rose-50/60",
    heading: "bg-rose-100 text-rose-800",
    count: "bg-rose-200 text-rose-800",
    accent: "border-l-rose-500",
  },
};

export default function TaskKanbanColumn({
  eventId,
  status,
  tasks,
  memberById,
  basePath,
  isDropTarget,
  draggedTaskId,
  pendingTaskIds,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragStart,
  onDragEnd,
  onChangeStatus,
  onEdit,
}) {
  const presentation =
    COLUMN_PRESENTATION[status.key] || COLUMN_PRESENTATION.todo;
  const Icon = presentation.icon;
  const statusTasks = tasks.filter((task) => task.status === status.key);

  return (
    <section
      aria-label={status.label}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={(event) => onDrop(event, status.key)}
      className={`min-h-72 rounded-xl border p-3 transition ${presentation.column} ${isDropTarget ? "ring-2 ring-[#A9C4DC] ring-offset-2" : ""}`}
    >
      <div
        className={`mb-3 flex items-center justify-between gap-2 rounded-lg px-3 py-2 ${presentation.heading}`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Icon size={18} strokeWidth={2.3} aria-hidden="true" />
          <h3 className="truncate text-sm font-semibold">{status.label}</h3>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${presentation.count}`}
        >
          {statusTasks.length}
        </span>
      </div>

      <div className="space-y-3">
        {statusTasks.map((task) => (
          <TaskKanbanCard
            key={task.id}
            eventId={eventId}
            task={task}
            status={presentation}
            memberName={
              memberById.get(task.assigned_to)?.full_name
            }
            basePath={basePath}
            isPending={pendingTaskIds.has(task.id)}
            isDragged={draggedTaskId === task.id}
            onChangeStatus={onChangeStatus}
            onEdit={() => onEdit({ mode: "edit", task })}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
          />
        ))}

        {statusTasks.length === 0 ? (
          <p className="management-empty px-3 py-6 text-center text-xs text-[#64748B]">
            Belum ada tugas di status ini.
          </p>
        ) : null}
      </div>
    </section>
  );
}
