import Link from "next/link";
import { TextField } from "@/components/ui/TextField";

export default function ProcurementFulfillmentFields({
  item,
  itemId,
  eventBasePath,
  vendors,
  sponsorContributions,
  fulfillmentSource,
  sponsorContributionId,
  vendorId,
  type,
  supplierLabel,
  value,
  errors,
  selectClass,
  setFulfillmentSource,
  setSponsorContributionId,
  setVendorId,
  setType,
  setStatus,
}) {
  const idSuffix = itemId ?? "new";

  function handleFulfillmentChange(event) {
    const next = event.target.value;
    setFulfillmentSource(next);
    if (next === "sponsor") {
      setType("sponsor");
      setStatus("requested");
      setVendorId("");
    } else if (type === "sponsor") {
      setType("inventory");
      setStatus("not_started");
    }
    if (next !== "sponsor") setSponsorContributionId("");
  }

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-slate-700">
        Sumber pemenuhan
      </label>
      <select
        name="fulfillment_source"
        value={fulfillmentSource}
        onChange={handleFulfillmentChange}
        className={selectClass}
      >
        <option value="vendor">Vendor Event</option>
        <option value="sponsor">Kontribusi Sponsor</option>
        <option value="other">Internal / sumber lainnya</option>
      </select>

      {fulfillmentSource === "sponsor" ? (
        <div>
          <label
            htmlFor={`proc-sponsor-contribution-${idSuffix}`}
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Kontribusi Sponsor
          </label>
          <select
            id={`proc-sponsor-contribution-${idSuffix}`}
            name="sponsor_contribution_id"
            value={sponsorContributionId}
            onChange={(event) => setSponsorContributionId(event.target.value)}
            required
            className={selectClass}
          >
            <option value="">Pilih kontribusi barang / jasa…</option>
            {sponsorContributions.map((contribution) => (
              <option key={contribution.id} value={contribution.id}>
                {contribution.sponsor?.sponsor_name || "Sponsor"} · {contribution.title}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-500">
            Kontribusi non-tunai dicatat tanpa membuat pengeluaran Finance.
          </p>
          {errors?.sponsor_contribution_id ? (
            <p className="mt-1 text-sm text-red-700">
              {errors.sponsor_contribution_id}
            </p>
          ) : null}
          {sponsorContributions.length === 0 ? (
            <Link
              href={`${eventBasePath}/sponsors`}
              className="mt-1 inline-flex text-xs font-semibold text-[#407BB0] hover:underline"
            >
              Tambahkan kontribusi di Sponsor Event →
            </Link>
          ) : null}
        </div>
      ) : fulfillmentSource === "vendor" ? (
        <div>
          <label
            htmlFor={`proc-vendor-${idSuffix}`}
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Vendor Event
          </label>
          <select
            id={`proc-vendor-${idSuffix}`}
            name="vendor_id"
            value={vendorId}
            onChange={(event) => setVendorId(event.target.value)}
            className={selectClass}
          >
            <option value="">Pilih Vendor Event…</option>
            {vendors.map((vendor) => (
              <option
                key={vendor.id}
                value={vendor.id}
                disabled={
                  vendor.status === "archived" && vendor.id !== item?.vendor_id
                }
              >
                {vendor.name}
                {vendor.status === "archived" ? " (diarsipkan)" : ""}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-500">
            Vendor yang tersedia berasal dari menu Vendor Event.
          </p>
          {errors?.vendor_id ? (
            <p className="mt-1 text-sm text-red-700">{errors.vendor_id}</p>
          ) : null}
          {vendors.length === 0 ? (
            <Link
              href={`${eventBasePath}/vendors`}
              className="mt-1 inline-flex text-xs font-semibold text-[#407BB0] hover:underline"
            >
              Kelola Vendor Event →
            </Link>
          ) : null}
        </div>
      ) : (
        <TextField
          id={`proc-supplier-${idSuffix}`}
          name="supplier"
          label={supplierLabel}
          defaultValue={value("supplier")}
          error={errors?.supplier}
        />
      )}
    </div>
  );
}
