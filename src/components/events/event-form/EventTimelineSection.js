"use client";

import { TextField } from "@/components/ui/TextField";
import {
  EVENT_STATUS_LABELS,
  EVENT_STATUS_OPTIONS,
} from "@/lib/events/status";

export default function EventTimelineSection({
  statusMode,
  manualStatus,
  previewStatus,
  value,
  errors,
  onStatusModeChange,
  onManualStatusChange,
  onPlanningStartDateChange,
  onPreparationStartDateChange,
  onEvaluationEndDateChange,
}) {
  return (
    <section className="management-form p-4">
      <div>
        <h2 className="font-semibold">Timeline dan status event</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Pilih status otomatis agar fase event mengikuti tanggal, atau pilih
          manual jika ingin menentukan status sendiri.
        </p>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="status_mode" className="mb-1 block text-sm font-medium">
            Mode status
          </label>
          <select
            id="status_mode"
            name="status_mode"
            value={statusMode}
            onChange={(event) => onStatusModeChange(event.target.value)}
            className="block w-full rounded-xl border border-[#D8E3ED] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8FB0CE] focus:outline-none focus:ring-2 focus:ring-[#8FB0CE]/20"
          >
            <option value="automatic">Otomatis mengikuti timeline</option>
            <option value="manual">Manual</option>
          </select>
        </div>

        {statusMode === "manual" ? (
          <div>
            <label htmlFor="status" className="mb-1 block text-sm font-medium">
              Status manual
            </label>
            <select
              id="status"
              name="status"
              value={manualStatus}
              onChange={(event) => onManualStatusChange(event.target.value)}
              className="block w-full rounded-xl border border-[#D8E3ED] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8FB0CE] focus:outline-none focus:ring-2 focus:ring-[#8FB0CE]/20"
            >
              {EVENT_STATUS_OPTIONS.map(([status, label]) => (
                <option key={status} value={status}>
                  {label}
                </option>
              ))}
            </select>
            {errors?.status ? (
              <p className="mt-1 text-sm text-red-700">{errors.status}</p>
            ) : null}
          </div>
        ) : (
          <div className="rounded-xl border border-[#E3ECF5] bg-white p-3">
            <input type="hidden" name="status" value={previewStatus} />
            <p className="text-xs text-[#64748B]">Status berdasarkan tanggal hari ini</p>
            <p className="mt-1 font-semibold text-[#407BB0]">
              {EVENT_STATUS_LABELS[previewStatus]}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Status akan dihitung ulang di server setiap halaman memuat data.
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <TextField
          id="planning_start_date"
          name="planning_start_date"
          label="Mulai perencanaan"
          type="date"
          defaultValue={value("planning_start_date")}
          onChange={(event) => onPlanningStartDateChange(event.target.value)}
          error={errors?.planning_start_date}
          hint="Opsional. Kosongkan bersama tanggal persiapan jika tidak ingin memakai fase ini."
        />
        <TextField
          id="preparation_start_date"
          name="preparation_start_date"
          label="Mulai persiapan"
          type="date"
          defaultValue={value("preparation_start_date")}
          onChange={(event) => onPreparationStartDateChange(event.target.value)}
          error={errors?.preparation_start_date}
          hint="Opsional. Harus setelah perencanaan dan sebelum tanggal mulai event."
        />
        <TextField
          id="evaluation_end_date"
          name="evaluation_end_date"
          label="Akhir masa evaluasi"
          type="date"
          defaultValue={value("evaluation_end_date")}
          onChange={(event) => onEvaluationEndDateChange(event.target.value)}
          error={errors?.evaluation_end_date}
          hint="Opsional. Jika diisi, status menjadi Evaluasi setelah event selesai sampai tanggal ini."
        />
      </div>

      {statusMode === "automatic" ? (
        <p className="mt-3 rounded-xl border border-[#E8EEF5] bg-white p-3 text-sm text-[#475569]">
          Pratinjau: status saat ini akan menjadi{" "}
          <strong>{EVENT_STATUS_LABELS[previewStatus]}</strong>. Tanpa tanggal
          perencanaan/persiapan, event tetap berstatus Direncanakan sampai
          tanggal mulai.
        </p>
      ) : (
        <p className="mt-3 text-xs text-[#64748B]">
          Mode manual tidak mengubah status berdasarkan tanggal. Kamu dapat
          menggantinya kapan saja dari halaman edit event.
        </p>
      )}
    </section>
  );
}
