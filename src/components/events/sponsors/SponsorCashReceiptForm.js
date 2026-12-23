"use client";

import { recordSponsorCashReceipt } from "@/actions/event-sponsors";
import { sponsorInputClass } from "@/components/events/sponsors/sponsor-card-utils";
import { Button } from "@/components/ui/Button";

export default function SponsorCashReceiptForm({
  eventId,
  returnTo,
  contributionId,
  remaining,
  todayJakarta,
}) {
  return (
    <form action={recordSponsorCashReceipt} className="grid gap-2 sm:grid-cols-3">
      <input type="hidden" name="event_id" value={eventId} />
      <input type="hidden" name="return_to" value={returnTo} />
      <input type="hidden" name="contribution_id" value={contributionId} />
      <input
        name="amount"
        type="number"
        min="1"
        max={remaining}
        step="1"
        required
        placeholder="Jumlah diterima"
        className={sponsorInputClass}
      />
      <input
        name="received_at"
        type="date"
        required
        defaultValue={todayJakarta}
        className={sponsorInputClass}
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
  );
}
