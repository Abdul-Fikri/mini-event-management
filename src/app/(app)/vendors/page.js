import { requireGroup } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import VendorManager from "@/components/vendors/VendorManager";
import { Alert } from "@/components/ui/Alert";

export const metadata = { title: "Master Vendor" };

export default async function VendorsPage({ searchParams }) {
  await requireGroup();
  const query = await searchParams;
  const supabase = await createClient();
  const { data: vendors, error } = await supabase
    .from("vendors")
    .select("id,name,category,contact_name,phone,email,website,address,service_area,description,indicative_price_note,status,created_at")
    .order("name");

  const migrationMissing = ["42P01", "PGRST205"].includes(error?.code);
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Master Vendor</h1>
        <p className="mt-1 text-sm text-zinc-600">Direktori informasi vendor grup yang bisa digunakan ulang di berbagai event. Harga final dan transaksi tidak dicatat di sini.</p>
      </header>
      {migrationMissing ? (
        <Alert>Master Vendor belum tersedia pada database ini. Migration Vendor harus ditinjau dan diterapkan terlebih dahulu oleh Owner sebelum fitur digunakan.</Alert>
      ) : error ? (
        <Alert>Data Vendor gagal dimuat. Periksa migration dan policy akses database.</Alert>
      ) : query?.vendor_error ? (
        <Alert>Perubahan status Vendor gagal disimpan. Muat ulang halaman dan coba lagi.</Alert>
      ) : null}
      <VendorManager vendors={vendors ?? []} />
    </div>
  );
}
