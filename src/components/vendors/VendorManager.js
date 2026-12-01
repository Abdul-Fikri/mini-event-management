"use client";

import { useActionState, useState } from "react";
import { saveVendor, setVendorStatus } from "@/actions/vendors";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";

const initialState = { message: "", errors: {}, values: {} };

const FIELDS = [
  ["category", "Kategori"],
  ["contact_name", "Nama kontak"],
  ["phone", "Telepon"],
  ["email", "Email"],
  ["website", "Website"],
  ["address", "Alamat"],
  ["service_area", "Area layanan"],
  ["indicative_price_note", "Catatan harga referensi (bukan transaksi)"],
];

function VendorForm({ vendor, onCancel }) {
  const [state, action, pending] = useActionState(
    saveVendor.bind(null, vendor?.id ?? null),
    initialState,
  );
  const value = (key) => state.values?.[key] ?? vendor?.[key] ?? "";
  const draftKey = JSON.stringify(state.values ?? {});

  return (
    <form key={draftKey} action={action} className="space-y-4">
      {state.message ? <Alert>{state.message}</Alert> : null}
      <TextField id="vendor-name" name="name" label="Nama Vendor" required defaultValue={value("name")} error={state.errors?.name} />
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(([key, label]) => (
          <TextField key={key} id={"vendor-" + key} name={key} label={label} type={key === "email" ? "email" : "text"} defaultValue={value(key)} error={state.errors?.[key]} />
        ))}
      </div>
      <TextField id="vendor-description" name="description" label="Deskripsi / layanan" multiline defaultValue={value("description")} error={state.errors?.description} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" pending={pending} pendingText="Menyimpan…">{vendor ? "Simpan perubahan" : "Tambah Vendor"}</Button>
        {vendor ? <Button type="button" variant="secondary" onClick={onCancel}>Batal</Button> : null}
      </div>
    </form>
  );
}

export default function VendorManager({ vendors }) {
  const [editing, setEditing] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  return (
    <div className="space-y-5">
      <section className="management-panel p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-900">{showCreate ? "Tambah Vendor" : editing ? "Edit Vendor" : "Master Vendor"}</h2>
            <p className="mt-1 text-sm text-slate-600">Simpan informasi vendor grup. Untuk menggunakannya di event, tambahkan vendor dari menu Vendor Event.</p>
          </div>
          {!showCreate && !editing ? <Button type="button" onClick={() => setShowCreate(true)}>Tambah Vendor</Button> : null}
        </div>
        {showCreate || editing ? (
          <VendorForm vendor={editing} onCancel={() => { setEditing(null); setShowCreate(false); }} />
        ) : null}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900">Daftar Vendor</h2>
          <span className="text-sm text-slate-500">{vendors.length} Vendor</span>
        </div>
        {vendors.length ? vendors.map((vendor) => (
          <article key={vendor.id} className="management-panel p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-slate-900">{vendor.name}</h3>
                  <span className={vendor.status === "active" ? "rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700" : "rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600"}>
                    {vendor.status === "active" ? "Aktif" : "Diarsipkan"}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{vendor.category || "Kategori belum diisi"}</p>
                {vendor.contact_name || vendor.phone || vendor.email ? <p className="mt-2 text-sm text-slate-600">{[vendor.contact_name, vendor.phone, vendor.email].filter(Boolean).join(" · ")}</p> : null}
                {vendor.service_area ? <p className="mt-1 text-xs text-slate-500">Area: {vendor.service_area}</p> : null}
                {vendor.description ? <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{vendor.description}</p> : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" onClick={() => { setEditing(vendor); setShowCreate(false); }}>Edit</Button>
                <form action={setVendorStatus}>
                  <input type="hidden" name="vendor_id" value={vendor.id} />
                  <input type="hidden" name="status" value={vendor.status === "active" ? "archived" : "active"} />
                  <Button type="submit" variant="secondary">{vendor.status === "active" ? "Arsipkan" : "Aktifkan"}</Button>
                </form>
              </div>
            </div>
          </article>
        )) : <div className="management-panel p-8 text-center text-sm text-slate-500">Belum ada Vendor di direktori grup. Tambahkan informasi Vendor di sini, lalu hubungkan ke event melalui menu Vendor Event. Harga final dan transaksi dicatat di Pengadaan dan Keuangan.</div>}
      </section>
    </div>
  );
}
