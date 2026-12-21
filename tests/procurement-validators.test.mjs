import test from "node:test";
import assert from "node:assert/strict";
import {
  PROCUREMENT_TYPES,
  procurementEventIdSchema,
  procurementItemIdSchema,
  procurementSchema,
} from "../src/lib/validators/procurement.js";

const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const ITEM_ID = "22222222-2222-4222-8222-222222222222";
const UUID = "33333333-3333-4333-8333-333333333333";
const PROCUREMENT_STATUSES = [
  "not_started",
  "requested",
  "ordered",
  "purchased",
  "ready",
  "not_needed",
];

const validProcurement = {
  name: "  Kabel HDMI  ",
  specification: "  10 meter  ",
  quantity: "2.50",
  unit: "  buah  ",
  procurement_type: "purchase",
  fulfillment_source: "other",
  sponsor_contribution_id: "",
  est_unit_price: "1.500.000",
  actual_unit_price: "",
  category_id: UUID,
  vendor_id: "",
  purchased_date: "2024-02-29",
  expected_return_date: "",
  pic_member_id: UUID,
  status: "requested",
  supplier: "  Toko  ",
  notes: "   ",
};

test("procurement schema trims optional text, normalizes IDs/dates, and parses numeric inputs", () => {
  const result = procurementSchema.safeParse(validProcurement);
  assert.equal(result.success, true);
  assert.deepEqual(result.data, {
    ...validProcurement,
    name: "Kabel HDMI",
    specification: "10 meter",
    quantity: 2.5,
    unit: "buah",
    est_unit_price: 1500000,
    actual_unit_price: null,
    sponsor_contribution_id: null,
    category_id: UUID,
    vendor_id: null,
    purchased_date: "2024-02-29",
    expected_return_date: null,
    pic_member_id: UUID,
    supplier: "Toko",
    notes: null,
  });
});

test("procurement schema enforces database text, number, UUID, date, and enum limits", () => {
  assert.equal(procurementSchema.safeParse({ ...validProcurement, name: "x".repeat(161) }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, specification: "x".repeat(501) }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, unit: "x".repeat(31) }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, supplier: "x".repeat(121) }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, notes: "x".repeat(1001) }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, quantity: "0" }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, quantity: "1.234" }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, quantity: "10000000000" }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, category_id: "bad-id" }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, vendor_id: "bad-id" }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, sponsor_contribution_id: "bad-id" }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, pic_member_id: "bad-id" }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, purchased_date: "2026-04-31" }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, expected_return_date: "2026-02-29" }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, fulfillment_source: "unknown" }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, status: "cancelled" }).success, false);
  assert.equal(procurementSchema.safeParse({ ...validProcurement, est_unit_price: "9007199254740992" }).success, false);
});

test("procurement schema accepts database enum allowlists and maximum field boundaries", () => {
  for (const procurement_type of PROCUREMENT_TYPES) {
    assert.equal(procurementSchema.safeParse({ ...validProcurement, procurement_type }).success, true);
  }
  for (const status of PROCUREMENT_STATUSES) {
    assert.equal(procurementSchema.safeParse({ ...validProcurement, status }).success, true);
  }

  assert.equal(procurementSchema.safeParse({
    ...validProcurement,
    name: "x".repeat(160),
    specification: "x".repeat(500),
    quantity: "9999999999.99",
    unit: "x".repeat(30),
    supplier: "x".repeat(120),
    notes: "x".repeat(1000),
    purchased_date: "",
    expected_return_date: "",
  }).success, true);
});

test("procurement action ID schemas accept UUIDs and reject malformed IDs", () => {
  assert.equal(procurementEventIdSchema.safeParse(EVENT_ID).success, true);
  assert.equal(procurementEventIdSchema.safeParse("event-1").success, false);
  assert.equal(procurementItemIdSchema.safeParse(ITEM_ID).success, true);
  assert.equal(procurementItemIdSchema.safeParse(null).success, true);
  assert.equal(procurementItemIdSchema.safeParse("item-1").success, false);
});
