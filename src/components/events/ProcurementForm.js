"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { saveProcurementItem } from "@/actions/procurement";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { MoneyField } from "@/components/ui/MoneyField";

const initial = { message: "", errors: {}, values: {} };
const selectClass =
  "block w-full rounded-xl border border-[#D8E3ED] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#8FB0CE] focus:outline-none focus:ring-2 focus:ring-[#8FB0CE]/20";

export default function ProcurementForm({
  eventId,
  members,
  categories,
  vendors = [],
  sponsorContributions = [],
  item = null,
  returnTo = `/events/${eventId}/pengadaan`,
  eventBasePath = `/events/${eventId}`,
}) {
  const [state, action, pending] = useActionState(
    saveProcurementItem.bind(null, eventId, item?.id ?? null),
    initial,
  );
  const value = (key) => state.values?.[key] ?? item?.[key] ?? "";
  const [type, setType] = useState(value("procurement_type") || "purchase");
  const [status, setStatus] = useState(value("status") || "not_started");
  const [vendorId, setVendorId] = useState(value("vendor_id") || "");
  const [fulfillmentSource, setFulfillmentSource] = useState(value("fulfillment_source") || (item?.vendor_id ? "vendor" : "other"));
  const [sponsorContributionId, setSponsorContributionId] = useState(value("sponsor_contribution_id") || "");
  const isPurchase = type === "purchase";
  const isBorrow = type === "borrow";
  const isSponsor = type === "sponsor";
  const statusOptions = isPurchase
    ? [
        ["not_started", "Belum dimulai"],
        ["requested", "Diminta"],
        ["ordered", "Dipesan"],
        ["purchased", "Sudah dibeli"],
        ["ready", "Siap digunakan"],
        ["not_needed", "Tidak diperlukan"],
      ]
    : [
        ["not_started", "Belum dimulai"],
        ["requested", isBorrow ? "Menunggu peminjaman" : isSponsor ? "Menunggu kontribusi" : "Diminta"],
        ["ready", isBorrow ? "Sedang dipinjam" : isSponsor ? "Kontribusi diterima / siap digunakan" : "Siap digunakan"],
        ["not_needed", "Tidak diperlukan"],
      ];
  const typeLabel = isPurchase
    ? "Pembelian"
    : isBorrow
      ? "Peminjaman"
      : isSponsor
        ? "Kontribusi Sponsor"
        : "Inventaris";
  const supplierLabel = isPurchase
    ? "Supplier / toko"
    : isBorrow
      ? "Pemilik / pemberi pinjaman"
      : isSponsor
        ? "Kontribusi Sponsor"
        : "Sumber inventaris";
  const defaultPurchaseDate = value("purchased_date") || "";

  // Server Action returns submitted values on validation/business-rule errors.
  // Sync the controlled selectors during render when state.values changes.
  const [prevValues, setPrevValues] = useState(state.values);
  if (prevValues !== state.values) {
    setPrevValues(state.values);
    const submitted = state.values;
    if (submitted && Object.keys(submitted).length > 0) {
      if (submitted.procurement_type) setType(submitted.procurement_type);
      if (submitted.status) setStatus(submitted.status);
      if (submitted.vendor_id !== undefined) setVendorId(submitted.vendor_id || "");
      if (submitted.fulfillment_source) setFulfillmentSource(submitted.fulfillment_source);
      if (submitted.sponsor_contribution_id !== undefined) setSponsorContributionId(submitted.sponsor_contribution_id || "");
    }
  }

  // TextField and MoneyField use defaultValue. Changing this key after an
  // ActionState response reapplies the returned draft values to those inputs.
  const formDraftKey = JSON.stringify(state.values ?? {});

  return (
    <form
      key={formDraftKey}
      action={action}
      className="management-form space-y-3 p-4"
    >
      <input type="hidden" name="return_to" value={returnTo} />
      {state.message ? <Alert>{state.message}</Alert> : null}

      <div>
        <label
          htmlFor={"proc-type-" + (item?.id ?? "new")}
          className="mb-1.5 block text-sm font-medium text-slate-700"
        >
          Jenis pengadaan <span className="text-red-600">*</span>
        </label>
        <select
          id={"proc-type-" + (item?.id ?? "new")}
          name="procurement_type"
          value={type}
          onChange={(event) => {
            const next = event.target.value;
            setType(next);
            if (next === "sponsor") { setFulfillmentSource("sponsor"); setVendorId(""); }
            else if (fulfillmentSource === "sponsor") { setFulfillmentSource("other"); setSponsorContributionId(""); }
            if (next !== "purchase" && ["ordered", "purchased"].includes(status)) {
              setStatus("requested");
            }
          }}
          className={selectClass}
        >
          <option value="purchase">Pembelian</option>
          <option value="borrow">Peminjaman</option>
          <option value="inventory">Inventaris tersedia</option>
          <option value="sponsor">Kontribusi Sponsor (non-tunai)</option>
        </select>
        <p className="mt-1 text-xs text-zinc-500">
          {isPurchase
            ? "Pembelian dapat menjadi komitmen dan pengeluaran Keuangan."
            : isBorrow
              ? "Barang dipinjam; tidak membuat transaksi Keuangan dan dapat ditandai sudah dikembalikan."
              : isSponsor
                ? "Barang atau jasa kontribusi sponsor dicatat tanpa membuat transaksi pengeluaran Keuangan."
                : "Barang sudah tersedia; tidak membuat transaksi Keuangan."}
        </p>
      </div>

      <TextField
        id={"proc-name-" + (item?.id ?? "new")}
        name="name"
        label="Nama barang / kebutuhan"
        defaultValue={value("name")}
        error={state.errors?.name}
        required
      />
      <TextField
        id={"proc-spec-" + (item?.id ?? "new")}
        name="specification"
        label="Spesifikasi"
        defaultValue={value("specification")}
        error={state.errors?.specification}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          id={"proc-qty-" + (item?.id ?? "new")}
          name="quantity"
          label="Jumlah"
          type="number"
          min="0.01"
          step="0.01"
          defaultValue={value("quantity") || "1"}
          error={state.errors?.quantity}
          required
        />
        <TextField
          id={"proc-unit-" + (item?.id ?? "new")}
          name="unit"
          label="Satuan"
          hint="Contoh: pcs, kotak, meter, paket"
          defaultValue={value("unit")}
          error={state.errors?.unit}
        />
      </div>

      {/* Keep purchase-only controls mounted while hidden. This retains their
          unsaved values when the Owner switches to Borrow/Inventory and back. */}
      <div hidden={!isPurchase} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <MoneyField
            id={"proc-est-" + (item?.id ?? "new")}
            name="est_unit_price"
            label="Estimasi harga satuan (Rp)"
            defaultValue={value("est_unit_price")}
            hint="Dipakai menghitung komitmen saat status Dipesan."
            error={state.errors?.est_unit_price}
          />
          <MoneyField
            id={"proc-actual-" + (item?.id ?? "new")}
            name="actual_unit_price"
            label="Harga aktual satuan (Rp)"
            defaultValue={value("actual_unit_price")}
            hint="Wajib lebih dari Rp0 saat sudah dibeli/siap digunakan."
            error={state.errors?.actual_unit_price}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor={"proc-category-" + (item?.id ?? "new")}
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Kategori anggaran
            </label>
            <select
              id={"proc-category-" + (item?.id ?? "new")}
              name="category_id"
              defaultValue={value("category_id")}
              className={selectClass}
            >
              <option value="">Tanpa kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {state.errors?.category_id ? (
              <p className="mt-1 text-sm text-red-700">
                {state.errors.category_id}
              </p>
            ) : null}
          </div>
          <TextField
            id={"proc-date-" + (item?.id ?? "new")}
            name="purchased_date"
            label="Tanggal pembelian"
            type="date"
            defaultValue={defaultPurchaseDate}
            hint="Untuk pembelian baru, tanggal kosong memakai hari ini (WIB). Data lama perlu tanggal sebenarnya sebelum disinkronkan."
            error={state.errors?.purchased_date}
          />
        </div>
      </div>

      {/* Keep the planned return date mounted too, so changing between types
          does not discard an already-entered date from this unsaved draft. */}
      <div hidden={!isBorrow}>
        <TextField
          id={"proc-return-date-" + (item?.id ?? "new")}
          name="expected_return_date"
          label="Tanggal rencana pengembalian"
          type="date"
          defaultValue={value("expected_return_date")}
          hint="Opsional. Bisa diisi agar jadwal pengembalian barang mudah dipantau."
          error={state.errors?.expected_return_date}
        />
      </div>

      {!isPurchase ? (
        <div className="rounded-xl border border-[#D7E5F1] bg-[#F8FAFC] p-3 text-sm text-slate-600">
          Jenis {typeLabel.toLowerCase()} tidak memerlukan harga dan tidak akan
          dicatat sebagai pengeluaran di Keuangan.
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor={"proc-pic-" + (item?.id ?? "new")}
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            PIC
          </label>
          <select
            id={"proc-pic-" + (item?.id ?? "new")}
            name="pic_member_id"
            defaultValue={value("pic_member_id")}
            className={selectClass}
          >
            <option value="">Belum ditentukan</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.full_name}
              </option>
            ))}
          </select>
          {state.errors?.pic_member_id ? (
            <p className="mt-1 text-sm text-red-700">
              {state.errors.pic_member_id}
            </p>
          ) : null}
        </div>
        <div>
          <label
            htmlFor={"proc-status-" + (item?.id ?? "new")}
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Status pengadaan
          </label>
          <select
            id={"proc-status-" + (item?.id ?? "new")}
            name="status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className={selectClass}
          >
            {statusOptions.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-zinc-500">
            {isPurchase
              ? "Dipesan menjadi komitmen; Sudah dibeli/Siap digunakan dicatat sebagai pengeluaran."
              : isBorrow
                ? "Status Siap digunakan berarti barang sedang dipinjam; tandai pengembalian pada kartu item."
                : "Inventaris tidak membuat komitmen atau transaksi Keuangan."}
          </p>
          {state.errors?.status ? (
            <p className="mt-1 text-sm text-red-700">{state.errors.status}</p>
          ) : null}
        </div>
      </div>


      <div className="space-y-3">
        <label className="block text-sm font-medium text-slate-700">Sumber pemenuhan</label>
        <select name="fulfillment_source" value={fulfillmentSource} onChange={(event) => {
          const next = event.target.value;
          setFulfillmentSource(next);
          if (next === "sponsor") { setType("sponsor"); setStatus("requested"); setVendorId(""); }
          else if (type === "sponsor") { setType("inventory"); setStatus("not_started"); }
          if (next !== "sponsor") setSponsorContributionId("");
        }} className={selectClass}>
          <option value="vendor">Vendor Event</option><option value="sponsor">Kontribusi Sponsor</option><option value="other">Internal / sumber lainnya</option>
        </select>
        {fulfillmentSource === "sponsor" ? (
          <div>
            <label htmlFor={"proc-sponsor-contribution-" + (item?.id ?? "new")} className="mb-1.5 block text-sm font-medium text-slate-700">Kontribusi Sponsor</label>
            <select id={"proc-sponsor-contribution-" + (item?.id ?? "new")} name="sponsor_contribution_id" value={sponsorContributionId} onChange={(event) => setSponsorContributionId(event.target.value)} required className={selectClass}>
              <option value="">Pilih kontribusi barang / jasa…</option>
              {sponsorContributions.map((contribution) => <option key={contribution.id} value={contribution.id}>{contribution.sponsor?.sponsor_name || "Sponsor"} · {contribution.title}</option>)}
            </select>
            <p className="mt-1 text-xs text-slate-500">Kontribusi non-tunai dicatat tanpa membuat pengeluaran Finance.</p>
            {state.errors?.sponsor_contribution_id ? <p className="mt-1 text-sm text-red-700">{state.errors.sponsor_contribution_id}</p> : null}
            {sponsorContributions.length === 0 ? <Link href={`${eventBasePath}/sponsors`} className="mt-1 inline-flex text-xs font-semibold text-[#407BB0] hover:underline">Tambahkan kontribusi di Sponsor Event →</Link> : null}
          </div>
        ) : fulfillmentSource === "vendor" ? (
          <div>
            <label htmlFor={"proc-vendor-" + (item?.id ?? "new")} className="mb-1.5 block text-sm font-medium text-slate-700">Vendor Event</label>
            <select id={"proc-vendor-" + (item?.id ?? "new")} name="vendor_id" value={vendorId} onChange={(event) => setVendorId(event.target.value)} className={selectClass}>
              <option value="">Pilih Vendor Event…</option>
              {vendors.map((vendor) => <option key={vendor.id} value={vendor.id} disabled={vendor.status === "archived" && vendor.id !== item?.vendor_id}>{vendor.name}{vendor.status === "archived" ? " (diarsipkan)" : ""}</option>)}
            </select>
            <p className="mt-1 text-xs text-slate-500">Vendor yang tersedia berasal dari menu Vendor Event.</p>
            {state.errors?.vendor_id ? <p className="mt-1 text-sm text-red-700">{state.errors.vendor_id}</p> : null}
            {vendors.length === 0 ? <Link href={`${eventBasePath}/vendors`} className="mt-1 inline-flex text-xs font-semibold text-[#407BB0] hover:underline">Kelola Vendor Event →</Link> : null}
          </div>
        ) : (
          <TextField id={"proc-supplier-" + (item?.id ?? "new")} name="supplier" label={supplierLabel} defaultValue={value("supplier")} error={state.errors?.supplier}/>
        )}
      </div>
      <TextField
        id={"proc-notes-" + (item?.id ?? "new")}
        name="notes"
        label="Catatan"
        multiline
        defaultValue={value("notes")}
        error={state.errors?.notes}
      />
      <Button type="submit" pending={pending} pendingText="Menyimpan…">
        {item ? "Simpan perubahan" : "Tambah kebutuhan"}
      </Button>
    </form>
  );
}
