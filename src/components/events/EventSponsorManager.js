import {
  addSponsorBenefit,
  addSponsorContribution,
  createEventSponsor,
  recordSponsorCashReceipt,
  updateEventSponsorStatus,
  updateSponsorBenefitStatus,
} from "@/actions/event-sponsors";
import { Alert } from "@/components/ui/Alert";

const currency = (value) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value || 0));
const inputClass = "block w-full rounded-xl border border-[#D8E3ED] bg-white px-3 py-2.5 text-sm text-[#1E293B]";
const sponsorStatusLabels = { prospect: "Prospek", contacted: "Dihubungi", negotiating: "Negosiasi", confirmed: "Terkonfirmasi", fulfilled: "Selesai", cancelled: "Dibatalkan" };
const contributionTypeLabels = { cash: "Dana tunai", product: "Produk/barang", service: "Jasa", facility: "Fasilitas", other: "Lainnya" };
const contributionStatusLabels = { planned: "Direncanakan", committed: "Disepakati", partially_received: "Diterima sebagian", received: "Diterima", cancelled: "Dibatalkan" };
const benefitStatusLabels = { pending: "Belum mulai", in_progress: "Sedang diproses", completed: "Selesai", not_applicable: "Tidak berlaku" };

export default function EventSponsorManager({ eventId, sponsors, contributions, benefits, receipts, errorCode = "" }) {
  const receiptTotals = new Map();
  receipts.forEach((receipt) => receiptTotals.set(receipt.contribution_id, (receiptTotals.get(receipt.contribution_id) || 0) + Number(receipt.amount || 0)));
  const contributionBySponsor = new Map();
  contributions.forEach((item) => {
    const list = contributionBySponsor.get(item.event_sponsor_id) || [];
    list.push(item);
    contributionBySponsor.set(item.event_sponsor_id, list);
  });
  const benefitBySponsor = new Map();
  benefits.forEach((item) => {
    const list = benefitBySponsor.get(item.event_sponsor_id) || [];
    list.push(item);
    benefitBySponsor.set(item.event_sponsor_id, list);
  });
  const messages = {
    invalid: "Periksa kembali input. Nilai harus berupa angka rupiah yang valid dan field wajib harus diisi.",
    save_failed: "Data Sponsor gagal disimpan. Muat ulang halaman dan coba lagi.",
    over_receipt: "Jumlah penerimaan melebihi nilai kontribusi tunai yang disepakati.",
  };
  const totalAgreed = sponsors.filter((s) => s.status !== "cancelled").reduce((sum, s) => sum + Number(s.agreed_value || 0), 0);
  const cashReceived = receipts.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const inKindValue = contributions.filter((c) => c.contribution_type !== "cash" && c.status !== "cancelled").reduce((sum, c) => sum + Number(c.estimated_value || 0), 0);
  const pendingBenefits = benefits.filter((b) => !["completed", "not_applicable"].includes(b.status)).length;

  return (
    <div className="space-y-5">
      {messages[errorCode] ? <Alert>{messages[errorCode]}</Alert> : null}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Sponsor", sponsors.length],
          ["Nilai kesepakatan", currency(totalAgreed)],
          ["Dana diterima", currency(cashReceived)],
          ["Estimasi non-tunai", currency(inKindValue)],
        ].map(([label, value]) => <div key={label} className="management-panel p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-lg font-semibold text-slate-900">{value}</p></div>)}
      </section>

      <section className="management-panel space-y-3 p-5">
        <div>
          <h2 className="font-semibold text-slate-900">Tambah Sponsor ke Event</h2>
          <p className="mt-1 text-sm text-slate-600">Data sponsor dibuat di dalam event ini, tidak menjadi Master Sponsor global.</p>
        </div>
        <form action={createEventSponsor} className="grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="event_id" value={eventId}/>
          <label className="space-y-1 text-sm"><span>Nama perusahaan / brand *</span><input name="sponsor_name" required maxLength={160} className={inputClass}/></label>
          <label className="space-y-1 text-sm"><span>Paket sponsorship</span><input name="package_name" maxLength={120} placeholder="Contoh: Gold / custom" className={inputClass}/></label>
          <label className="space-y-1 text-sm"><span>Nilai kesepakatan (Rp) *</span><input name="agreed_value" type="number" min="0" step="1" required defaultValue="0" className={inputClass}/></label>
          <label className="space-y-1 text-sm"><span>PIC sponsor</span><input name="contact_name" maxLength={120} className={inputClass}/></label>
          <label className="space-y-1 text-sm"><span>Email</span><input name="email" type="email" maxLength={254} className={inputClass}/></label>
          <label className="space-y-1 text-sm"><span>Nomor telepon</span><input name="phone" maxLength={40} className={inputClass}/></label>
          <label className="space-y-1 text-sm sm:col-span-2"><span>Catatan</span><textarea name="notes" maxLength={2000} rows={2} className={inputClass}/></label>
          <div className="sm:col-span-2"><button className="rounded-xl bg-[#32628E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#284F73]">Tambah Sponsor</button></div>
        </form>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold text-slate-900">Sponsor Event</h2><span className="text-sm text-slate-500">{sponsors.length} sponsor · {pendingBenefits} benefit belum selesai</span></div>
        {!sponsors.length ? <div className="management-panel p-6 text-sm text-slate-600">Belum ada sponsor untuk event ini.</div> : sponsors.map((sponsor) => {
          const sponsorContributions = contributionBySponsor.get(sponsor.id) || [];
          const sponsorBenefits = benefitBySponsor.get(sponsor.id) || [];
          const sponsorCash = sponsorContributions.filter((c) => c.contribution_type === "cash").reduce((sum, c) => sum + (receiptTotals.get(c.id) || 0), 0);
          const contributionTotal = sponsorContributions.filter((c) => c.status !== "cancelled").reduce((sum, c) => sum + Number(c.estimated_value || 0), 0);
          return (
            <article key={sponsor.id} className="management-panel space-y-4 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold text-slate-900">{sponsor.sponsor_name}</h3><span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{sponsorStatusLabels[sponsor.status]}</span></div><p className="mt-1 text-sm text-slate-600">{sponsor.package_name || "Paket custom"}{sponsor.contact_name ? " · " + sponsor.contact_name : ""}</p><p className="mt-2 text-sm">Kesepakatan {currency(sponsor.agreed_value)} · Kontribusi tercatat {currency(contributionTotal)} · Dana diterima {currency(sponsorCash)}</p></div>
                <form action={updateEventSponsorStatus} className="flex items-center gap-2"><input type="hidden" name="event_id" value={eventId}/><input type="hidden" name="event_sponsor_id" value={sponsor.id}/><select name="status" defaultValue={sponsor.status} className={inputClass}>{Object.entries(sponsorStatusLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select><button className="rounded-lg border border-[#D8E3ED] px-3 py-2 text-xs font-semibold">Simpan</button></form>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <section className="rounded-xl border border-[#E2E8F0] p-3 space-y-3">
                  <h4 className="font-semibold text-sm">Kontribusi Sponsor</h4>
                  {sponsorContributions.map((item) => {
                    const received = receiptTotals.get(item.id) || 0;
                    const remaining = Math.max(0, Number(item.estimated_value || 0) - received);
                    return <div key={item.id} className="rounded-lg bg-slate-50 p-3 space-y-2">
                      <div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-medium">{item.title}</p><span className="text-xs text-slate-500">{contributionTypeLabels[item.contribution_type]}</span></div>
                      <p className="text-xs text-slate-600">{item.quantity ? `${item.quantity} ${item.unit || ""} · ` : ""}{currency(item.estimated_value)} · {contributionStatusLabels[item.status]}</p>
                      {item.contribution_type === "cash" ? <><p className="text-xs text-emerald-700">Diterima {currency(received)} · Sisa {currency(remaining)}</p>{remaining > 0 && item.status !== "cancelled" ? <form action={recordSponsorCashReceipt} className="grid gap-2 sm:grid-cols-3"><input type="hidden" name="event_id" value={eventId}/><input type="hidden" name="contribution_id" value={item.id}/><input name="amount" type="number" min="1" max={remaining} step="1" required placeholder="Jumlah diterima" className={inputClass}/><input name="received_at" type="date" required defaultValue={new Date().toISOString().slice(0,10)} className={inputClass}/><button className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white">Catat penerimaan</button></form> : null}</> : null}
                    </div>;
                  })}
                  <form action={addSponsorContribution} className="space-y-2 border-t border-slate-200 pt-3">
                    <input type="hidden" name="event_id" value={eventId}/><input type="hidden" name="event_sponsor_id" value={sponsor.id}/>
                    <label className="block text-xs font-medium">Jenis kontribusi<select name="contribution_type" className={inputClass}><option value="cash">Dana tunai</option><option value="product">Produk / barang</option><option value="service">Jasa</option><option value="facility">Fasilitas</option><option value="other">Lainnya</option></select></label>
                    <label className="block text-xs font-medium">Nama kontribusi *<input name="title" required maxLength={160} className={inputClass} placeholder="Contoh: Sponsorship tunai / 500 botol minuman"/></label>
                    <div className="grid grid-cols-2 gap-2"><label className="text-xs font-medium">Jumlah<input name="quantity" type="number" min="0.01" step="0.01" className={inputClass}/></label><label className="text-xs font-medium">Satuan<input name="unit" maxLength={40} className={inputClass} placeholder="pcs, paket"/></label></div>
                    <label className="block text-xs font-medium">Nilai estimasi / kesepakatan (Rp) *<input name="estimated_value" type="number" min="0" step="1" required defaultValue="0" className={inputClass}/></label>
                    <label className="block text-xs font-medium">Status kontribusi<select name="status" defaultValue="committed" className={inputClass}><option value="planned">Direncanakan</option><option value="committed">Disepakati</option><option value="partially_received">Diterima sebagian</option><option value="received">Diterima</option><option value="cancelled">Dibatalkan</option></select></label>
                    <label className="block text-xs font-medium">Catatan<textarea name="notes" maxLength={1000} rows={2} className={inputClass}/></label>
                    <button className="rounded-lg border border-[#D8E3ED] px-3 py-2 text-xs font-semibold">Tambah kontribusi</button>
                  </form>
                </section>

                <section className="rounded-xl border border-[#E2E8F0] p-3 space-y-3">
                  <h4 className="font-semibold text-sm">Benefit / Kewajiban Panitia</h4>
                  {sponsorBenefits.map((benefit) => <div key={benefit.id} className="rounded-lg bg-slate-50 p-3"><p className="text-sm font-medium">{benefit.title}</p>{benefit.description ? <p className="mt-1 text-xs text-slate-600">{benefit.description}</p> : null}<form action={updateSponsorBenefitStatus} className="mt-2 flex items-center gap-2"><input type="hidden" name="event_id" value={eventId}/><input type="hidden" name="benefit_id" value={benefit.id}/><select name="status" defaultValue={benefit.status} className={inputClass}>{Object.entries(benefitStatusLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select><button className="rounded-lg border border-[#D8E3ED] px-3 py-2 text-xs font-semibold">Update</button></form></div>)}
                  <form action={addSponsorBenefit} className="space-y-2 border-t border-slate-200 pt-3">
                    <input type="hidden" name="event_id" value={eventId}/><input type="hidden" name="event_sponsor_id" value={sponsor.id}/>
                    <label className="block text-xs font-medium">Benefit yang dijanjikan *<input name="title" required maxLength={160} className={inputClass} placeholder="Contoh: Logo di banner utama"/></label>
                    <label className="block text-xs font-medium">Detail<textarea name="description" maxLength={1000} rows={2} className={inputClass}/></label>
                    <div className="grid grid-cols-2 gap-2"><label className="text-xs font-medium">Jumlah<input name="quantity" type="number" min="0.01" step="0.01" className={inputClass}/></label><label className="text-xs font-medium">Satuan<input name="unit" maxLength={40} className={inputClass} placeholder="post, booth"/></label></div>
                    <label className="block text-xs font-medium">Target tanggal<input name="due_date" type="date" className={inputClass}/></label>
                    <button className="rounded-lg border border-[#D8E3ED] px-3 py-2 text-xs font-semibold">Tambah benefit</button>
                  </form>
                </section>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
