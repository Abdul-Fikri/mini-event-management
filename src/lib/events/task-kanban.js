export const TASK_KANBAN_STATUSES = [
  { key: "todo", label: "Belum dikerjakan" },
  { key: "in_progress", label: "Sedang dikerjakan" },
  { key: "done", label: "Selesai" },
  { key: "blocked", label: "Terhambat" },
];

export const TASK_PRIORITIES = {
  low: { label: "Rendah", className: "bg-slate-100 text-slate-700" },
  medium: { label: "Sedang", className: "bg-amber-100 text-amber-800" },
  high: { label: "Tinggi", className: "bg-rose-100 text-rose-800" },
};

export function formatTaskDeadline(value) {
  if (!value) return "Tanpa deadline";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${value}T00:00:00`));
}
