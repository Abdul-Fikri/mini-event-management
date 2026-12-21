import { getPanitiaEventContext } from "@/lib/events/get-event-context";
import { getEventFinanceData } from "@/lib/events/get-finance-data";
import FinanceSection from "@/components/events/FinanceSection";

export const metadata = { title: "Semua Kategori Anggaran" };

export default async function PanitiaFinanceCategoriesPage({ params, searchParams }) {
  const { id } = await params;
  const query = await searchParams;
  const { groupId, event, supabase } = await getPanitiaEventContext(id);
  const { categories, transactions, members, recorderMembers, commitments } =
    await getEventFinanceData({ supabase, eventId: id, groupId });

  return (
    <FinanceSection
      eventId={id}
      targetBudget={event.target_budget}
      categories={categories}
      transactions={transactions}
      members={members}
      recorderMembers={recorderMembers}
      commitments={commitments}
      financeError={query?.finance_error ?? ""}
      standaloneView="categories"
      eventBasePath={`/panitia/events/${id}`}
    />
  );
}
