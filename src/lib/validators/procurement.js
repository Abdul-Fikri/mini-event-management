import { z } from "zod";
import { rupiahInteger } from "@/lib/validators/money";
import {
 isValidCalendarDate,
 nullableUuidSchema,
 uuidSchema,
} from "@/lib/validators/helpers";

const optionalText=(max,label)=>z.string().trim().max(max,label+" maksimal "+max+" karakter.").transform(v=>v||null);
const optionalMoney=z.union([rupiahInteger,z.literal("")]).transform(v=>v===""?null:v).pipe(z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).nullable());
const uuidOrEmpty=z.union([uuidSchema,z.literal("")]).transform(v=>v||null);
const optionalDate=(label)=>z.union([
 z.string().refine(isValidCalendarDate,label+" tidak valid."),
 z.literal(""),
]).transform(v=>v||null);

export const PROCUREMENT_TYPES=["purchase","borrow","inventory","sponsor"];
export const procurementSchema=z.object({
 name:z.string().trim().min(1,"Nama barang wajib diisi.").max(160,"Nama barang maksimal 160 karakter."),
 specification:optionalText(500,"Spesifikasi"),
 quantity:z.string().regex(/^\d+(?:\.\d{1,2})?$/,"Jumlah harus lebih dari 0 (maksimal 2 angka desimal).").transform(Number).pipe(z.number().positive().max(9999999999.99)),
 unit:optionalText(30,"Satuan"),
 procurement_type:z.enum(PROCUREMENT_TYPES),
 fulfillment_source:z.enum(["vendor","sponsor","other"]),
 sponsor_contribution_id:uuidOrEmpty,
 est_unit_price:optionalMoney,
 actual_unit_price:optionalMoney,
 category_id:uuidOrEmpty,
 vendor_id:uuidOrEmpty,
 purchased_date:optionalDate("Tanggal pembelian"),
 expected_return_date:optionalDate("Tanggal rencana pengembalian"),
 pic_member_id:z.union([z.string().uuid("PIC tidak valid."),z.literal("")]).transform(v=>v||null),
 status:z.enum(["not_started","requested","ordered","purchased","ready","not_needed"]),
 supplier:optionalText(120,"Supplier / pemilik"),
 notes:optionalText(1000,"Catatan")
});

export const procurementFields=["name","specification","quantity","unit","procurement_type","fulfillment_source","sponsor_contribution_id","est_unit_price","actual_unit_price","category_id","vendor_id","purchased_date","expected_return_date","pic_member_id","status","supplier","notes"];
export const procurementEventIdSchema=uuidSchema;
export const procurementItemIdSchema=nullableUuidSchema;