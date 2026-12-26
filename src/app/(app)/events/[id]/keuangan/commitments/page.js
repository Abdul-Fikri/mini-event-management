import { getEventContext } from "@/lib/events/get-event-context";
import { getEventFinanceData } from "@/lib/events/get-finance-data";
import FinanceSection from "@/components/events/FinanceSection";

export const metadata = { title: "Semua Komitmen Pengadaan" };

export default async function AllCommitmentsPage({ params }) {
  const { id } = await params;
  const { group, supabase } = await getEventContext(id);
  const { categories, commitments } = await getEventFinanceData({
    supabase,
    eventId: id,
    groupId: group.id,
    includeTransactions: false,
    includeMembers: false,
  });

  return (
    <FinanceSection
      eventId={id}
      categories={categories}
      transactions={[]}
      members={[]}
      commitments={commitments}
      standaloneView="commitments"
    />
  );
}
