"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireGroup } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { vendorFields, vendorSchema } from "@/lib/validators/vendor";
import { fieldErrors, readForm } from "@/lib/validators/helpers";

const emptyState = { message: "", errors: {}, values: {} };

export async function saveVendor(id, _previousState, formData) {
  const { group } = await requireGroup();
  const values = readForm(formData, vendorFields);
  const parsed = vendorSchema.safeParse(values);
  if (!parsed.success) {
    return { ...emptyState, message: "Periksa kembali data Vendor.", errors: fieldErrors(parsed.error), values };
  }

  const supabase = await createClient();
  if (id) {
    const { data: existing, error: lookupError } = await supabase
      .from("vendors")
      .select("id,status")
      .eq("id", id)
      .eq("group_id", group.id)
      .maybeSingle();
    if (lookupError || !existing) {
      return { ...emptyState, message: "Vendor tidak ditemukan pada grup ini.", values };
    }
    const { error } = await supabase
      .from("vendors")
      .update(parsed.data)
      .eq("id", id)
      .eq("group_id", group.id);
    if (error) {
      console.error("[saveVendor:update]", error.code, error.message);
      return { ...emptyState, message: error.code === "23505" ? "Nama Vendor tersebut sudah terdaftar." : "Vendor gagal diperbarui.", values };
    }
  } else {
    const { error } = await supabase.from("vendors").insert({
      ...parsed.data,
      group_id: group.id,
      status: "active",
    });
    if (error) {
      console.error("[saveVendor:insert]", error.code, error.message);
      return { ...emptyState, message: error.code === "23505" ? "Nama Vendor tersebut sudah terdaftar." : "Vendor gagal ditambahkan.", values };
    }
  }

  revalidatePath("/vendors");
  redirect("/vendors");
}

export async function setVendorStatus(formData) {
  const { group } = await requireGroup();
  const id = String(formData.get("vendor_id") || "");
  const status = String(formData.get("status") || "");
  if (!id || !["active", "archived"].includes(status)) return;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vendors")
    .update({ status })
    .eq("id", id)
    .eq("group_id", group.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("[setVendorStatus]", error?.code, error?.message);
    redirect("/vendors?vendor_error=status_update");
  }
  revalidatePath("/vendors");
  redirect("/vendors");
}
