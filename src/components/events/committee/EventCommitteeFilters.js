"use client";

const INPUT_CLASS =
  "block w-full rounded-xl border border-[#D7E3F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] shadow-sm placeholder:text-[#94A3B8] focus:border-[#5C98CB] focus:outline-none focus:ring-4 focus:ring-[#5C98CB]/10";

export default function EventCommitteeFilters({
  standalone,
  search,
  divisionFilter,
  divisions,
  onSearchChange,
  onDivisionChange,
}) {
  const searchId = standalone
    ? "search-all-event-committee"
    : "search-event-committee";
  const divisionId = standalone
    ? "filter-all-event-committee-division"
    : "filter-event-committee-division";

  return (
    <div className="rounded-2xl border border-[#E2EBF5] bg-[#F8FBFF] p-4 sm:p-5">
      <div className="mb-4">
        <h3 className="font-semibold text-[#0F172A]">Temukan anggota</h3>
        <p className="mt-1 text-xs leading-5 text-[#64748B]">
          Gunakan pencarian dan filter secara bersamaan untuk menemukan penugasan dengan cepat.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.62fr)]">
        <div>
          <label
            htmlFor={searchId}
            className="mb-1.5 block text-sm font-semibold text-[#334155]"
          >
            Cari anggota panitia
          </label>
          <input
            id={searchId}
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Nama, divisi, jabatan, tanggung jawab…"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor={divisionId}
            className="mb-1.5 block text-sm font-semibold text-[#334155]"
          >
            Filter divisi
          </label>
          <select
            id={divisionId}
            value={divisionFilter}
            onChange={(event) => onDivisionChange(event.target.value)}
            className={INPUT_CLASS}
          >
            <option value="all">Semua divisi</option>
            <option value="unassigned">Tanpa divisi aktif</option>
            {divisions.map((division) => (
              <option key={division.id} value={division.id}>
                {division.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
