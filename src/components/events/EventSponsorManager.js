"use client";

import { useMemo, useState } from "react";
import { createEventSponsor } from "@/actions/event-sponsors";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import ListPagination from "@/components/ui/ListPagination";
import Modal from "@/components/ui/Modal";
import EventSponsorCard from "@/components/events/EventSponsorCard";
import { getTodayJakartaDate } from "@/lib/dates";
import {
  SPONSOR_ERROR_MESSAGES,
  SPONSOR_PAGE_SIZE,
  filterSponsors,
  paginateItems,
  summarizeEventSponsors,
} from "@/lib/events/sponsors";
import { SPONSOR_STATUSES, SPONSOR_STATUS_LABELS } from "@/lib/validators/sponsor";

const currency = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const inputClass =
  "block w-full rounded-xl border border-[#D8E3ED] bg-white px-3 py-2.5 text-sm text-[#1E293B] focus:border-[#8FB0CE] focus:outline-none focus:ring-2 focus:ring-[#8FB0CE]/20";

export default function EventSponsorManager({
  eventId,
  sponsors,
  contributions,
  benefits,
  receipts,
  errorCode = "",
  eventBasePath = `/events/${eventId}`,
}) {
  const returnTo = `${eventBasePath}/sponsors`;
  const todayJakarta = getTodayJakartaDate();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [isAddOpen, setIsAddOpen] = useState(false);

  const receiptTotals = useMemo(() => {
    const map = new Map();
    receipts.forEach((receipt) =>
      map.set(
        receipt.contribution_id,
        (map.get(receipt.contribution_id) || 0) + Number(receipt.amount || 0)
      )
    );
    return map;
  }, [receipts]);

  const contributionBySponsor = useMemo(() => {
    const map = new Map();
    contributions.forEach((item) => {
      const list = map.get(item.event_sponsor_id) || [];
      list.push(item);
      map.set(item.event_sponsor_id, list);
    });
    return map;
  }, [contributions]);

  const benefitBySponsor = useMemo(() => {
    const map = new Map();
    benefits.forEach((item) => {
      const list = map.get(item.event_sponsor_id) || [];
      list.push(item);
      map.set(item.event_sponsor_id, list);
    });
    return map;
  }, [benefits]);

  const summary = useMemo(
    () => summarizeEventSponsors({ sponsors, contributions, benefits, receipts }),
    [sponsors, contributions, benefits, receipts]
  );

  const filteredSponsors = useMemo(
    () => filterSponsors(sponsors, { search, statusFilter }),
    [sponsors, search, statusFilter]
  );

  const page = paginateItems(filteredSponsors, currentPage, SPONSOR_PAGE_SIZE);
  const hasActiveFilter = Boolean(search.trim()) || statusFilter !== "all";
  const errorMessage = SPONSOR_ERROR_MESSAGES[errorCode];

  return (
    <div className="space-y-5">
      {errorMessage ? <Alert>{errorMessage}</Alert> : null}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Sponsor", summary.sponsorCount],
          ["Nilai kesepakatan", currency(summary.totalAgreed)],
          ["Dana diterima", currency(summary.cashReceived)],
          ["Estimasi non-tunai", currency(summary.inKindValue)],
        ].map(([label, value]) => (
          <div key={label} className="management-panel p-4">
            <p className="text-xs text-slate-500">{label}</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">{value}</p>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Sponsor Event</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {page.total} dari {sponsors.length} sponsor · {summary.pendingBenefits} benefit belum selesai
            </p>
          </div>
          <Button type="button" onClick={() => setIsAddOpen(true)}>
            + Tambah Sponsor
          </Button>
        </div>

        {sponsors.length ? (
          <>
            <div className="management-panel grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_210px_auto] sm:items-end">
              <div>
                <label
                  htmlFor="event-sponsor-search"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Cari Sponsor
                </label>
                <input
                  id="event-sponsor-search"
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Nama sponsor, kontak, paket, email..."
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="event-sponsor-status-filter"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Status sponsor
                </label>
                <select
                  id="event-sponsor-status-filter"
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value);
                    setCurrentPage(1);
                  }}
                  className={inputClass}
                >
                  <option value="all">Semua status</option>
                  {SPONSOR_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {SPONSOR_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </div>
              {hasActiveFilter ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("all");
                    setCurrentPage(1);
                  }}
                >
                  Reset
                </Button>
              ) : null}
            </div>

            {page.items.length ? (
              <>
                <p className="text-xs text-slate-500" aria-live="polite">
                  Menampilkan {page.startIndex + 1}–{page.endIndex} dari {page.total} sponsor.
                </p>
                <div className="space-y-4">
                  {page.items.map((sponsor) => (
                    <EventSponsorCard
                      key={sponsor.id}
                      eventId={eventId}
                      returnTo={returnTo}
                      sponsor={sponsor}
                      contributions={contributionBySponsor.get(sponsor.id) || []}
                      benefits={benefitBySponsor.get(sponsor.id) || []}
                      receiptTotals={receiptTotals}
                      todayJakarta={todayJakarta}
                    />
                  ))}
                </div>
                <ListPagination
                  currentPage={page.currentPage}
                  totalPages={page.totalPages}
                  onPageChange={setCurrentPage}
                />
              </>
            ) : (
              <div className="management-empty p-8 text-center">
                <p className="font-medium text-slate-800">Sponsor tidak ditemukan.</p>
                <p className="mt-1 text-sm text-slate-600">
                  Coba ubah kata pencarian atau filter status yang dipilih.
                </p>
              </div>
            )}
          </>
        ) : (
          <div className="management-empty p-8 text-center">
            <p className="font-medium text-slate-800">Belum ada sponsor untuk event ini.</p>
            <p className="mt-1 text-sm text-slate-600">
              Tambahkan sponsor event menggunakan tombol + Tambah Sponsor di atas.
            </p>
          </div>
        )}
      </section>

      <Modal
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Tambah Sponsor ke Event"
        description="Data sponsor dibuat di dalam event ini, tidak menjadi Master Sponsor global."
      >
        <form action={createEventSponsor} className="grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="event_id" value={eventId} />
          <input type="hidden" name="return_to" value={returnTo} />
          <label className="space-y-1 text-sm">
            <span>Nama perusahaan / brand *</span>
            <input name="sponsor_name" required maxLength={160} className={inputClass} />
          </label>
          <label className="space-y-1 text-sm">
            <span>Paket sponsorship</span>
            <input
              name="package_name"
              maxLength={120}
              placeholder="Contoh: Gold / custom"
              className={inputClass}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span>Nilai kesepakatan (Rp) *</span>
            <input
              name="agreed_value"
              type="number"
              min="0"
              step="1"
              required
              defaultValue="0"
              className={inputClass}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span>PIC sponsor</span>
            <input name="contact_name" maxLength={120} className={inputClass} />
          </label>
          <label className="space-y-1 text-sm">
            <span>Email</span>
            <input name="email" type="email" maxLength={254} className={inputClass} />
          </label>
          <label className="space-y-1 text-sm">
            <span>Nomor telepon</span>
            <input name="phone" maxLength={40} className={inputClass} />
          </label>
          <label className="space-y-1 text-sm sm:col-span-2">
            <span>Catatan</span>
            <textarea name="notes" maxLength={2000} rows={2} className={inputClass} />
          </label>
          <div className="flex flex-wrap justify-end gap-2 pt-2 sm:col-span-2">
            <Button type="button" variant="secondary" onClick={() => setIsAddOpen(false)}>
              Batal
            </Button>
            <Button type="submit" pendingText="Menyimpan…">Tambah Sponsor</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
