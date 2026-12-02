const options = [
  ["members", "Data anggota"],
  ["committee", "Susunan panitia"],
  ["schedule", "Rundown acara"],
  ["tasks", "Daftar tugas"],
  ["procurement", "Pengadaan / perlengkapan"],
  ["finance", "Transaksi keuangan"],
];
export default function EventExportSection({ eventId }) {
  return <section className="management-panel space-y-5 p-5 sm:p-6">
    <div><h2 className="text-lg font-semibold">Ekspor data event</h2><p className="text-sm text-zinc-600">Unduh data event dalam format CSV yang bisa dibuka di Excel, Google Sheets, atau aplikasi spreadsheet lainnya.</p></div>
    <div className="rounded-xl border border-[#D7E6F5] bg-[#F5F9FD] p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h3 className="font-semibold text-[#17365D]">Template impor data anggota</h3>
          <p className="text-sm text-zinc-600">Template Excel (.xlsx) dengan header tabel, warna baris, kolom yang jelas, dan 25 baris kosong. Field mengikuti database anggota: full_name, contact, account_email.</p>
          <p className="text-xs text-zinc-500">CSV tidak mendukung warna atau format tabel, jadi gunakan template Excel ini untuk mengisi data.</p>
        </div>
        <a href={"/api/events/" + eventId + "/export/template-members"} className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#1F4E78] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#17365D]">Unduh template .xlsx ↓</a>
      </div>
    </div>
    <div>
      <h3 className="mb-2 text-sm font-semibold text-zinc-700">Ekspor data yang sudah tersimpan</h3>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {options.map(([type, label]) => <a key={type} href={"/api/events/" + eventId + "/export/" + type} className="management-card flex items-center justify-between px-4 py-3.5 text-sm font-semibold text-[#407BB0] hover:bg-[#F8FAFC]"><span>{label}</span><span aria-hidden="true">↓ CSV</span></a>)}
      </div>
    </div>
    <p className="text-xs text-zinc-500">Setiap kategori diunduh sebagai file CSV terpisah. Data hanya dapat diunduh oleh Owner grup yang memiliki event tersebut.</p>
  </section>;
}
