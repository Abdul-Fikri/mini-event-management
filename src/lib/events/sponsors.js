import { SPONSOR_STATUSES } from "@/lib/validators/sponsor";

export const SPONSOR_PAGE_SIZE = 5;

export const SPONSOR_ERROR_MESSAGES = {
  invalid:
    "Periksa kembali input. Nilai harus berupa angka rupiah yang valid dan field wajib harus diisi.",
  contribution_cancelled:
    "Penerimaan dana tidak dapat dicatat karena kontribusi sponsor sudah dibatalkan.",
  save_failed: "Data Sponsor gagal disimpan. Muat ulang halaman dan coba lagi.",
  over_receipt:
    "Jumlah penerimaan melebihi nilai kontribusi tunai yang disepakati.",
};

const SPONSOR_STATUS_SET = new Set(SPONSOR_STATUSES);

export function filterSponsors(
  sponsors = [],
  { search = "", statusFilter = "all" } = {}
) {
  const term = String(search ?? "").trim().toLocaleLowerCase("id-ID");
  const normalizedStatus =
    statusFilter && statusFilter !== "all" && SPONSOR_STATUS_SET.has(statusFilter)
      ? statusFilter
      : statusFilter && statusFilter !== "all"
        ? "__invalid__"
        : "all";

  if (normalizedStatus === "__invalid__") return [];

  return sponsors.filter((sponsor) => {
    const matchesStatus =
      normalizedStatus === "all" || sponsor.status === normalizedStatus;
    if (!matchesStatus) return false;
    if (!term) return true;
    const searchable = [
      sponsor.sponsor_name,
      sponsor.contact_name,
      sponsor.package_name,
      sponsor.email,
      sponsor.phone,
      sponsor.notes,
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase("id-ID");
    return searchable.includes(term);
  });
}

export function paginateItems(items = [], requestedPage = 1, pageSize = SPONSOR_PAGE_SIZE) {
  const safePageSize = Math.max(1, Number(pageSize) || SPONSOR_PAGE_SIZE);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const rawPage = Number.isFinite(Number(requestedPage)) ? Math.trunc(Number(requestedPage)) : 1;
  const currentPage = Math.min(Math.max(1, rawPage), totalPages);
  const startIndex = total === 0 ? 0 : (currentPage - 1) * safePageSize;
  const pageItems = items.slice(startIndex, startIndex + safePageSize);
  const endIndex = total === 0 ? 0 : startIndex + pageItems.length;

  return {
    items: pageItems,
    currentPage,
    totalPages,
    startIndex,
    endIndex,
    total,
  };
}

export function summarizeEventSponsors({
  sponsors = [],
  contributions = [],
  benefits = [],
  receipts = [],
}) {
  const totalAgreed = sponsors
    .filter((sponsor) => sponsor.status !== "cancelled")
    .reduce((sum, sponsor) => sum + Number(sponsor.agreed_value || 0), 0);
  const cashReceived = receipts.reduce(
    (sum, receipt) => sum + Number(receipt.amount || 0),
    0
  );
  const inKindValue = contributions
    .filter(
      (item) => item.contribution_type !== "cash" && item.status !== "cancelled"
    )
    .reduce((sum, item) => sum + Number(item.estimated_value || 0), 0);
  const pendingBenefits = benefits.filter(
    (benefit) => !["completed", "not_applicable"].includes(benefit.status)
  ).length;

  return {
    sponsorCount: sponsors.length,
    totalAgreed,
    cashReceived,
    inKindValue,
    pendingBenefits,
  };
}
