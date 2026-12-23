"use client";

import {
  addSponsorBenefit,
  updateSponsorBenefitStatus,
} from "@/actions/event-sponsors";
import { sponsorInputClass } from "@/components/events/sponsors/sponsor-card-utils";
import { Button } from "@/components/ui/Button";
import { BENEFIT_STATUS_LABELS } from "@/lib/validators/sponsor";

export default function SponsorBenefitsSection({
  eventId,
  returnTo,
  sponsorId,
  benefits,
}) {
  return (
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
              className={sponsorInputClass}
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
        <input type="hidden" name="event_sponsor_id" value={sponsorId} />
        <label className="block text-xs font-medium">
          Benefit yang dijanjikan *
          <input
            name="title"
            required
            maxLength={160}
            className={sponsorInputClass}
            placeholder="Contoh: Logo di banner utama"
          />
        </label>
        <label className="block text-xs font-medium">
          Detail
          <textarea name="description" maxLength={1000} rows={2} className={sponsorInputClass} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs font-medium">
            Jumlah
            <input name="quantity" type="number" min="0.01" step="0.01" className={sponsorInputClass} />
          </label>
          <label className="text-xs font-medium">
            Satuan
            <input name="unit" maxLength={40} className={sponsorInputClass} placeholder="post, booth" />
          </label>
        </div>
        <label className="block text-xs font-medium">
          Target tanggal
          <input name="due_date" type="date" className={sponsorInputClass} />
        </label>
        <label className="block text-xs font-medium">
          Catatan (opsional)
          <textarea
            name="notes"
            maxLength={1000}
            rows={2}
            className={sponsorInputClass}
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
  );
}
