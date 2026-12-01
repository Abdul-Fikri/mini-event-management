import { getEventContext } from "@/lib/events/get-event-context";
import ProcurementSection from "@/components/events/ProcurementSection";

export const metadata = { title: "Pengadaan Event" };

export default async function EventProcurementPage({ params, searchParams }) {
  const { id } = await params;
  const query = await searchParams;
  const { group, supabase } = await getEventContext(id);
  const [
    { data: items },
    { data: assignments },
    { data: categories },
    { data: linkedTransactions },
    { data: eventVendorRows, error: eventVendorError },
    { data: sponsorContributionRows, error: sponsorContributionError },
  ] = await Promise.all([
    supabase.from("procurement_items").select("*").eq("event_id", id).eq("group_id", group.id).order("created_at"),
    supabase.from("event_members").select("member_id").eq("event_id", id).eq("group_id", group.id),
    supabase.from("budget_categories").select("id,name").eq("event_id", id).eq("group_id", group.id).order("name"),
    supabase.from("transactions").select("procurement_item_id").eq("event_id", id).eq("group_id", group.id).not("procurement_item_id", "is", null),
    supabase.from("event_vendors").select("status,vendor:vendors!event_vendors_vendor_group_fkey(id,name,status)").eq("event_id", id).eq("group_id", group.id).order("created_at"),
    supabase.from("sponsor_contributions").select("id,event_sponsor_id,title,contribution_type,status").eq("event_id", id).eq("group_id", group.id).neq("status", "cancelled").in("contribution_type", ["product","service","facility","other"]).order("created_at"),
  ]);
  const memberIds = [...new Set((assignments ?? []).map((item) => item.member_id))];
  const { data: members } = memberIds.length
    ? await supabase.from("members").select("id,full_name").eq("group_id", group.id).in("id", memberIds).order("full_name")
    : { data: [] };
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
  return <ProcurementSection eventId={id} items={items ?? []} members={members ?? []} categories={categories ?? []} vendors={vendors} sponsorContributions={sponsorContributions} linkedProcurementIds={linkedProcurementIds} procurementError={procurementError}/>;
}
