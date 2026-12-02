"use client";

import { useState } from "react";

export default function MemberExportDownloadButton({ eventId }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function downloadMembers() {
    if (loading) return;
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/events/${encodeURIComponent(eventId)}/export/members`, {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Data anggota gagal diunduh.");
      }

      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="([^"]+)"/i);
      const filename = match?.[1] || "data-anggota.xlsx";
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = filename;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (downloadError) {
      setError(downloadError?.message || "Data anggota gagal diunduh. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-w-0">
      <button
        type="button"
        onClick={downloadMembers}
        disabled={loading}
        aria-busy={loading}
        className="management-card flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold text-[#407BB0] hover:bg-[#F8FAFC] disabled:cursor-wait disabled:opacity-70"
      >
        <span>{loading ? "Menyiapkan Excel..." : "Data anggota"}</span>
        <span aria-hidden="true">{loading ? "⏳" : "↓ XLSX"}</span>
      </button>
      {error ? <p role="alert" className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
