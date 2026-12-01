import { z } from "zod";

const optionalText = (max, label) =>
  z.string().trim().max(max, label + " maksimal " + max + " karakter.").transform((value) => value || null);

export const vendorSchema = z.object({
  name: z.string().trim().min(1, "Nama Vendor wajib diisi.").max(120, "Nama Vendor maksimal 120 karakter."),
  category: optionalText(80, "Kategori"),
  contact_name: optionalText(120, "Nama kontak"),
  phone: optionalText(60, "Nomor telepon"),
  email: z.union([z.string().trim().email("Email Vendor tidak valid.").max(254), z.literal("")]).transform((value) => value || null),
  website: optionalText(500, "Website"),
  address: optionalText(500, "Alamat"),
  service_area: optionalText(200, "Area layanan"),
  description: optionalText(1000, "Deskripsi"),
  indicative_price_note: optionalText(250, "Catatan harga"),
});

export const vendorFields = [
  "name",
  "category",
  "contact_name",
  "phone",
  "email",
  "website",
  "address",
  "service_area",
  "description",
  "indicative_price_note",
];
