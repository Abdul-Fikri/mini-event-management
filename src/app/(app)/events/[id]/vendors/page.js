import Link from "next/link";
import { getEventContext } from "@/lib/events/get-event-context";
import EventVendorManager from "@/components/events/EventVendorManager";
import { Alert } from "@/components/ui/Alert";

export const metadata = { title: "Vendor Event" };

export default async function EventVendorsPage({ params, searchParams }) {
  const { id } = await params;
  const query = await searchParams;
  const { group, supabase } = await getEventContext(id);

  const [
    { data: vendorRows, error: vendorError },
    { data: eventVendorRows, error: eventVendorError },
    { data: procurementItems, error: procurementError },
    { data: financeTransactions, error: financeError },
  ] = await Promise.all([
    supabase.from("vendors").select("id,name,category,status").eq("group_id", group.id).eq("status", "active").order("name"),
    supabase.from("event_vendors").select("id,vendor_id,status,booking_status,service_snapshot,notes,created_at,vendor:vendors!event_vendors_vendor_group_fkey(id,name,category,contact_name,phone,email,status)").eq("event_id", id).eq("group_id", group.id).order("created_at", { ascending: false }),
    supabase.from("procurement_items").select("id,vendor_id,name,quantity,est_unit_price,actual_unit_price,status,procurement_type").eq("event_id", id).eq("group_id", group.id),
    supabase.from("transactions").select("procurement_item_id,amount").eq("event_id", id).eq("group_id", group.id).not("procurement_item_id", "is", null),
  ]);

  const missingMigration = ["42P01", "PGRST205"].includes(eventVendorError?.code);
  const dataError = vendorError || eventVendorError || procurementError || financeError;
  const linkedVendorIds = new Set((eventVendorRows ?? []).map((row) => row.vendor_id));
  const availableVendors = (vendorRows ?? []).filter((vendor) => !linkedVendorIds.has(vendor.id));

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Vendor Event</h1>
            <p className="mt-1 text-sm text-slate-600">Vendor yang digunakan khusus untuk event ini.</p>
          </div>
          <Link href={`/events/${id}/pengadaan`} className="inline-flex rounded-xl border border-[#D7E5F1] bg-[#EDF4FA] px-3.5 py-2.5 text-sm font-semibold text-[#32628E] hover:bg-[#E5EFF8]">Lihat Pengadaan →</Link>
        </div>
        <p className="rounded-xl border border-[#DCE8F3] bg-[#F5F9FC] p-3 text-sm text-[#45647F]">Master Vendor adalah direktori informasi grup. Di halaman ini kamu menghubungkan vendor ke event; harga dan transaksi tetap diinput melalui Pengadaan dan Keuangan.</p>
      </header>
      {missingMigration ? (
        <Alert>Fitur Vendor Event membutuhkan migration <code>event_vendor_associations</code>. Terapkan migration sebelum menghubungkan Vendor ke event.</Alert>
      ) : dataError ? (
        <Alert>Data Vendor Event gagal dimuat. Periksa migration dan policy akses database.</Alert>
      ) : null}
      {!missingMigration && !dataError ? (
        <EventVendorManager
          eventId={id}
          eventVendors={(eventVendorRows ?? []).map((row) => ({
            ...row,
            status: row.status === "active" && row.vendor?.status === "active" && row.booking_status !== "cancelled" ? "active" : "archived",
          }))}
          availableVendors={availableVendors}
          procurementItems={procurementItems ?? []}
          financeTransactions={financeTransactions ?? []}
          errorCode={query?.vendor_event_error ?? ""}
        />
      ) : null}
    </div>
  );
}
