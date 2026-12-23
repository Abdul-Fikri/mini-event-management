"use client";

import { deleteEventMember } from "@/actions/event-members";
import { getCommitteeInitials } from "@/lib/events/committee";
import { ConfirmDeleteButton } from "@/components/ui/ConfirmDeleteButton";

export default function EventCommitteeCard({
  eventId,
  returnTo,
  item,
  onEdit,
}) {
  return (
    <article className="rounded-2xl border border-[#DCE8F4] bg-white p-4 shadow-none transition-all hover:border-[#D2E0ED] hover:shadow-none sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <div
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EBF3FC] text-sm font-bold text-[#407BB0]"
          >
            {getCommitteeInitials(item.member?.full_name ?? "")}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold tracking-tight text-[#0F172A]">
                {item.member?.full_name ?? "Anggota tidak ditemukan"}
              </h3>
              {item.division ? (
                <span className="rounded-full bg-[#EBF3FC] px-2.5 py-1 text-xs font-semibold text-[#32628E]">
                  {item.division}
                </span>
              ) : (
                <span className="rounded-full bg-[#F0F5FA] px-2.5 py-1 text-xs font-medium text-[#64748B]">
                  Tanpa divisi
                </span>
              )}
            </div>
            <p className="mt-1 text-sm font-medium text-[#475569]">
              {item.position_title || "Jabatan belum ditentukan"}
            </p>
            {item.member?.contact ? (
              <p className="mt-2 break-all text-sm text-[#64748B]">
                {item.member.contact}
              </p>
            ) : null}
            {item.responsibility ? (
              <div className="mt-3 rounded-xl border border-[#E8EFF7] bg-[#F5F8FC] px-3.5 py-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                  Tanggung jawab
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#334155]">
                  {item.responsibility}
                </p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:pl-3">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center justify-center rounded-xl border border-[#D7E6F5] bg-white px-3.5 py-2 text-sm font-semibold text-[#407BB0] transition-colors hover:bg-[#F0F5FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#407BB0]"
          >
            Edit
          </button>
          <form action={deleteEventMember}>
            <input type="hidden" name="event_id" value={eventId} />
            <input type="hidden" name="return_to" value={returnTo} />
            <input type="hidden" name="assignment_id" value={item.id} />
            <ConfirmDeleteButton
              message={`Keluarkan ${item.member?.full_name ?? "anggota"} dari susunan panitia event ini?`}
            >
              Keluarkan
            </ConfirmDeleteButton>
          </form>
        </div>
      </div>
    </article>
  );
}
