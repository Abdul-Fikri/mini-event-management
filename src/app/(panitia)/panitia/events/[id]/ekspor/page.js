import { getPanitiaEventContext } from "@/lib/events/get-event-context";
import EventExportSection from "@/components/events/EventExportSection";

export const metadata = { title: "Ekspor Data Event" };

export default async function PanitiaExportPage({ params }) {
  const { id } = await params;
  await getPanitiaEventContext(id);
  return <EventExportSection eventId={id} includeMembers={false} />;
}
