import MemberExportDownloadButton from "@/components/events/MemberExportDownloadButton";

const options = [
  ["members", "Data anggota", "XLSX"],
  ["committee", "Susunan panitia", "XLSX"],
  ["schedule", "Rundown acara", "XLSX"],
  ["tasks", "Daftar tugas", "XLSX"],
  ["procurement", "Pengadaan / perlengkapan", "XLSX"],
  ["finance", "Transaksi keuangan", "XLSX"],
];

export default function EventExportSection({ eventId, includeMembers = true }) {
  const visibleOptions = includeMembers ? options : options.filter(([type]) => type !== "members");
  return <section className="management-panel space-y-5 p-5 sm:p-6">
    <div><h2 className="text-lg font-semibold">Ekspor data event</h2><p className="text-sm text-zinc-600">Unduh data event dalam format Excel atau CSV yang bisa dibuka di Excel, Google Sheets, atau aplikasi spreadsheet lainnya.</p></div>
    <div>
      <h3 className="mb-2 text-sm font-semibold text-zinc-700">Ekspor data yang sudah tersimpan</h3>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {visibleOptions.map(([type, label, format]) => {
          if (type === "members" || type === "committee" || type === "schedule" || type === "tasks" || type === "procurement" || type === "finance") {
            return <MemberExportDownloadButton key={type} eventId={eventId} exportType={type} label={label} fallbackFilename={type === "committee" ? "susunan-panitia.xlsx" : type === "schedule" ? "rundown.xlsx" : type === "tasks" ? "daftar-tugas.xlsx" : type === "procurement" ? "pengadaan.xlsx" : type === "finance" ? "transaksi-keuangan.xlsx" : "data-anggota.xlsx"} />;
          }
          return <a key={type} href={"/api/events/" + eventId + "/export/" + type} className="management-card flex items-center justify-between px-4 py-3.5 text-sm font-semibold text-[#407BB0] hover:bg-[#F8FAFC]"><span>{label}</span><span aria-hidden="true">↓ {format}</span></a>;
        })}
      </div>
    </div>
    <p className="text-xs text-zinc-500">{includeMembers ? "Data anggota, susunan panitia, rundown acara, daftar tugas, pengadaan, dan transaksi keuangan diunduh sebagai Excel (.xlsx) dengan format tabel. Data hanya dapat diunduh oleh Owner grup yang memiliki event tersebut." : "Susunan panitia, rundown acara, daftar tugas, pengadaan, dan transaksi keuangan diunduh sebagai Excel (.xlsx) dengan format tabel untuk event yang Anda kelola."}</p>
  </section>;
}
