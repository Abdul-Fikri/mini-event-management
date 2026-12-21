import { TextField } from "@/components/ui/TextField";

export default function ProcurementLoanFields({
  itemId,
  hidden,
  value,
  errors,
}) {
  return (
    <div hidden={hidden}>
      <TextField
        id={`proc-return-date-${itemId ?? "new"}`}
        name="expected_return_date"
        label="Tanggal rencana pengembalian"
        type="date"
        defaultValue={value("expected_return_date")}
        hint="Opsional. Bisa diisi agar jadwal pengembalian barang mudah dipantau."
        error={errors?.expected_return_date}
      />
    </div>
  );
}
