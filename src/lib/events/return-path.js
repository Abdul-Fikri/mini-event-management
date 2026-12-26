const EVENT_SECTIONS = new Set([
  "",
  "/panitia",
  "/panitia/divisions",
  "/panitia/committee",
  "/rundown",
  "/rundown/all",
  "/tugas",
  "/tugas/all",
  "/pengadaan",
  "/pengadaan/all",
  "/keuangan",
  "/keuangan/categories",
  "/keuangan/transactions",
  "/keuangan/commitments",
  "/vendors",
  "/sponsors",
  "/ekspor",
]);

// Redirect hanya boleh kembali ke halaman dalam event yang sama (Owner atau Panitia).
// Nilai return_to berasal dari hidden input, jadi tetap divalidasi di server.
export function getEventReturnPath(eventId, formData, defaultBase = `/events/${eventId}`) {
  const requestedPath = String(formData.get("return_to") || "");
  const bases = [`/events/${eventId}`, `/panitia/events/${eventId}`];

  for (const basePath of bases) {
    if (requestedPath === basePath || requestedPath.startsWith(`${basePath}/`)) {
      const suffix = requestedPath.slice(basePath.length);
      return EVENT_SECTIONS.has(suffix) ? requestedPath : basePath;
    }
  }

  return defaultBase;
}
