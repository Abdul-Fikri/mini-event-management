import { getEventRoster } from "@/lib/events/get-event-roster";

/**
 * Load Finance view data scoped to the authenticated group and event.
 * Keeps `recorderMembers` restricted to `event_members` (matching server validation)
 * while preserving historical `recorded_by` member names in `members` for display.
 */
export async function getEventFinanceData({
  supabase,
  eventId,
  groupId,
  includeTransactions = true,
  includeCategories = true,
  includeCommitments = true,
  includeMembers = true,
}) {
  const [
    categoriesRes,
    transactionsRes,
    assignmentsRes,
    commitmentsRes,
  ] = await Promise.all([
    includeCategories
      ? supabase
          .from("budget_categories")
          .select("*")
          .eq("event_id", eventId)
          .eq("group_id", groupId)
          .order("name")
      : Promise.resolve({ data: [], error: null }),
    includeTransactions
      ? supabase
          .from("transactions")
          .select("*")
          .eq("event_id", eventId)
          .eq("group_id", groupId)
          .order("trx_date", { ascending: false })
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    includeMembers
      ? supabase
          .from("event_members")
          .select("member_id")
          .eq("event_id", eventId)
          .eq("group_id", groupId)
      : Promise.resolve({ data: [], error: null }),
    includeCommitments
      ? supabase
          .from("procurement_items")
          .select("id,name,quantity,unit,est_unit_price,category_id,procurement_type")
          .eq("event_id", eventId)
          .eq("group_id", groupId)
          .eq("procurement_type", "purchase")
          .eq("status", "ordered")
          .order("created_at")
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (
    categoriesRes.error ||
    transactionsRes.error ||
    assignmentsRes.error ||
    commitmentsRes.error
  ) {
    throw new Error("Gagal memuat data keuangan event.");
  }

  const transactions = transactionsRes.data ?? [];
  const { activeMembers: recorderMembers, members } = includeMembers
    ? await getEventRoster({
        supabase,
        eventId,
        groupId,
        assignments: assignmentsRes.data ?? [],
        historicalMemberIds: transactions.map((item) => item.recorded_by),
        errorMessage: "Gagal memuat data pencatat keuangan event.",
      })
    : { activeMembers: [], members: [] };

  return {
    categories: categoriesRes.data ?? [],
    transactions,
    members,
    recorderMembers,
    commitments: commitmentsRes.data ?? [],
  };
}
