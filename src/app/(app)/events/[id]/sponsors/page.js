import { getEventContext } from "@/lib/events/get-event-context";
import EventSponsorManager from "@/components/events/EventSponsorManager";
import { Alert } from "@/components/ui/Alert";

export const metadata = { title: "Sponsor Event" };

export default async function EventSponsorsPage({ params, searchParams }) {
  const { id } = await params;
  const query = await searchParams;
  const { group, supabase } = await getEventContext(id);
  const [
    { data: sponsors, error: sponsorError },
    { data: contributions, error: contributionError },
    { data: benefits, error: benefitError },
    { data: receipts, error: receiptError },
  ] = await Promise.all([
    supabase.from("event_sponsors").select("*").eq("event_id", id).eq("group_id", group.id).order("created_at", { ascending: false }),
    supabase.from("sponsor_contributions").select("*").eq("event_id", id).eq("group_id", group.id).order("created_at"),
    supabase.from("sponsor_benefits").select("*").eq("event_id", id).eq("group_id", group.id).order("created_at"),
    supabase.from("sponsor_receipts").select("*").eq("event_id", id).eq("group_id", group.id).order("received_at", { ascending: false }),
  ]);
  const missingMigration = ["42P01", "PGRST205"].includes(sponsorError?.code) ||
    ["42P01", "PGRST205"].includes(contributionError?.code) ||
    ["42P01", "PGRST205"].includes(benefitError?.code) ||
    ["42P01", "PGRST205"].includes(receiptError?.code);
  const dataError = sponsorError || contributionError || benefitError || receiptError;
  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold text-slate-900">Sponsor Event</h1>
        <p className="text-sm text-slate-600">Kelola kerja sama sponsor khusus event ini: kontribusi, penerimaan dana, dan benefit yang harus dipenuhi panitia.</p>
        <p className="rounded-xl border border-[#DCE8F3] bg-[#F5F9FC] p-3 text-sm text-[#45647F]">Sponsor tidak memiliki Master Sponsor global. Nilai barang/jasa adalah estimasi kontribusi, bukan pemasukan kas. Penerimaan dana tunai yang dicatat di sini otomatis terhubung ke Keuangan sebagai satu transaksi pemasukan.</p>
      </header>
      {missingMigration ? <Alert>Fitur Sponsor Event membutuhkan migration <code>event_sponsor_management</code>. Terapkan migration sebelum mengelola sponsor.</Alert> : dataError ? <Alert>Data Sponsor Event gagal dimuat. Periksa migration dan policy akses database.</Alert> : (
        <EventSponsorManager eventId={id} sponsors={sponsors ?? []} contributions={contributions ?? []} benefits={benefits ?? []} receipts={receipts ?? []} errorCode={query?.sponsor_error ?? ""}/>
      )}
    </div>
  );
}
