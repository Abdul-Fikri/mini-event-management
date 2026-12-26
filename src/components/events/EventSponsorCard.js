"use client";

import { updateEventSponsorStatus } from "@/actions/event-sponsors";
import SponsorBenefitsSection from "@/components/events/sponsors/SponsorBenefitsSection";
import SponsorContributionsSection from "@/components/events/sponsors/SponsorContributionsSection";
import {
  formatSponsorCurrency,
  sponsorInputClass,
} from "@/components/events/sponsors/sponsor-card-utils";
import { Button } from "@/components/ui/Button";
import { SPONSOR_STATUS_LABELS } from "@/lib/validators/sponsor";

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
            Kesepakatan {formatSponsorCurrency(sponsor.agreed_value)} · Kontribusi tercatat{" "}
            {formatSponsorCurrency(contributionTotal)} · Dana diterima {formatSponsorCurrency(sponsorCash)}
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
            className={sponsorInputClass}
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
        <SponsorContributionsSection
          eventId={eventId}
          returnTo={returnTo}
          sponsorId={sponsor.id}
          contributions={contributions}
          receiptTotals={receiptTotals}
          todayJakarta={todayJakarta}
        />
        <SponsorBenefitsSection
          eventId={eventId}
          returnTo={returnTo}
          sponsorId={sponsor.id}
          benefits={benefits}
        />
      </div>
    </article>
  );
}
