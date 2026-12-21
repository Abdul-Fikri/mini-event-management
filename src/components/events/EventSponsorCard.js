"use client";

import {
  addSponsorBenefit,
  addSponsorContribution,
  recordSponsorCashReceipt,
  updateEventSponsorStatus,
  updateSponsorBenefitStatus,
} from "@/actions/event-sponsors";
import { Button } from "@/components/ui/Button";
import {
  BENEFIT_STATUS_LABELS,
  CONTRIBUTION_STATUS_LABELS,
  CONTRIBUTION_TYPE_LABELS,
  SPONSOR_STATUS_LABELS,
} from "@/lib/validators/sponsor";

const currency = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const inputClass =
  "block w-full rounded-xl border border-[#D8E3ED] bg-white px-3 py-2.5 text-sm text-[#1E293B] focus:border-[#8FB0CE] focus:outline-none focus:ring-2 focus:ring-[#8FB0CE]/20";

export default function EventSponsorCard({
  eventId,
  returnTo,
  sponsor,
  contributions,
  benefits,
  receiptTotals,
  todayJakarta,
}) {
  const sponsorCash = contributions
    .filter((item) => item.contribution_type === "cash")
    .reduce((sum, item) => sum + (receiptTotals.get(item.id) || 0), 0);
  const contributionTotal = contributions
    .filter((item) => item.status !== "cancelled")
    .reduce((sum, item) => sum + Number(item.estimated_value || 0), 0);

  return (
    <article className="management-panel space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold text-slate-900">
              {sponsor.sponsor_name}
            </h3>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              {SPONSOR_STATUS_LABELS[sponsor.status] ?? sponsor.status}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {sponsor.package_name || "Paket custom"}
            {sponsor.contact_name ? ` · ${sponsor.contact_name}` : ""}
          </p>
          {sponsor.email || sponsor.phone ? (
            <p className="mt-1 text-xs text-slate-500">
              {[sponsor.email, sponsor.phone].filter(Boolean).join(" · ")}
            </p>
          ) : null}
          <p className="mt-2 text-sm">
            Kesepakatan {currency(sponsor.agreed_value)} · Kontribusi tercatat{" "}
            {currency(contributionTotal)} · Dana diterima {currency(sponsorCash)}
          </p>
          {sponsor.notes ? (
            <p className="mt-1 whitespace-pre-wrap text-xs text-slate-500">
              Catatan: {sponsor.notes}
            </p>
          ) : null}
        </div>
        <form action={updateEventSponsorStatus} className="flex items-center gap-2">
          <input type="hidden" name="event_id" value={eventId} />
          <input type="hidden" name="return_to" value={returnTo} />
          <input type="hidden" name="event_sponsor_id" value={sponsor.id} />
          <select
            name="status"
            defaultValue={sponsor.status}
            aria-label={`Status sponsor ${sponsor.sponsor_name}`}
            className={inputClass}
          >
            {Object.entries(SPONSOR_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <Button
            type="submit"
            variant="secondary"
            pendingText="Menyimpan…"
            className="shrink-0 px-3 py-2 text-xs font-semibold"
          >
            Simpan
          </Button>
        </form>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-3 rounded-xl border border-[#E2E8F0] p-3">
          <h4 className="text-sm font-semibold">Kontribusi Sponsor</h4>
          {contributions.map((item) => {
            const received = receiptTotals.get(item.id) || 0;
            const remaining = Math.max(0, Number(item.estimated_value || 0) - received);
            return (
              <div key={item.id} className="space-y-2 rounded-lg bg-slate-50 p-3">
                <div className="flex flex-wrap justify-between gap-2">
                  <p className="text-sm font-medium">{item.title}</p>
                  <span className="text-xs text-slate-500">
                    {CONTRIBUTION_TYPE_LABELS[item.contribution_type] ?? item.contribution_type}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  {item.quantity ? `${item.quantity} ${item.unit || ""} · ` : ""}
                  {currency(item.estimated_value)} ·{" "}
                  {CONTRIBUTION_STATUS_LABELS[item.status] ?? item.status}
                </p>
                {item.contribution_type === "cash" ? (
                  <>
                    <p className="text-xs text-emerald-700">
                      Diterima {currency(received)} · Sisa {currency(remaining)}
                    </p>
                    {remaining > 0 && item.status !== "cancelled" ? (
                      <form action={recordSponsorCashReceipt} className="grid gap-2 sm:grid-cols-3">
                        <input type="hidden" name="event_id" value={eventId} />
                        <input type="hidden" name="return_to" value={returnTo} />
                        <input type="hidden" name="contribution_id" value={item.id} />
                        <input
                          name="amount"
                          type="number"
                          min="1"
                          max={remaining}
                          step="1"
                          required
                          placeholder="Jumlah diterima"
                          className={inputClass}
                        />
                        <input
                          name="received_at"
                          type="date"
                          required
                          defaultValue={todayJakarta}
                          className={inputClass}
                        />
                        <Button
                          type="submit"
                          variant="success"
                          pendingText="Mencatat…"
                          className="px-3 py-2 text-xs font-semibold"
                        >
                          Catat penerimaan
                        </Button>
                      </form>
                    ) : null}
                  </>
                ) : null}
              </div>
            );
          })}
          <form action={addSponsorContribution} className="space-y-2 border-t border-slate-200 pt-3">
            <input type="hidden" name="event_id" value={eventId} />
            <input type="hidden" name="return_to" value={returnTo} />
            <input type="hidden" name="event_sponsor_id" value={sponsor.id} />
            <label className="block text-xs font-medium">
              Jenis kontribusi
              <select name="contribution_type" className={inputClass}>
                {Object.entries(CONTRIBUTION_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium">
              Nama kontribusi *
              <input
                name="title"
                required
                maxLength={160}
                className={inputClass}
                placeholder="Contoh: Sponsorship tunai / 500 botol minuman"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-medium">
                Jumlah
                <input name="quantity" type="number" min="0.01" step="0.01" className={inputClass} />
              </label>
              <label className="text-xs font-medium">
                Satuan
                <input name="unit" maxLength={40} className={inputClass} placeholder="pcs, paket" />
              </label>
            </div>
            <label className="block text-xs font-medium">
              Nilai estimasi / kesepakatan (Rp) *
              <input
                name="estimated_value"
                type="number"
                min="0"
                step="1"
                required
                defaultValue="0"
                className={inputClass}
              />
            </label>
            <label className="block text-xs font-medium">
              Status kontribusi
              <select name="status" defaultValue="committed" className={inputClass}>
                {Object.entries(CONTRIBUTION_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium">
              Catatan
              <textarea name="notes" maxLength={1000} rows={2} className={inputClass} />
            </label>
            <Button
              type="submit"
              variant="secondary"
              pendingText="Menyimpan…"
              className="px-3 py-2 text-xs font-semibold"
            >
              Tambah kontribusi
            </Button>
          </form>
        </section>

        <section className="space-y-3 rounded-xl border border-[#E2E8F0] p-3">
          <h4 className="text-sm font-semibold">Benefit / Kewajiban Panitia</h4>
          {benefits.map((benefit) => (
            <div key={benefit.id} className="rounded-lg bg-slate-50 p-3">
              <p className="text-sm font-medium">{benefit.title}</p>
              {benefit.description ? (
                <p className="mt-1 text-xs text-slate-600">{benefit.description}</p>
              ) : null}
              {benefit.notes ? (
                <p className="mt-1 whitespace-pre-wrap text-xs text-slate-500">
                  Catatan: {benefit.notes}
                </p>
              ) : null}
              <form action={updateSponsorBenefitStatus} className="mt-2 flex items-center gap-2">
                <input type="hidden" name="event_id" value={eventId} />
                <input type="hidden" name="return_to" value={returnTo} />
                <input type="hidden" name="benefit_id" value={benefit.id} />
                <select
                  name="status"
                  defaultValue={benefit.status}
                  aria-label={`Status benefit ${benefit.title}`}
                  className={inputClass}
                >
                  {Object.entries(BENEFIT_STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <Button
                  type="submit"
                  variant="secondary"
                  pendingText="Memperbarui…"
                  className="shrink-0 px-3 py-2 text-xs font-semibold"
                >
                  Update
                </Button>
              </form>
            </div>
          ))}
          <form action={addSponsorBenefit} className="space-y-2 border-t border-slate-200 pt-3">
            <input type="hidden" name="event_id" value={eventId} />
            <input type="hidden" name="return_to" value={returnTo} />
            <input type="hidden" name="event_sponsor_id" value={sponsor.id} />
            <label className="block text-xs font-medium">
              Benefit yang dijanjikan *
              <input
                name="title"
                required
                maxLength={160}
                className={inputClass}
                placeholder="Contoh: Logo di banner utama"
              />
            </label>
            <label className="block text-xs font-medium">
              Detail
              <textarea name="description" maxLength={1000} rows={2} className={inputClass} />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-medium">
                Jumlah
                <input name="quantity" type="number" min="0.01" step="0.01" className={inputClass} />
              </label>
              <label className="text-xs font-medium">
                Satuan
                <input name="unit" maxLength={40} className={inputClass} placeholder="post, booth" />
              </label>
            </div>
            <label className="block text-xs font-medium">
              Target tanggal
              <input name="due_date" type="date" className={inputClass} />
            </label>
            <label className="block text-xs font-medium">
              Catatan (opsional)
              <textarea
                name="notes"
                maxLength={1000}
                rows={2}
                className={inputClass}
                placeholder="Catatan internal pemenuhan benefit"
              />
            </label>
            <Button
              type="submit"
              variant="secondary"
              pendingText="Menyimpan…"
              className="px-3 py-2 text-xs font-semibold"
            >
              Tambah benefit
            </Button>
          </form>
        </section>
      </div>
    </article>
  );
}
