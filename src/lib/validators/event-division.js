import { z } from "zod";
import {
  nullableUuidSchema,
  uuidSchema,
} from "@/lib/validators/helpers";

export const eventDivisionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama divisi wajib diisi.")
    .max(80, "Nama divisi maksimal 80 karakter."),
  description: z
    .string()
    .trim()
    .max(250, "Deskripsi maksimal 250 karakter.")
    .transform((value) => value || null),
});

export const eventDivisionFields = ["name", "description"];
export const eventDivisionEventIdSchema = uuidSchema;
export const eventDivisionIdSchema = nullableUuidSchema;
