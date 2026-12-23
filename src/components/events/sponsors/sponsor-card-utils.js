export const sponsorInputClass =
  "block w-full rounded-xl border border-[#D8E3ED] bg-white px-3 py-2.5 text-sm text-[#1E293B] focus:border-[#8FB0CE] focus:outline-none focus:ring-2 focus:ring-[#8FB0CE]/20";

export const formatSponsorCurrency = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
