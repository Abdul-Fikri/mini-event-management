"use client";

import Link from "next/link";
import { useState } from "react";
import EventCommitteeCard from "@/components/events/committee/EventCommitteeCard";
import EventCommitteeFilters from "@/components/events/committee/EventCommitteeFilters";
import EventMemberForm from "@/components/events/EventMemberForm";
import ListPagination from "@/components/ui/ListPagination";
import Modal from "@/components/ui/Modal";
import {
  filterEventCommittee,
  paginateEventCommittee,
} from "@/lib/events/committee";

export default function EventCommitteeList({
  eventId,
  committee = [],
  members = [],
  divisions = [],
  standalone = false,
  initialSearch = "",
  initialDivisionFilter = "all",
}) {
  const [search, setSearch] = useState(initialSearch);
  const [divisionFilter, setDivisionFilter] = useState(initialDivisionFilter);
  const [page, setPage] = useState(1);
  const [activeForm, setActiveForm] = useState(null);
  const availableMembers = members.filter((member) => !member.assigned);

  const filteredCommittee = filterEventCommittee(committee, {
    search,
    divisionFilter,
  });
  const committeePage = paginateEventCommittee(filteredCommittee, page);
  const hasActiveFilters =
    Boolean(search.trim()) || divisionFilter !== "all";
  const basePath = `/events/${eventId}/panitia`;
  const returnTo = standalone ? `${basePath}/committee` : basePath;
  const query = new URLSearchParams();
  if (search.trim()) query.set("q", search.trim());
  if (divisionFilter !== "all") query.set("division", divisionFilter);
  const queryString = query.toString();
  const viewAllHref = `${basePath}/committee${queryString ? `?${queryString}` : ""}`;

  const resetFilters = () => {
    setSearch("");
    setDivisionFilter("all");
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {standalone ? (
        <div>
          <Link
            href={basePath}
            className="text-sm font-semibold text-[#407BB0] hover:text-[#32628E] hover:underline"
          >
            ← Kembali ke Panitia
          </Link>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#64748B]">
                PENGELOLAAN EVENT
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A]">
                Semua susunan panitia
              </h2>
              <p className="mt-1 text-sm leading-6 text-[#64748B]">
                Cari anggota, filter divisi, lalu kelola penugasan pada halaman khusus ini.
              </p>
            </div>
            <span className="rounded-full bg-[#EBF3FC] px-3 py-1.5 text-sm font-semibold text-[#32628E]">
              {committee.length} anggota
            </span>
          </div>
        </div>
      ) : null}

      {committee.length ? (
        <>
          <EventCommitteeFilters
            standalone={standalone}
            search={search}
            divisionFilter={divisionFilter}
            divisions={divisions}
            onSearchChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            onDivisionChange={(value) => {
              setDivisionFilter(value);
              setPage(1);
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p
              className="rounded-full bg-[#F0F5FA] px-3 py-1.5 text-xs font-medium text-[#64748B]"
              aria-live="polite"
            >
              {filteredCommittee.length
                ? `Menampilkan ${committeePage.startIndex + 1}–${committeePage.endIndex} dari ${filteredCommittee.length} anggota (total ${committee.length}).`
                : `Tidak ada hasil dari ${committee.length} anggota panitia.`}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-sm font-semibold text-[#407BB0] transition-colors hover:text-[#32628E]"
                >
                  Reset pencarian dan filter
                </button>
              ) : null}
              {!standalone && availableMembers.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setActiveForm({ mode: "add" })}
                  className="inline-flex items-center justify-center rounded-xl bg-[#407BB0] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#32628E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#407BB0]"
                >
                  + Tambah anggota
                </button>
              ) : null}
              {!standalone ? (
                <Link
                  href={viewAllHref}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#D7E6F5] bg-white px-3.5 py-2 text-sm font-semibold text-[#407BB0] shadow-sm transition-colors hover:bg-[#F0F5FA]"
                >
                  Lihat semua susunan panitia <span aria-hidden="true">→</span>
                </Link>
              ) : null}
            </div>
          </div>

          {filteredCommittee.length ? (
            <div className="space-y-3">
              {committeePage.items.map((item) => (
                <EventCommitteeCard
                  key={item.id}
                  eventId={eventId}
                  returnTo={returnTo}
                  item={item}
                  onEdit={() => setActiveForm({ mode: "edit", assignment: item })}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#D2E0ED] bg-[#F8FBFF] px-5 py-8 text-center">
              <p className="font-semibold text-[#334155]">Tidak ada anggota yang cocok.</p>
              <p className="mt-1 text-sm text-[#64748B]">
                Coba ubah kata kunci atau reset filter divisi.
              </p>
            </div>
          )}

          <ListPagination
            currentPage={committeePage.currentPage}
            totalPages={committeePage.totalPages}
            onPageChange={setPage}
            tone="polar"
          />
        </>
      ) : !standalone && members.length === 0 ? null : (
        <div className="rounded-2xl border border-dashed border-[#D2E0ED] bg-[#F8FBFF] px-5 py-8 text-center">
          <p className="font-semibold text-[#334155]">
            Belum ada anggota dalam susunan panitia.
          </p>
          <p className="mt-1 text-sm text-[#64748B]">
            Tambahkan anggota grup ke event ini untuk mulai menyusun kepanitiaan.
          </p>
          {!standalone && availableMembers.length > 0 ? (
            <button
              type="button"
              onClick={() => setActiveForm({ mode: "add" })}
              className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#407BB0] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#32628E]"
            >
              + Tambah anggota
            </button>
          ) : null}
        </div>
      )}
      <Modal
        open={Boolean(activeForm)}
        onClose={() => setActiveForm(null)}
        title={
          activeForm?.mode === "edit"
            ? "Edit penugasan panitia"
            : "Tambah anggota panitia"
        }
        description={
          activeForm?.mode === "edit"
            ? "Perbarui divisi, jabatan, dan tanggung jawab anggota ini."
            : "Pilih anggota grup, lalu tentukan divisi, jabatan, dan tanggung jawabnya."
        }
      >
        {activeForm ? (
          <EventMemberForm
            key={
              activeForm.mode === "edit"
                ? activeForm.assignment.id
                : "new-assignment"
            }
            eventId={eventId}
            members={activeForm.mode === "edit" ? members : availableMembers}
            divisions={divisions}
            assignment={activeForm.assignment ?? null}
            returnTo={returnTo}
          />
        ) : null}
      </Modal>
    </div>
  );
}
