import { getPanitiaEventContext } from "@/lib/events/get-event-context";
import { EVENT_STATUS_LABELS } from "@/lib/events/status";

export const metadata = { title: "Overview Event Panitia" };

const dateFmt = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeZone: "Asia/Jakarta",
});
const formatDate = (value) =>
  value ? dateFmt.format(new Date(`${value}T00:00:00`)) : "—";

export default async function PanitiaEventPage({ params }) {
  const { id } = await params;
  const { event, assignment } = await getPanitiaEventContext(id);

  const details = [
    ["Status saat ini", EVENT_STATUS_LABELS[event.effective_status] || "Draf"],
    ["Tanggal mulai event", formatDate(event.start_date)],
    ["Tanggal selesai event", formatDate(event.end_date)],
    ["Lokasi", event.location || "—"],
    ["Koordinator", event.coordinator?.full_name || "Belum ditentukan"],
    [
      "Peran Anda",
      `${assignment.division || "Panitia"}${assignment.position_title ? ` · ${assignment.position_title}` : ""}`,
    ],
  ];

  return (
    <div className="space-y-5">
      <section className="management-panel p-5 sm:p-6">
        <h2 className="font-semibold">Informasi event</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt className="text-zinc-500">{label}</dt>
              <dd className="mt-1 font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        {assignment.responsibility ? (
          <div className="mt-5 border-t border-[#EEF2F6] pt-4">
            <h3 className="text-sm font-medium">Tanggung jawab Anda</h3>
            <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-700">
              {assignment.responsibility}
            </p>
          </div>
        ) : null}
        {event.description ? (
          <div className="mt-5 border-t border-[#EEF2F6] pt-4">
            <h3 className="text-sm font-medium">Deskripsi event</h3>
            <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-700">
              {event.description}
            </p>
          </div>
        ) : null}
      </section>

      <section className="management-panel p-5 sm:p-6">
        <h2 className="font-semibold">Kelola operasional event</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Gunakan navigasi di atas untuk mengelola rundown, tugas, vendor event, sponsor, pengadaan, keuangan manual, dan ekspor data untuk event ini.
        </p>
      </section>
    </div>
  );
}
