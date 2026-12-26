import test from "node:test";
import assert from "node:assert/strict";
import {
  SPONSOR_ERROR_MESSAGES,
  SPONSOR_PAGE_SIZE,
  filterSponsors,
  paginateItems,
  summarizeEventSponsors,
} from "../src/lib/events/sponsors.js";

const sampleSponsors = [
  { id: "s1", sponsor_name: "Bank Nusantara", contact_name: "Rina Sari", package_name: "Platinum", status: "confirmed", agreed_value: 10000000 },
  { id: "s2", sponsor_name: "Kopi Senja", contact_name: "Budi Hartono", package_name: "Gold", status: "negotiating", agreed_value: 5000000 },
  { id: "s3", sponsor_name: "Tech ID", contact_name: "Andi", package_name: "Silver", status: "prospect", agreed_value: 2000000 },
  { id: "s4", sponsor_name: "Air Segar", contact_name: "Dewi", package_name: "In-Kind", status: "cancelled", agreed_value: 3000000 },
  { id: "s5", sponsor_name: "Studio Kreatif", contact_name: "Citra", package_name: "Gold", status: "confirmed", agreed_value: 4000000 },
  { id: "s6", sponsor_name: "Media Kampus", contact_name: "Fajar", package_name: "Partner", status: "fulfilled", agreed_value: 1000000 },
];

test("filterSponsors matches name, contact, and package case-insensitively", () => {
  assert.equal(filterSponsors(sampleSponsors).length, 6);
  assert.deepEqual(
    filterSponsors(sampleSponsors, { search: "nusantara" }).map((s) => s.id),
    ["s1"]
  );
  assert.deepEqual(
    filterSponsors(sampleSponsors, { search: "HARTONO" }).map((s) => s.id),
    ["s2"]
  );
  assert.deepEqual(
    filterSponsors(sampleSponsors, { search: "gold" }).map((s) => s.id),
    ["s2", "s5"]
  );
});

test("filterSponsors enforces status allowlist and combines with search", () => {
  assert.deepEqual(
    filterSponsors(sampleSponsors, { statusFilter: "confirmed" }).map((s) => s.id),
    ["s1", "s5"]
  );
  assert.deepEqual(
    filterSponsors(sampleSponsors, { search: "studio", statusFilter: "confirmed" }).map((s) => s.id),
    ["s5"]
  );
  assert.deepEqual(
    filterSponsors(sampleSponsors, { statusFilter: "unknown_status" }),
    []
  );
  assert.deepEqual(
    filterSponsors(sampleSponsors, { search: "tidak ada sponsor" }),
    []
  );
});

test("paginateItems clamps boundaries and handles empty lists with page size 5", () => {
  assert.equal(SPONSOR_PAGE_SIZE, 5);

  const page1 = paginateItems(sampleSponsors, 1);
  assert.equal(page1.currentPage, 1);
  assert.equal(page1.totalPages, 2);
  assert.equal(page1.startIndex, 0);
  assert.equal(page1.endIndex, 5);
  assert.equal(page1.items.length, 5);

  const page2 = paginateItems(sampleSponsors, 2);
  assert.equal(page2.currentPage, 2);
  assert.equal(page2.startIndex, 5);
  assert.equal(page2.endIndex, 6);
  assert.deepEqual(page2.items.map((s) => s.id), ["s6"]);

  assert.equal(paginateItems(sampleSponsors, 99).currentPage, 2);
  assert.equal(paginateItems(sampleSponsors, 0).currentPage, 1);

  const empty = paginateItems([], 3);
  assert.deepEqual(empty, {
    items: [],
    currentPage: 1,
    totalPages: 1,
    startIndex: 0,
    endIndex: 0,
    total: 0,
  });
});

test("summarizeEventSponsors excludes cancelled agreements/in-kind and exposes safe error copy", () => {
  const summary = summarizeEventSponsors({
    sponsors: sampleSponsors,
    contributions: [
      { contribution_type: "cash", status: "committed", estimated_value: 5000000 },
      { contribution_type: "product", status: "committed", estimated_value: 1500000 },
      { contribution_type: "service", status: "cancelled", estimated_value: 800000 },
    ],
    benefits: [
      { status: "pending" },
      { status: "in_progress" },
      { status: "completed" },
      { status: "not_applicable" },
    ],
    receipts: [{ amount: 2000000 }, { amount: 500000 }],
  });

  assert.deepEqual(summary, {
    sponsorCount: 6,
    totalAgreed: 22000000,
    cashReceived: 2500000,
    inKindValue: 1500000,
    pendingBenefits: 2,
  });

  assert.ok(SPONSOR_ERROR_MESSAGES.contribution_cancelled);
  assert.ok(SPONSOR_ERROR_MESSAGES.over_receipt);
  assert.ok(SPONSOR_ERROR_MESSAGES.invalid);
  assert.ok(SPONSOR_ERROR_MESSAGES.save_failed);
});
