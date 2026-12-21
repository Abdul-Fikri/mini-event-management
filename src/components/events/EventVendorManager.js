"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { addVendorToEvent, setEventVendorStatus, updateEventVendorBookingStatus } from "@/actions/event-vendors";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import ListPagination from "@/components/ui/ListPagination";
import {
  EVENT_VENDOR_BOOKING_LABELS,
  EVENT_VENDOR_ERROR_MESSAGES,
  EVENT_VENDOR_STATUS_LABELS,
} from "@/lib/validators/event-vendor";

const bookingLabels = EVENT_VENDOR_BOOKING_LABELS;
const currency = (value) => new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
}).format(value || 0);

export default function EventVendorManager({
  eventId,
  eventVendors,
  availableVendors,
  procurementItems,
  financeTransactions,
  errorCode = "",
  eventBasePath = `/events/${eventId}`,
  isPanitia = false,
}) {
  const returnTo = `${eventBasePath}/vendors`;
  const [search, setSearch] = useState("");
  const [bookingFilter, setBookingFilter] = useState("all");
  const [connectionFilter, setConnectionFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;
  const itemByVendor = new Map();
  procurementItems.forEach((item) => {
    if (!item.vendor_id) return;
    const list = itemByVendor.get(item.vendor_id) ?? [];
    list.push(item);
    itemByVendor.set(item.vendor_id, list);
  });
  const expenseByItem = new Map(financeTransactions.map((transaction) => [
    transaction.procurement_item_id,
    Number(transaction.amount || 0),
  ]));
  const filteredVendors = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("id-ID");
    return eventVendors.filter((eventVendor) => {
      const vendor = eventVendor.vendor;
      const searchable = [
        vendor?.name,
        vendor?.category,
        vendor?.contact_name,
        vendor?.phone,
        vendor?.email,
        eventVendor.service_snapshot,
        eventVendor.notes,
      ].filter(Boolean).join(" ").toLocaleLowerCase("id-ID");
      const matchesSearch = !term || searchable.includes(term);
      const matchesBooking = bookingFilter === "all" || eventVendor.booking_status === bookingFilter;
      const matchesConnection = connectionFilter === "all" || eventVendor.status === connectionFilter;
      return matchesSearch && matchesBooking && matchesConnection;
    });
  }, [eventVendors, search, bookingFilter, connectionFilter]);
  const totalPages = Math.max(1, Math.ceil(filteredVendors.length / pageSize));
  const visibleVendors = filteredVendors.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const message = EVENT_VENDOR_ERROR_MESSAGES[errorCode];

  return (
    <div className="space-y-5">
      <section className="management-panel space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Tambahkan Vendor ke Event</h2>
          <p className="mt-1 text-sm text-slate-600">
            Pilih Vendor yang sudah terdaftar di Master Vendor grup. Harga dan transaksi dicatat di Pengadaan dan Keuangan, bukan di halaman ini.
          </p>
        </div>
        {message ? <Alert>{message}</Alert> : null}
        {availableVendors.length ? (
          <form action={addVendorToEvent} className="space-y-3">
            <input type="hidden" name="event_id" value={eventId} />
            <input type="hidden" name="return_to" value={returnTo} />
            <div>
              <label htmlFor="event-vendor-select" className="mb-1.5 block text-sm font-medium text-slate-700">Master Vendor</label>
              <select id="event-vendor-select" name="vendor_id" required defaultValue="" className="block w-full rounded-xl border border-[#D8E3ED] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8FB0CE] focus:outline-none focus:ring-2 focus:ring-[#8FB0CE]/20">
                <option value="" disabled>Pilih Vendor dari Master Vendor…</option>
                {availableVendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name}{vendor.category ? " · " + vendor.category : ""}</option>)}
              </select>
            </div>
            <TextField id="event-vendor-service" name="service_snapshot" label="Layanan untuk event (opsional)" hint="Contoh: konsumsi peserta, sewa sound system, dekorasi panggung." />
            <TextField id="event-vendor-notes" name="notes" label="Catatan event (opsional)" multiline />
            <Button type="submit" pendingText="Menambahkan…">Tambahkan Vendor ke Event</Button>
          </form>
        ) : (
          <div className="rounded-xl border border-dashed border-[#D8E3ED] bg-[#F8FAFC] p-4">
            <p className="text-sm font-medium text-slate-800">
              {eventVendors.length ? "Semua Vendor aktif dari Master Vendor sudah terhubung ke event ini." : "Belum ada Vendor aktif yang tersedia."}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {eventVendors.length ? "Jika membutuhkan vendor lain, tambahkan informasi vendor baru di direktori grup." : "Tambahkan informasi Vendor di direktori grup terlebih dahulu, lalu kembali ke event ini."}
            </p>
            {!isPanitia ? <Link href="/vendors" className="mt-3 inline-flex text-sm font-semibold text-[#407BB0] hover:underline">Buka Master Vendor →</Link> : null}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Vendor yang terhubung</h2>
            <p className="mt-1 text-sm text-slate-500">{filteredVendors.length} dari {eventVendors.length} Vendor</p>
          </div>
        </div>
        {eventVendors.length ? (
          <>
            <div className="management-panel grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_190px_190px]">
              <div>
                <label htmlFor="event-vendor-search" className="mb-1.5 block text-sm font-medium text-slate-700">Cari Vendor</label>
                <input
                  id="event-vendor-search"
                  type="search"
                  value={search}
                  onChange={(event) => { setSearch(event.target.value); setCurrentPage(1); }}
                  placeholder="Nama, kategori, kontak, layanan..."
                  className="block w-full rounded-xl border border-[#D8E3ED] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-slate-400 focus:border-[#8FB0CE] focus:outline-none focus:ring-2 focus:ring-[#8FB0CE]/20"
                />
              </div>
              <div>
                <label htmlFor="event-vendor-booking-filter" className="mb-1.5 block text-sm font-medium text-slate-700">Status kerja sama</label>
                <select
                  id="event-vendor-booking-filter"
                  value={bookingFilter}
                  onChange={(event) => { setBookingFilter(event.target.value); setCurrentPage(1); }}
                  className="block w-full rounded-xl border border-[#D8E3ED] bg-white px-3 py-2.5 text-sm text-[#1E293B]"
                >
                  <option value="all">Semua status</option>
                  {Object.entries(bookingLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="event-vendor-connection-filter" className="mb-1.5 block text-sm font-medium text-slate-700">Status vendor</label>
                <select
                  id="event-vendor-connection-filter"
                  value={connectionFilter}
                  onChange={(event) => { setConnectionFilter(event.target.value); setCurrentPage(1); }}
                  className="block w-full rounded-xl border border-[#D8E3ED] bg-white px-3 py-2.5 text-sm text-[#1E293B]"
                >
                  <option value="all">Semua vendor</option>
                  <option value="active">{EVENT_VENDOR_STATUS_LABELS.active}</option>
                  <option value="archived">{EVENT_VENDOR_STATUS_LABELS.archived}</option>
                </select>
              </div>
            </div>
            {visibleVendors.length ? visibleVendors.map((eventVendor) => {
              const vendor = eventVendor.vendor;
              const items = itemByVendor.get(eventVendor.vendor_id) ?? [];
              const purchaseItems = items.filter((item) => (item.procurement_type ?? "purchase") === "purchase" && item.status !== "not_needed");
              const estimate = purchaseItems.reduce((sum, item) => sum + Number(item.est_unit_price || 0) * Number(item.quantity || 0), 0);
              const linkedExpense = items.reduce((sum, item) => sum + (expenseByItem.get(item.id) ?? 0), 0);
              return (
                <article key={eventVendor.id} className="management-panel space-y-4 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-slate-900">{vendor?.name ?? "Vendor"}</h3>
                        <span className={eventVendor.status === "active" ? "rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700" : "rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600"}>
                          {EVENT_VENDOR_STATUS_LABELS[eventVendor.status] ?? eventVendor.status}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{vendor?.category || "Kategori belum diisi"}{vendor?.contact_name ? " · " + vendor.contact_name : ""}</p>
                      {vendor?.phone || vendor?.email ? <p className="mt-1 text-xs text-slate-500">{[vendor?.phone, vendor?.email].filter(Boolean).join(" · ")}</p> : null}
                      {eventVendor.service_snapshot ? <p className="mt-2 text-sm text-slate-700">Layanan: {eventVendor.service_snapshot}</p> : null}
                      {eventVendor.notes ? <p className="mt-1 whitespace-pre-wrap text-xs text-slate-500">Catatan: {eventVendor.notes}</p> : null}
                    </div>
                    <form action={setEventVendorStatus}>
                      <input type="hidden" name="event_id" value={eventId} />
                      <input type="hidden" name="return_to" value={returnTo} />
                      <input type="hidden" name="event_vendor_id" value={eventVendor.id} />
                      <input type="hidden" name="status" value={eventVendor.status === "active" ? "archived" : "active"} />
                      <Button type="submit" variant="secondary" pendingText={eventVendor.status === "active" ? "Mengarsipkan…" : "Mengaktifkan…"}>{eventVendor.status === "active" ? "Keluarkan dari event" : "Aktifkan kembali"}</Button>
                    </form>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="management-stat p-3"><p className="text-xs text-slate-500">Item pengadaan</p><p className="mt-1 text-lg font-semibold tabular-nums">{items.length}</p></div>
                    <div className="management-stat p-3"><p className="text-xs text-slate-500">Estimasi pengadaan</p><p className="mt-1 text-sm font-semibold">{currency(estimate)}</p></div>
                    <div className="management-stat p-3"><p className="text-xs text-slate-500">Pengeluaran tercatat di Keuangan</p><p className="mt-1 text-sm font-semibold">{currency(linkedExpense)}</p></div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F6] pt-3">
                    <span className="text-xs text-slate-500">Status kerja sama</span>
                    <form action={updateEventVendorBookingStatus} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="event_id" value={eventId} />
                      <input type="hidden" name="return_to" value={returnTo} />
                      <input type="hidden" name="event_vendor_id" value={eventVendor.id} />
                      <select name="booking_status" defaultValue={eventVendor.booking_status} aria-label={"Status kerja sama " + (vendor?.name ?? "Vendor")} className="rounded-lg border border-[#D8E3ED] bg-white px-3 py-2 text-xs text-slate-700">
                        {Object.entries(bookingLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                      <Button type="submit" variant="secondary" pendingText="Menyimpan…" className="px-3 py-1.5 text-xs">Simpan status</Button>
                    </form>
                  </div>
                  <p className="text-xs text-slate-500">Harga, jumlah, dan transaksi tetap dikelola di <Link className="font-semibold text-[#407BB0] hover:underline" href={`${eventBasePath}/pengadaan`}>Pengadaan</Link> dan <Link className="font-semibold text-[#407BB0] hover:underline" href={`${eventBasePath}/keuangan`}>Keuangan</Link>.</p>
                </article>
              );
            }) : (
              <div className="management-empty p-8 text-center">
                <p className="font-medium text-slate-800">Vendor tidak ditemukan.</p>
                <p className="mt-1 text-sm text-slate-600">Coba ubah kata pencarian atau filter yang dipilih.</p>
              </div>
            )}
            <ListPagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
          </>
        ) : (
          <div className="management-empty p-8 text-center">
            <p className="font-medium text-slate-800">Belum ada Vendor yang dihubungkan ke event ini.</p>
            <p className="mt-1 text-sm text-slate-600">Tambahkan vendor dari Master Vendor di atas. Setelah terhubung, vendor dapat dipilih pada form Pengadaan.</p>
          </div>
        )}
      </section>
    </div>
  );
}
