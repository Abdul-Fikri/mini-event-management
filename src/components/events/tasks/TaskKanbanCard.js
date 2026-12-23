"use client";

import {
  CalendarDays,
  GripVertical,
  LoaderCircle,
  UserRound,
} from "lucide-react";
import { deleteTask } from "@/actions/tasks";
import { ConfirmDeleteButton } from "@/components/ui/ConfirmDeleteButton";
import {
  formatTaskDeadline,
  TASK_KANBAN_STATUSES,
  TASK_PRIORITIES,
} from "@/lib/events/task-kanban";

export default function TaskKanbanCard({
  eventId,
  task,
  status,
  memberName,
  basePath,
  isPending,
  isDragged,
  onChangeStatus,
  onEdit,
  onDragStart,
  onDragEnd,
}) {
  const priority =
    TASK_PRIORITIES[task.priority] || TASK_PRIORITIES.medium;

  return (
    <article
      draggable={!isPending}
      onDragStart={(event) => onDragStart(event, task.id)}
      onDragEnd={onDragEnd}
      className={`cursor-grab rounded-lg border border-l-4 border-zinc-200 bg-white p-3 shadow-sm transition hover:shadow-md active:cursor-grabbing ${status.accent} ${isDragged ? "opacity-50" : ""} ${isPending ? "ring-1 ring-[#A9C4DC]" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-1.5">
          <GripVertical
            className="mt-0.5 shrink-0 text-zinc-400"
            size={16}
            aria-hidden="true"
          />
          <h4 className="min-w-0 break-words text-sm font-semibold text-zinc-900">
            {task.title}
          </h4>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${priority.className}`}
        >
          {priority.label}
        </span>
      </div>

      {task.description ? (
        <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-xs leading-5 text-zinc-600">
          {task.description}
        </p>
      ) : null}

      <div className="mt-3 space-y-1.5 text-xs text-zinc-600">
        <p className="flex items-center gap-1.5">
          <UserRound size={13} className="shrink-0" aria-hidden="true" />
          <span className="truncate">{memberName || "Belum ada PIC"}</span>
        </p>
        <p className="flex items-center gap-1.5">
          <CalendarDays size={13} className="shrink-0" aria-hidden="true" />
          <span>{formatTaskDeadline(task.due_date)}</span>
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2F6] pt-2">
        <label className="sr-only" htmlFor={`task-status-${task.id}`}>
          Ubah status tugas {task.title}
        </label>
        <select
          id={`task-status-${task.id}`}
          value={task.status}
          disabled={isPending}
          onChange={(event) => onChangeStatus(task.id, event.target.value)}
          className="min-w-0 max-w-full rounded-xl border border-[#D8E3ED] bg-white px-3 py-2 text-xs text-[#334155] focus:border-[#8FB0CE] focus:outline-none focus:ring-2 focus:ring-[#8FB0CE]/20 disabled:opacity-50"
        >
          {TASK_KANBAN_STATUSES.map((option) => (
            <option key={option.key} value={option.key}>
              {option.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={onEdit}
          className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#407BB0] transition-colors hover:bg-[#EDF4FA]"
        >
          Edit
        </button>
        <form action={deleteTask}>
          <input type="hidden" name="event_id" value={eventId} />
          <input type="hidden" name="return_to" value={basePath} />
          <input type="hidden" name="task_id" value={task.id} />
          <ConfirmDeleteButton message={`Hapus tugas "${task.title}"?`} />
        </form>
      </div>

      {isPending ? (
        <p
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700"
          role="status"
          aria-live="polite"
        >
          <LoaderCircle
            size={13}
            className="animate-spin"
            aria-hidden="true"
          />
          Menyimpan status…
        </p>
      ) : null}
    </article>
  );
}
