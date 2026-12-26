import { z } from "zod";

export const uuidSchema = z.string().uuid("ID tidak valid.");
export const nullableUuidSchema = uuidSchema.nullable();

export function isValidCalendarDate(value) {
  if (typeof value !== "string") return false;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const parsed = new Date(0);
  parsed.setUTCHours(0, 0, 0, 0);
  parsed.setUTCFullYear(year, month - 1, day);
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export const calendarDateSchema = z.string().refine(
  isValidCalendarDate,
  "Tanggal tidak valid."
);
export const optionalCalendarDateSchema = z
  .union([calendarDateSchema, z.literal("")])
  .transform((value) => value || null);

// Mengambil nilai form sebagai string (null/File menjadi string kosong).
export function readForm(formData, fields) {
  const values = {};
  for (const field of fields) {
    const value = formData.get(field);
    values[field] = typeof value === "string" ? value : "";
  }
  return values;
}

// Mengubah error Zod menjadi { namaField: "pesan pertama" }.
export function fieldErrors(error) {
  const errors = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !(field in errors)) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

// Teks opsional: dipangkas, string kosong menjadi null (cocok dengan kolom nullable).
export function optionalText(max, label) {
  return z
    .string()
    .trim()
    .max(max, `${label} maksimal ${max} karakter.`)
    .transform((value) => (value === "" ? null : value));
}
