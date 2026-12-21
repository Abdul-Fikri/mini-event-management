"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEventAccess } from "@/lib/auth";
import { taskFields,taskSchema } from "@/lib/validators/task";
import { fieldErrors,readForm } from "@/lib/validators/helpers";
import { getEventReturnPath } from "@/lib/events/return-path";
const empty={message:"",errors:{},values:{}};
function revalidateTaskPaths(eventId,returnPath){
 revalidatePath("/events/"+eventId);
 revalidatePath("/panitia/events/"+eventId);
 revalidatePath("/panitia/events/"+eventId+"/tugas");
 revalidatePath(returnPath);
}
export async function saveTask(eventId,taskId,_prev,formData){
 const access=await requireEventAccess(eventId);
 if(!access)return {...empty,message:"Event tidak ditemukan atau Anda tidak memiliki akses."};
 const {groupId,role,supabase}=access;
 const returnPath=getEventReturnPath(eventId,formData,(role==="panitia"?"/panitia/events/":"/events/")+eventId);
 const values=readForm(formData,taskFields);
 const parsed=taskSchema.safeParse(values);
 if(!parsed.success)return {...empty,message:"Periksa kembali data tugas.",errors:fieldErrors(parsed.error),values};
 const {data:event}=await supabase.from("events").select("id").eq("id",eventId).eq("group_id",groupId).maybeSingle();
 if(!event)return {...empty,message:"Event tidak ditemukan.",values};
 if(parsed.data.assigned_to){
  const {data:assignment}=await supabase.from("event_members").select("member_id").eq("event_id",eventId).eq("group_id",groupId).eq("member_id",parsed.data.assigned_to).maybeSingle();
  if(!assignment)return {...empty,message:"Penanggung jawab harus terdaftar sebagai panitia event ini terlebih dahulu.",values};
 }
 const payload={...parsed.data,group_id:groupId,event_id:eventId};
 const query=taskId
  ?supabase.from("tasks").update(payload).eq("id",taskId).eq("event_id",eventId).eq("group_id",groupId).select("id").maybeSingle()
  :supabase.from("tasks").insert(payload).select("id").single();
 const {data,error}=await query;
 if(error||!data){console.error("[saveTask]",error?.code,error?.message);return {...empty,message:"Tugas gagal disimpan. Periksa kembali datanya.",values};}
 revalidateTaskPaths(eventId,returnPath);redirect(returnPath);
}
const TASK_STATUSES = new Set(["todo", "in_progress", "done", "blocked"]);

export async function updateTaskStatus(eventId, taskId, status) {
  const access = await requireEventAccess(eventId);
  if (!access) {
    return { success: false, message: "Anda tidak memiliki akses ke event ini." };
  }
  const { groupId, supabase } = access;
  if (!TASK_STATUSES.has(status)) {
    return { success: false, message: "Status tugas tidak valid." };
  }

  const { data, error } = await supabase
    .from("tasks")
    .update({ status })
    .eq("id", taskId)
    .eq("event_id", eventId)
    .eq("group_id", groupId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("[updateTaskStatus]", error?.code, error?.message);
    return { success: false, message: "Status tugas gagal diperbarui." };
  }

  // The Kanban board updates optimistically on the client; only invalidate
  // other server-rendered task views to avoid refreshing the active board.
  revalidatePath(`/events/${eventId}`);
  revalidatePath(`/events/${eventId}/tugas/all`);
  revalidatePath(`/panitia/events/${eventId}`);
  revalidatePath(`/panitia/events/${eventId}/tugas/all`);
  return { success: true, message: "Status tugas diperbarui." };
}

export async function deleteTask(formData){
 const eventId=String(formData.get("event_id")||"");
 const taskId=String(formData.get("task_id")||"");
 if(!eventId||!taskId)return;
 const access=await requireEventAccess(eventId);
 if(!access)throw new Error("Akses ditolak.");
 const {groupId,role,supabase}=access;
 const returnPath=getEventReturnPath(eventId,formData,(role==="panitia"?"/panitia/events/":"/events/")+eventId);
 const {error}=await supabase.from("tasks").delete().eq("id",taskId).eq("event_id",eventId).eq("group_id",groupId);
 if(error)throw new Error("Tugas gagal dihapus.");
 revalidateTaskPaths(eventId,returnPath);redirect(returnPath);
}
