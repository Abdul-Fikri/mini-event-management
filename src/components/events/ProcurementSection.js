"use client";

import Link from "next/link";
import { useState } from "react";
import { deleteProcurementItem, markProcurementReturned, syncProcurementItemToFinance } from "@/actions/procurement";
import { ConfirmDeleteButton } from "@/components/ui/ConfirmDeleteButton";
import ProcurementForm from "@/components/events/ProcurementForm";
import { Alert } from "@/components/ui/Alert";
import ListPagination from "@/components/ui/ListPagination";
import Modal from "@/components/ui/Modal";
import ProcurementFinanceSyncButton from "@/components/events/ProcurementFinanceSyncButton";

const PAGE_SIZE = 5;
const currency = (value) => value == null ? "—" : new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
const statusLabel = { not_started: "Belum dimulai", requested: "Diminta", ordered: "Dipesan", purchased: "Sudah dibeli", ready: "Siap digunakan", not_needed: "Tidak diperlukan" };
const procurementTypeLabel = { purchase: "Pembelian", borrow: "Peminjaman", inventory: "Inventaris", sponsor: "Kontribusi Sponsor" };
const dateFmt = (value) => value ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(new Date(value + "T00:00:00")) : "—";

export default function ProcurementSection({ eventId, items, members, categories, vendors = [], sponsorContributions = [], linkedProcurementIds = [], procurementError = "", standalone = false, eventBasePath = `/events/${eventId}` }) {
  const [page, setPage] = useState(1);
  const [activeItem, setActiveItem] = useState(null);
  const memberById = new Map(members.map((member) => [member.id, member]));
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const vendorById = new Map(vendors.map((vendor) => [vendor.id, vendor]));
  const linkedIds = new Set(linkedProcurementIds);
  const active = items.filter((item) => item.status !== "not_needed" && (item.procurement_type ?? "purchase") === "purchase");
  const estimate = active.reduce((sum, item) => sum + (item.est_unit_price ?? 0) * Number(item.quantity), 0);
  const commitment = active.filter((item) => item.status === "ordered").reduce((sum, item) => sum + (item.est_unit_price ?? 0) * Number(item.quantity), 0);
  const actual = active.filter((item) => ["purchased", "ready"].includes(item.status)).reduce((sum, item) => sum + (item.actual_unit_price ?? 0) * Number(item.quantity), 0);
  const count = { not_started: 0, requested: 0, ordered: 0, purchased: 0, ready: 0, not_needed: 0 };
  items.forEach((item) => { count[item.status] = (count[item.status] ?? 0) + 1; });
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const visibleItems = items.slice(startIndex, startIndex + PAGE_SIZE);
  const basePath = `${eventBasePath}/pengadaan`;
  const returnTo = standalone ? `${basePath}/all` : basePath;

  return (
    <section className="management-panel space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {standalone ? <Link href={basePath} className="management-link text-sm hover:underline">← Kembali ke Pengadaan</Link> : null}
          <h2 className={standalone ? "mt-2 text-xl font-semibold" : "text-lg font-semibold"}>{standalone ? "Semua kebutuhan pengadaan" : "Manajemen perlengkapan"}</h2>
          <p className="text-sm text-zinc-600">Kelola pembelian, peminjaman, dan inventaris. Hanya jenis Pembelian yang membentuk komitmen atau transaksi Keuangan.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!standalone ? <button type="button" onClick={() => setActiveItem({ mode: "add" })} className="rounded-xl bg-[#407BB0] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#32628E]">+ Tambah kebutuhan</button> : null}
          {!standalone && items.length > 0 ? (
            <Link href={`${basePath}/all`} className="shrink-0 rounded-xl border border-[#D7E5F1] bg-[#EDF4FA] px-3.5 py-2.5 text-sm font-semibold text-[#32628E] transition-colors hover:bg-[#E5EFF8]">Lihat semua pengadaan</Link>
          ) : null}
        </div>
      </div>

      {procurementError === "missing_actual_price" ? <Alert>Isi harga aktual lebih dari Rp0 sebelum mencatat pembelian ke Keuangan.</Alert> : null}
      {procurementError === "missing_purchase_date" ? <Alert>Isi tanggal pembelian yang sebenarnya pada form Edit kebutuhan, lalu klik Catat ke Keuangan. Sistem tidak menebak tanggal untuk data pengadaan lama.</Alert> : null}
      {procurementError === "sync_failed" ? <Alert>Pengadaan belum berhasil disinkronkan. Pastikan migration integrasi Pengadaan–Keuangan sudah diterapkan, lalu coba lagi.</Alert> : null}
      {procurementError === "item_not_found" ? <Alert>Item pengadaan tidak ditemukan.</Alert> : null}
      {procurementError === "not_purchased" ? <Alert>Hanya item Pembelian berstatus Sudah dibeli atau Siap digunakan yang dapat dicatat sebagai pengeluaran.</Alert> : null}
      {procurementError === "not_purchase" ? <Alert>Hanya jenis Pembelian yang dapat dicatat ke Keuangan.</Alert> : null}
      {procurementError === "not_returnable" ? <Alert>Hanya barang Peminjaman yang sedang dipinjam yang dapat ditandai dikembalikan.</Alert> : null}
      {procurementError === "return_failed" ? <Alert>Barang belum berhasil ditandai dikembalikan. Coba lagi.</Alert> : null}
      {procurementError === "vendor_event_unavailable" ? <Alert>Daftar Vendor Event belum tersedia. Buka menu Vendor Event atau periksa migration.</Alert> : null}

      {!standalone ? (
        <>
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="management-stat p-3"><p className="text-xs text-zinc-500">Total estimasi kebutuhan</p><p className="mt-1 text-lg font-semibold">{currency(estimate)}</p></div>
            <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3"><p className="text-xs text-amber-800">Komitmen (status Dipesan)</p><p className="mt-1 text-lg font-semibold">{currency(commitment)}</p></div>
            <div className="management-stat p-3"><p className="text-xs text-zinc-500">Pengeluaran pembelian</p><p className="mt-1 text-lg font-semibold">{currency(actual)}</p></div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {Object.entries(statusLabel).map(([key, label]) => <div key={key} className="management-stat p-2.5"><p className="text-xs text-zinc-500">{label}</p><p className="mt-1 text-lg font-semibold tabular-nums">{count[key]}</p></div>)}
          </div>
        </>
      ) : null}

      {items.length ? (
        <>
          <p className="text-xs text-zinc-500" aria-live="polite">Menampilkan {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, items.length)} dari {items.length} kebutuhan.</p>
          <div className="space-y-3">
            {visibleItems.map((item) => {
              const isPurchase = (item.procurement_type ?? "purchase") === "purchase";
              const isBorrow = item.procurement_type === "borrow";
              const isSponsor = item.procurement_type === "sponsor";
              const isPurchased = isPurchase && ["purchased", "ready"].includes(item.status);
              const isLinked = linkedIds.has(item.id);
              return (
                <article key={item.id} className="management-card p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">{item.name}</h3>
                        <span className="rounded-full bg-[#EDF4FA] px-2 py-0.5 text-xs text-[#32628E]">{procurementTypeLabel[item.procurement_type ?? "purchase"]}</span>
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700">{isBorrow && item.returned_at ? "Sudah dikembalikan" : isBorrow && item.status === "ready" ? "Sedang dipinjam" : statusLabel[item.status]}</span>
                        {item.status === "ordered" ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-800">Komitmen anggaran</span> : null}
                        {isPurchased ? <span className={`rounded-full px-2 py-0.5 text-xs ${isLinked ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{isLinked ? "Tercatat di Keuangan" : "Belum terhubung ke Keuangan"}</span> : null}
                      </div>
                      <p className="mt-1 text-sm text-zinc-600">{Number(item.quantity)} {item.unit ?? "unit"} · {isPurchase ? (categoryById.get(item.category_id)?.name ?? "Tanpa kategori") : isBorrow ? "Barang pinjaman" : "Barang inventaris"}</p>
                      {item.specification ? <p className="mt-1 text-sm text-zinc-600">{item.specification}</p> : null}
                      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                        {isPurchase ? <><div><dt className="text-zinc-500">Estimasi total</dt><dd className="font-medium">{currency(item.est_unit_price == null ? null : Number(item.est_unit_price) * Number(item.quantity))}</dd></div><div><dt className="text-zinc-500">Aktual total</dt><dd className="font-medium">{currency(item.actual_unit_price == null ? null : Number(item.actual_unit_price) * Number(item.quantity))}</dd></div></> : null}
                        <div><dt className="text-zinc-500">PIC</dt><dd>{memberById.get(item.pic_member_id)?.full_name ?? "Belum ditentukan"}</dd></div>
                        <div><dt className="text-zinc-500">{isSponsor ? "Kontribusi Sponsor" : isPurchase ? "Supplier / toko" : isBorrow ? "Pemilik / pemberi pinjaman" : "Sumber inventaris"}</dt><dd>{isSponsor ? item.supplier ?? "Kontribusi sponsor" : vendorById.get(item.vendor_id)?.name ?? item.supplier ?? "—"}</dd></div>
                        {isPurchase ? <div><dt className="text-zinc-500">Tanggal pembelian</dt><dd>{dateFmt(item.purchased_date)}</dd></div> : isBorrow ? <div><dt className="text-zinc-500">Rencana pengembalian</dt><dd>{dateFmt(item.expected_return_date)}</dd></div> : null}
                      </dl>
                      {item.notes ? <p className="mt-2 whitespace-pre-wrap text-xs text-zinc-500">Catatan: {item.notes}</p> : null}
                      {item.status === "ordered" ? <Link className="mt-2 inline-block text-xs font-semibold text-[#407BB0] hover:text-[#32628E] hover:underline" href={`${eventBasePath}/keuangan`}>Lihat komitmen di Keuangan →</Link> : null}
                      {isPurchased && isLinked ? <Link className="mt-2 inline-block text-xs font-semibold text-[#407BB0] hover:text-[#32628E] hover:underline" href={`${eventBasePath}/keuangan`}>Lihat transaksi di Keuangan →</Link> : null}
                      {isBorrow && item.status === "ready" && !item.returned_at ? <form action={markProcurementReturned} className="mt-3"><input type="hidden" name="event_id" value={eventId}/><input type="hidden" name="item_id" value={item.id}/><input type="hidden" name="return_to" value={returnTo}/><button type="submit" className="rounded-xl border border-[#D7E6F5] bg-white px-3 py-2 text-sm font-semibold text-[#407BB0] hover:bg-[#F0F5FA]">Tandai dikembalikan</button></form> : null}
                      {isPurchased && !isLinked ? (
                        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                          <p className="text-sm text-amber-900">Item pembelian ini belum terhubung ke transaksi Keuangan. Jika ini data lama, pastikan pembeliannya belum pernah dicatat manual agar tidak terjadi pencatatan ganda.</p>
                          <form action={syncProcurementItemToFinance} className="mt-2">
                            <input type="hidden" name="event_id" value={eventId} />
                            <input type="hidden" name="item_id" value={item.id} />
                            <input type="hidden" name="return_to" value={returnTo} />
                            <ProcurementFinanceSyncButton />
                          </form>
                        </div>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2 sm:pl-3">
                      <button
                        type="button"
                        onClick={() => setActiveItem({ mode: "edit", item })}
                        className="inline-flex items-center justify-center rounded-xl border border-[#D7E6F5] bg-white px-3.5 py-2 text-sm font-semibold text-[#407BB0] transition-colors hover:bg-[#F0F5FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#407BB0]"
                      >
                        Edit
                      </button>
                      <form action={deleteProcurementItem}>
                        <input type="hidden" name="event_id" value={eventId} />
                        <input type="hidden" name="return_to" value={returnTo} />
                        <input type="hidden" name="item_id" value={item.id} />
                        <ConfirmDeleteButton message={`Hapus kebutuhan "${item.name}"? Jika sudah dibeli, transaksi pengeluarannya akan tetap tersimpan di Keuangan.`}>Hapus</ConfirmDeleteButton>
                      </form>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <ListPagination currentPage={currentPage} totalPages={totalPages} onPageChange={setPage} />
        </>
      ) : (
        <p className="management-empty p-5 text-center text-sm text-[#64748B]">Belum ada kebutuhan perlengkapan untuk event ini.</p>
      )}

      <Modal
        open={Boolean(activeItem)}
        onClose={() => setActiveItem(null)}
        title={activeItem?.mode === "edit" ? "Edit kebutuhan pengadaan" : "Tambah kebutuhan pengadaan"}
        description={activeItem?.mode === "edit" ? "Perbarui kebutuhan, jenis pengadaan, progres, dan detailnya." : "Catat kebutuhan event, jenis pengadaan, dan penanggung jawabnya."}
      >
        {activeItem ? <ProcurementForm key={activeItem.mode === "edit" ? activeItem.item.id : "new-procurement-item"} eventId={eventId} members={members} categories={categories} vendors={vendors} sponsorContributions={sponsorContributions} item={activeItem.item ?? null} returnTo={returnTo} eventBasePath={eventBasePath} /> : null}
      </Modal>
    </section>
  );
}
