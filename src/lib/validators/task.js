import { z } from "zod";
import {
 nullableUuidSchema,
 optionalCalendarDateSchema,
 uuidSchema,
} from "@/lib/validators/helpers";

const optionalText=(max,label)=>z.string().trim().max(max,label+" maksimal "+max+" karakter.").transform(v=>v||null);
// Deadline intentionally has no minimum/maximum date rule; empty, past, today, and future dates are valid.
export const taskSchema=z.object({
 title:z.string().trim().min(1,"Nama tugas wajib diisi.").max(160,"Nama tugas maksimal 160 karakter."),
 description:optionalText(2000,"Deskripsi"),
 assigned_to:z.union([uuidSchema,z.literal("")]).transform(v=>v||null),
 due_date:optionalCalendarDateSchema,
 priority:z.enum(["low","medium","high"]),
 status:z.enum(["todo","in_progress","done","blocked"]),
 notes:optionalText(1000,"Catatan")
});
export const taskFields=["title","description","assigned_to","due_date","priority","status","notes"];
export const taskStatuses=["todo","in_progress","done","blocked"];
export const taskStatusUpdateSchema=z.object({
 event_id:uuidSchema,
 task_id:uuidSchema,
 status:z.enum(taskStatuses),
});
export const taskEventIdSchema=uuidSchema;
export const taskItemIdSchema=nullableUuidSchema;
