import { z } from "zod";
import { optionalText } from "@/lib/validators/helpers";

export const SPONSOR_STATUSES = [
  "prospect",
  "contacted",
  "negotiating",
  "confirmed",
  "fulfilled",
  "cancelled",
];

export const SPONSOR_STATUS_LABELS = {
  prospect: "Prospek",
  contacted: "Dihubungi",
  negotiating: "Negosiasi",
  confirmed: "Terkonfirmasi",
  fulfilled: "Selesai",
  cancelled: "Dibatalkan",
};

export const CONTRIBUTION_TYPES = [
  "cash",
  "product",
  "service",
  "facility",
  "other",
];

export const CONTRIBUTION_TYPE_LABELS = {
  cash: "Dana tunai",
  product: "Produk/barang",
  service: "Jasa",
  facility: "Fasilitas",
  other: "Lainnya",
};

export const CONTRIBUTION_STATUSES = [
  "planned",
  "committed",
  "partially_received",
  "received",
  "cancelled",
];

export const CONTRIBUTION_STATUS_LABELS = {
  planned: "Direncanakan",
  committed: "Disepakati",
  partially_received: "Diterima sebagian",
  received: "Diterima",
  cancelled: "Dibatalkan",
};

export const BENEFIT_STATUSES = [
  "pending",
  "in_progress",
  "completed",
  "not_applicable",
];

export const BENEFIT_STATUS_LABELS = {
  pending: "Belum mulai",
  in_progress: "Sedang diproses",
  completed: "Selesai",
  not_applicable: "Tidak berlaku",
};

export const MAX_SPONSOR_QUANTITY = 9999999999.99;

export function isValidCalendarDate(value) {
  if (typeof value !== "string") return false;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function parseSponsorAmount(raw) {
  const cleaned = String(raw ?? "").replace(/[,$\s]/g, "");
  if (!cleaned || !/^\d+$/.test(cleaned)) return null;
  const amount = Number(cleaned);
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : null;
}

export function parseOptionalSponsorQuantity(raw) {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return null;
  const quantity = Number(trimmed);
  if (!Number.isFinite(quantity) || quantity <= 0 || quantity > MAX_SPONSOR_QUANTITY) {
    return NaN;
  }
  return quantity;
}

const nonNegativeAmount = z
  .string()
  .transform(parseSponsorAmount)
  .refine((value) => value !== null, "Nilai rupiah harus berupa bilangan bulat >= 0.");

const positiveAmount = z
  .string()
  .transform(parseSponsorAmount)
  .refine((value) => value !== null && value > 0, "Jumlah penerimaan harus lebih dari Rp0.");

const optionalQuantity = z
  .string()
  .transform(parseOptionalSponsorQuantity)
  .refine((value) => value === null || Number.isFinite(value), "Jumlah harus lebih dari 0 dan valid.");

const optionalEmail = z
  .union([
    z.string().trim().email("Email sponsor tidak valid.").max(254, "Email maksimal 254 karakter."),
    z.literal(""),
  ])
  .transform((value) => value || null);

const optionalCalendarDate = z
  .string()
  .trim()
  .refine((value) => value === "" || isValidCalendarDate(value), "Tanggal tidak valid (gunakan YYYY-MM-DD).")
  .transform((value) => value || null);

const requiredCalendarDate = z
  .string()
  .trim()
  .refine(isValidCalendarDate, "Tanggal penerimaan tidak valid (gunakan YYYY-MM-DD).");

export const eventSponsorSchema = z.object({
  sponsor_name: z
    .string()
    .trim()
    .min(1, "Nama sponsor wajib diisi.")
    .max(160, "Nama sponsor maksimal 160 karakter."),
  contact_name: optionalText(120, "PIC sponsor"),
  email: optionalEmail,
  phone: optionalText(40, "Nomor telepon"),
  package_name: optionalText(120, "Paket sponsorship"),
  agreed_value: nonNegativeAmount,
  notes: optionalText(2000, "Catatan"),
});

export const sponsorContributionSchema = z.object({
  event_sponsor_id: z.string().uuid("Sponsor tidak valid."),
  contribution_type: z.enum(CONTRIBUTION_TYPES),
  title: z
    .string()
    .trim()
    .min(1, "Nama kontribusi wajib diisi.")
    .max(160, "Nama kontribusi maksimal 160 karakter."),
  quantity: optionalQuantity,
  unit: optionalText(40, "Satuan"),
  estimated_value: nonNegativeAmount,
  status: z
    .string()
    .trim()
    .transform((value) => value || "committed")
    .pipe(z.enum(CONTRIBUTION_STATUSES)),
  notes: optionalText(1000, "Catatan"),
});

export const sponsorBenefitSchema = z.object({
  event_sponsor_id: z.string().uuid("Sponsor tidak valid."),
  title: z
    .string()
    .trim()
    .min(1, "Benefit wajib diisi.")
    .max(160, "Benefit maksimal 160 karakter."),
  description: optionalText(1000, "Detail benefit"),
  quantity: optionalQuantity,
  unit: optionalText(40, "Satuan"),
  due_date: optionalCalendarDate,
  notes: optionalText(1000, "Catatan"),
});

export const sponsorReceiptSchema = z.object({
  contribution_id: z.string().uuid("Kontribusi tidak valid."),
  amount: positiveAmount,
  received_at: requiredCalendarDate,
  notes: optionalText(500, "Catatan"),
});

export const eventSponsorStatusSchema = z.object({
  event_sponsor_id: z.string().uuid(),
  status: z.enum(SPONSOR_STATUSES),
});

export const sponsorBenefitStatusSchema = z.object({
  benefit_id: z.string().uuid(),
  status: z.enum(BENEFIT_STATUSES),
});

export function checkSponsorReceiptEligibility({
  contribution,
  existingReceipts = [],
  amount,
}) {
  if (!contribution || contribution.contribution_type !== "cash") {
    return { ok: false, errorCode: "invalid" };
  }
  if (contribution.status === "cancelled") {
    return { ok: false, errorCode: "contribution_cancelled" };
  }
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return { ok: false, errorCode: "invalid" };
  }
  const agreedValue = Number(contribution.estimated_value);
  if (!Number.isSafeInteger(agreedValue) || agreedValue < 0) {
    return { ok: false, errorCode: "invalid" };
  }
  const received = existingReceipts.reduce(
    (sum, receipt) => sum + Number(receipt.amount || 0),
    0
  );
  const remaining = agreedValue - received;
  if (amount > remaining) {
    return { ok: false, errorCode: "over_receipt" };
  }
  return { ok: true, received, remaining };
}
