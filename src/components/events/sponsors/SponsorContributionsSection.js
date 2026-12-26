"use client";

import { addSponsorContribution } from "@/actions/event-sponsors";
import SponsorCashReceiptForm from "@/components/events/sponsors/SponsorCashReceiptForm";
import {
  formatSponsorCurrency,
  sponsorInputClass,
} from "@/components/events/sponsors/sponsor-card-utils";
import { Button } from "@/components/ui/Button";
import {
  CONTRIBUTION_STATUS_LABELS,
  CONTRIBUTION_TYPE_LABELS,
} from "@/lib/validators/sponsor";

export default function SponsorContributionsSection({
  eventId,
  returnTo,
  sponsorId,
  contributions,
  receiptTotals,
  todayJakarta,
}) {
  return (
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
              {formatSponsorCurrency(item.estimated_value)} ·{" "}
              {CONTRIBUTION_STATUS_LABELS[item.status] ?? item.status}
            </p>
            {item.contribution_type === "cash" ? (
              <>
                <p className="text-xs text-emerald-700">
                  Diterima {formatSponsorCurrency(received)} · Sisa {formatSponsorCurrency(remaining)}
                </p>
                {remaining > 0 && item.status !== "cancelled" ? (
                  <SponsorCashReceiptForm
                    eventId={eventId}
                    returnTo={returnTo}
                    contributionId={item.id}
                    remaining={remaining}
                    todayJakarta={todayJakarta}
                  />
                ) : null}
              </>
            ) : null}
          </div>
        );
      })}
      <form action={addSponsorContribution} className="space-y-2 border-t border-slate-200 pt-3">
        <input type="hidden" name="event_id" value={eventId} />
        <input type="hidden" name="return_to" value={returnTo} />
        <input type="hidden" name="event_sponsor_id" value={sponsorId} />
        <label className="block text-xs font-medium">
          Jenis kontribusi
          <select name="contribution_type" className={sponsorInputClass}>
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
            className={sponsorInputClass}
            placeholder="Contoh: Sponsorship tunai / 500 botol minuman"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs font-medium">
            Jumlah
            <input name="quantity" type="number" min="0.01" step="0.01" className={sponsorInputClass} />
          </label>
          <label className="text-xs font-medium">
            Satuan
            <input name="unit" maxLength={40} className={sponsorInputClass} placeholder="pcs, paket" />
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
            className={sponsorInputClass}
          />
        </label>
        <label className="block text-xs font-medium">
          Status kontribusi
          <select name="status" defaultValue="committed" className={sponsorInputClass}>
            {Object.entries(CONTRIBUTION_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-medium">
          Catatan
          <textarea name="notes" maxLength={1000} rows={2} className={sponsorInputClass} />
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
  );
}
