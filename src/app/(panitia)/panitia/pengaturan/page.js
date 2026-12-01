import Link from "next/link";
import { getOwnerGroup, requirePanitia } from "@/lib/auth";
import GroupForm from "@/components/groups/GroupForm";
import { openOwnerWorkspace } from "@/actions/groups";

export const metadata = { title: "Pengaturan Profil Panitia" };

export default async function PanitiaSettingsPage() {
  await requirePanitia();
  const ownerGroup = await getOwnerGroup();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link href="/panitia" className="text-sm text-indigo-700 hover:underline">← Kembali ke ruang Panitia</Link>
        <h1 className="mt-3 text-2xl font-semibold">Pengaturan profil</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Kelola ruang kerja pribadi Anda tanpa mengubah peran Panitia di organisasi yang sedang diikuti.
        </p>
      </div>

      <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Organisasi atau event milik sendiri</h2>
        {ownerGroup ? (
          <>
            <p className="mt-2 text-sm text-zinc-600">
              Anda sudah memiliki grup Owner: <strong>{ownerGroup.name}</strong>. Keanggotaan Panitia Anda di grup lain tetap terpisah.
            </p>
            <form action={openOwnerWorkspace} className="mt-4">
              <button type="submit" className="inline-flex rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-800">
                Buka dashboard Owner
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="mt-2 mb-5 text-sm text-zinc-600">
              Buat grup baru untuk mulai mengelola event sendiri. Akun Anda akan menjadi Owner di grup baru ini, dan tetap menjadi Panitia di organisasi yang saat ini Anda ikuti.
            </p>
            <GroupForm />
          </>
        )}
      </section>
    </div>
  );
}
