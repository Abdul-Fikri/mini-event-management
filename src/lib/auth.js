import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
export const getCurrentOwner = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;
  return { id: claims.sub, email: claims.email ?? "" };
});
export const getOwnerGroup = cache(async () => {
  const owner = await getCurrentOwner();
  if (!owner) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("groups").select("id,name,description,category,created_at,logo_url").eq("owner_id", owner.id).maybeSingle();
  if (error) throw new Error(`Gagal memuat grup: ${error.message}`);
  return data;
});
export async function requireOwner() {
  const owner = await getCurrentOwner();
  if (!owner) redirect("/login");
  return owner;
}
export async function requireGroup() {
  const owner = await requireOwner();
  const group = await getOwnerGroup();
  if (!group) {
    const panitia = await getCurrentPanitia();
    if (panitia) redirect("/panitia");
    redirect("/onboarding");
  }

  // Panitia yang juga memiliki grup harus memilih workspace Owner secara eksplisit.
  // Login default tetap ke workspace Panitia; mengetik /dashboard saja tidak mengganti workspace.
  const panitia = await getCurrentPanitia();
  if (panitia) {
    const cookieStore = await cookies();
    if (cookieStore.get("mem_workspace")?.value !== "owner") redirect("/panitia");
  }

  return { owner, group };
}
export const getCurrentPanitia = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  const { data: member, error } = await supabase.from("members").select("id,group_id,full_name,contact").eq("auth_user_id", userId).maybeSingle();
  if (error) throw new Error("Gagal memeriksa akses Panitia.");
  return member;
});
export async function requirePanitia() {
  const member = await getCurrentPanitia();
  if (!member) redirect("/login");
  return { member, supabase: await createClient() };
}

export async function requireEventAccess(eventId) {
  const user = await requireOwner();
  const supabase = await createClient();
  const [ownerGroup, panitia, cookieStore] = await Promise.all([
    getOwnerGroup(),
    getCurrentPanitia(),
    cookies(),
  ]);
  const workspace = cookieStore.get("mem_workspace")?.value;

  if (ownerGroup && (!panitia || workspace === "owner")) {
    const { data: event, error } = await supabase
      .from("events")
      .select("id,group_id")
      .eq("id", eventId)
      .eq("group_id", ownerGroup.id)
      .maybeSingle();
    if (error || !event) return null;
    return {
      role: "owner",
      user,
      group: ownerGroup,
      groupId: ownerGroup.id,
      member: null,
      assignment: null,
      supabase,
    };
  }

  if (panitia) {
    const { data: assignment, error } = await supabase
      .from("event_members")
      .select("id,event_id,group_id,division_id,division,position_title,responsibility")
      .eq("event_id", eventId)
      .eq("member_id", panitia.id)
      .eq("group_id", panitia.group_id)
      .maybeSingle();
    if (error || !assignment) return null;
    return {
      role: "panitia",
      user,
      group: null,
      groupId: panitia.group_id,
      member: panitia,
      assignment,
      supabase,
    };
  }

  if (ownerGroup) redirect("/panitia");
  redirect("/onboarding");
}
