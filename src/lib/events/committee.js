export const EVENT_COMMITTEE_PAGE_SIZE = 5;

export function filterEventCommittee(committee = [], { search = "", divisionFilter = "all" } = {}) {
  const normalizedSearch = search.trim().toLowerCase();

  return committee.filter((item) => {
    const matchesDivision =
      divisionFilter === "all"
        ? true
        : divisionFilter === "unassigned"
          ? !item.division_id
          : item.division_id === divisionFilter;

    const searchableText = [
      item.member?.full_name,
      item.member?.contact,
      item.division,
      item.position_title,
      item.responsibility,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return matchesDivision && searchableText.includes(normalizedSearch);
  });
}

export function paginateEventCommittee(items = [], requestedPage = 1) {
  const totalPages = Math.max(
    1,
    Math.ceil(items.length / EVENT_COMMITTEE_PAGE_SIZE)
  );
  const requested = Number(requestedPage);
  const safeRequested = Number.isFinite(requested) ? requested : 1;
  const currentPage = Math.min(Math.max(1, safeRequested), totalPages);
  const startIndex = (currentPage - 1) * EVENT_COMMITTEE_PAGE_SIZE;
  const endIndex = Math.min(
    startIndex + EVENT_COMMITTEE_PAGE_SIZE,
    items.length
  );

  return {
    items: items.slice(startIndex, endIndex),
    currentPage,
    totalPages,
    startIndex,
    endIndex,
  };
}

export function getCommitteeInitials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}
