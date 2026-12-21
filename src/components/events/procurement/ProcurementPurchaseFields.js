import { MoneyField } from "@/components/ui/MoneyField";
import { TextField } from "@/components/ui/TextField";

export default function ProcurementPurchaseFields({
  itemId,
  hidden,
  categories,
  value,
  defaultPurchaseDate,
  errors,
  selectClass,
}) {
  const idSuffix = itemId ?? "new";

  return (
    <div hidden={hidden} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <MoneyField
          id={`proc-est-${idSuffix}`}
          name="est_unit_price"
          label="Estimasi harga satuan (Rp)"
          defaultValue={value("est_unit_price")}
          hint="Dipakai menghitung komitmen saat status Dipesan."
          error={errors?.est_unit_price}
        />
        <MoneyField
          id={`proc-actual-${idSuffix}`}
          name="actual_unit_price"
          label="Harga aktual satuan (Rp)"
          defaultValue={value("actual_unit_price")}
          hint="Wajib lebih dari Rp0 saat sudah dibeli/siap digunakan."
          error={errors?.actual_unit_price}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`proc-category-${idSuffix}`}
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Kategori anggaran
          </label>
          <select
            id={`proc-category-${idSuffix}`}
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
          {errors?.category_id ? (
            <p className="mt-1 text-sm text-red-700">{errors.category_id}</p>
          ) : null}
        </div>
        <TextField
          id={`proc-date-${idSuffix}`}
          name="purchased_date"
          label="Tanggal pembelian"
          type="date"
          defaultValue={defaultPurchaseDate}
          hint="Untuk pembelian baru, tanggal kosong memakai hari ini (WIB). Data lama perlu tanggal sebenarnya sebelum disinkronkan."
          error={errors?.purchased_date}
        />
      </div>
    </div>
  );
}
