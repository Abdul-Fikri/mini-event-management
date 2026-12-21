import { z } from "zod";
import { optionalText } from "@/lib/validators/helpers";

export const EVENT_VENDOR_BOOKING_STATUSES = [
  "planned",
  "contacted",
  "booked",
  "completed",
  "cancelled",
];

export const EVENT_VENDOR_BOOKING_LABELS = {
  planned: "Direncanakan",
  contacted: "Sudah dihubungi",
  booked: "Sudah disepakati",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export const EVENT_VENDOR_STATUSES = ["active", "archived"];

export const EVENT_VENDOR_STATUS_LABELS = {
  active: "Terhubung",
  archived: "Diarsipkan di event",
};

export const EVENT_VENDOR_ERROR_MESSAGES = {
  already_added: "Vendor ini sudah ditambahkan ke event.",
  vendor_unavailable:
    "Vendor tidak tersedia atau sudah diarsipkan di Master Vendor. Aktifkan kembali Master Vendor terlebih dahulu.",
  invalid:
    "Periksa kembali data Vendor Event. Layanan maksimal 300 karakter dan catatan maksimal 1.000 karakter.",
  save_failed: "Vendor Event gagal disimpan. Muat ulang halaman dan coba lagi.",
};

export const eventVendorIdSchema = z.string().uuid("ID tidak valid.");

export const addEventVendorSchema = z.object({
  event_id: z.string().uuid("Event tidak valid."),
  vendor_id: z.string().uuid("Vendor tidak valid."),
  service_snapshot: optionalText(300, "Layanan untuk event"),
  notes: optionalText(1000, "Catatan event"),
});

export const updateEventVendorBookingStatusSchema = z.object({
  event_id: z.string().uuid("Event tidak valid."),
  event_vendor_id: z.string().uuid("Vendor Event tidak valid."),
  booking_status: z.enum(EVENT_VENDOR_BOOKING_STATUSES),
});

export const setEventVendorStatusSchema = z.object({
  event_id: z.string().uuid("Event tidak valid."),
  event_vendor_id: z.string().uuid("Vendor Event tidak valid."),
  status: z.enum(EVENT_VENDOR_STATUSES),
});

export function buildEventVendorStatusPayload(status, association) {
  const payload = { status };
  if (status === "active" && association?.booking_status === "cancelled") {
    payload.booking_status = "planned";
  }
  return payload;
}
