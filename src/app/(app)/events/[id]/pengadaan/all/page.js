import { getEventContext } from "@/lib/events/get-event-context";
import { getEventRoster } from "@/lib/events/get-event-roster";
import ProcurementSection from "@/components/events/ProcurementSection";

export const metadata = { title: "Semua Pengadaan Event" };

export default async function AllProcurementPage({ params, searchParams }) {
  const { id } = await params;
  const query = await searchParams;
  const { group, supabase } = await getEventContext(id);
  const [
    { data: items, error: itemError },
    { activeMembers },
    { data: categories, error: categoryError },
    { data: linkedTransactions, error: transactionError },
    { data: eventVendorRows, error: eventVendorError },
    { data: sponsorContributionRows, error: sponsorContributionError },
  ] = await Promise.all([
    supabase.from("procurement_items").select("*").eq("event_id", id).eq("group_id", group.id).order("created_at"),
    getEventRoster({
      supabase,
      eventId: id,
      groupId: group.id,
      errorMessage: "Gagal memuat daftar PIC pengadaan.",
    }),
    supabase.from("budget_categories").select("id,name").eq("event_id", id).eq("group_id", group.id).order("name"),
    supabase.from("transactions").select("procurement_item_id").eq("event_id", id).eq("group_id", group.id).not("procurement_item_id", "is", null),
    supabase.from("event_vendors").select("status,booking_status,vendor:vendors!event_vendors_vendor_group_fkey(id,name,status)").eq("event_id", id).eq("group_id", group.id).order("created_at"),
    supabase.from("sponsor_contributions").select("id,event_sponsor_id,title,contribution_type,status").eq("event_id", id).eq("group_id", group.id).neq("status", "cancelled").in("contribution_type", ["product","service","facility","other"]).order("created_at"),
  ]);
  if (itemError || categoryError || transactionError) throw new Error("Gagal memuat seluruh data pengadaan event.");

  const linkedProcurementIds = (linkedTransactions ?? []).map((transaction) => transaction.procurement_item_id).filter(Boolean);
  const vendors = (eventVendorRows ?? []).filter((row) => row.vendor).map((row) => ({
    ...row.vendor,
    status: row.status === "active" && row.vendor.status === "active" && row.booking_status !== "cancelled" ? "active" : "archived",
  }));
  const sponsorIds = [...new Set((sponsorContributionRows ?? []).map((item) => item.event_sponsor_id))];
  const { data: sponsorRows } = sponsorIds.length ? await supabase.from("event_sponsors").select("id,sponsor_name").eq("event_id", id).eq("group_id", group.id).in("id", sponsorIds) : { data: [] };
  const sponsorById = new Map((sponsorRows ?? []).map((sponsor) => [sponsor.id, sponsor]));
  const sponsorContributions = (sponsorContributionRows ?? []).map((item) => ({ ...item, sponsor: sponsorById.get(item.event_sponsor_id) }));
  const procurementError = query?.procurement_error ?? (eventVendorError || sponsorContributionError ? "vendor_event_unavailable" : "");
  return <ProcurementSection eventId={id} items={items ?? []} members={activeMembers} categories={categories ?? []} vendors={vendors} sponsorContributions={sponsorContributions} linkedProcurementIds={linkedProcurementIds} procurementError={procurementError} standalone />;
}
