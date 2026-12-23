import test from "node:test";
import assert from "node:assert/strict";
import {
  EVENT_COMMITTEE_PAGE_SIZE,
  filterEventCommittee,
  getCommitteeInitials,
  paginateEventCommittee,
} from "../src/lib/events/committee.js";

const committee = [
  {
    id: "a",
    division_id: "div-1",
    division: "Acara",
    position_title: "Koordinator",
    responsibility: "Mengatur jalannya acara",
    member: { full_name: "Ayu Lestari", contact: "081111" },
  },
  {
    id: "b",
    division_id: null,
    division: null,
    position_title: "Panitia lapangan",
    responsibility: "Menyiapkan lokasi",
    member: { full_name: "Budi Santoso", contact: "081222" },
  },
  {
    id: "c",
    division_id: "div-2",
    division: "Logistik",
    position_title: "Koordinator",
    responsibility: "Inventaris kebutuhan",
    member: { full_name: "Citra Dewi", contact: "081333" },
  },
];

test("filterEventCommittee combines search and division filters", () => {
  assert.deepEqual(
    filterEventCommittee(committee, {
      search: "ayu",
      divisionFilter: "div-1",
    }).map((item) => item.id),
    ["a"]
  );
  assert.deepEqual(
    filterEventCommittee(committee, { search: "koordinator" }).map(
      (item) => item.id
    ),
    ["a", "c"]
  );
  assert.deepEqual(
    filterEventCommittee(committee, { divisionFilter: "unassigned" }).map(
      (item) => item.id
    ),
    ["b"]
  );
  assert.deepEqual(
    filterEventCommittee(committee, { divisionFilter: "unknown" }),
    []
  );
});

test("paginateEventCommittee preserves five-item pages and clamps bounds", () => {
  assert.equal(EVENT_COMMITTEE_PAGE_SIZE, 5);
  const items = Array.from({ length: 6 }, (_, index) => ({ id: index + 1 }));

  const first = paginateEventCommittee(items, 1);
  assert.equal(first.currentPage, 1);
  assert.equal(first.totalPages, 2);
  assert.equal(first.startIndex, 0);
  assert.equal(first.endIndex, 5);
  assert.equal(first.items.length, 5);

  const second = paginateEventCommittee(items, 2);
  assert.equal(second.currentPage, 2);
  assert.equal(second.startIndex, 5);
  assert.equal(second.endIndex, 6);

  assert.equal(paginateEventCommittee(items, 99).currentPage, 2);
  assert.equal(paginateEventCommittee(items, 0).currentPage, 1);
});

test("getCommitteeInitials uses at most two initials", () => {
  assert.equal(getCommitteeInitials("Ayu Lestari"), "AL");
  assert.equal(getCommitteeInitials("Budi"), "B");
  assert.equal(getCommitteeInitials("   "), "?");
});
