import { getEventContext } from "@/lib/events/get-event-context";
import { getEventFinanceData } from "@/lib/events/get-finance-data";
import FinanceSection from "@/components/events/FinanceSection";

export const metadata = { title: "Semua Kategori Anggaran" };

export default async function AllBudgetCategoriesPage({ params, searchParams }) {
  const { id } = await params;
  const query = await searchParams;
  const { group, event, supabase } = await getEventContext(id);
  const { categories, transactions, members, recorderMembers, commitments } =
    await getEventFinanceData({ supabase, eventId: id, groupId: group.id });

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
    />
  );
}
