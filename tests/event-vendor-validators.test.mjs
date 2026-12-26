import test from "node:test";
import assert from "node:assert/strict";
import {
  EVENT_VENDOR_BOOKING_LABELS,
  EVENT_VENDOR_BOOKING_STATUSES,
  EVENT_VENDOR_ERROR_MESSAGES,
  EVENT_VENDOR_STATUSES,
  EVENT_VENDOR_STATUS_LABELS,
  addEventVendorSchema,
  buildEventVendorStatusPayload,
  eventVendorIdSchema,
  setEventVendorStatusSchema,
  updateEventVendorBookingStatusSchema,
} from "../src/lib/validators/event-vendor.js";

const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const VENDOR_ID = "22222222-2222-4222-8222-222222222222";
const EVENT_VENDOR_ID = "33333333-3333-4333-8333-333333333333";

test("eventVendorIdSchema validates UUID format", () => {
  assert.equal(eventVendorIdSchema.safeParse(EVENT_ID).success, true);
  assert.equal(eventVendorIdSchema.safeParse("").success, false);
  assert.equal(eventVendorIdSchema.safeParse("not-a-uuid").success, false);
});

test("addEventVendorSchema trims optional text, enforces UUIDs and DB length caps", () => {
  const valid = addEventVendorSchema.safeParse({
    event_id: EVENT_ID,
    vendor_id: VENDOR_ID,
    service_snapshot: "  Sound system panggung  ",
    notes: "   ",
  });
  assert.equal(valid.success, true);
  assert.deepEqual(valid.data, {
    event_id: EVENT_ID,
    vendor_id: VENDOR_ID,
    service_snapshot: "Sound system panggung",
    notes: null,
  });

  assert.equal(
    addEventVendorSchema.safeParse({
      event_id: "invalid",
      vendor_id: VENDOR_ID,
      service_snapshot: "",
      notes: "",
    }).success,
    false
  );
  assert.equal(
    addEventVendorSchema.safeParse({
      event_id: EVENT_ID,
      vendor_id: "invalid",
      service_snapshot: "",
      notes: "",
    }).success,
    false
  );
  assert.equal(
    addEventVendorSchema.safeParse({
      event_id: EVENT_ID,
      vendor_id: VENDOR_ID,
      service_snapshot: "a".repeat(301),
      notes: "",
    }).success,
    false
  );
  assert.equal(
    addEventVendorSchema.safeParse({
      event_id: EVENT_ID,
      vendor_id: VENDOR_ID,
      service_snapshot: "",
      notes: "b".repeat(1001),
    }).success,
    false
  );
  assert.equal(
    addEventVendorSchema.safeParse({
      event_id: EVENT_ID,
      vendor_id: VENDOR_ID,
      service_snapshot: "a".repeat(300),
      notes: "b".repeat(1000),
    }).success,
    true
  );
});

test("updateEventVendorBookingStatusSchema and setEventVendorStatusSchema enforce allowlists and UUIDs", () => {
  for (const status of EVENT_VENDOR_BOOKING_STATUSES) {
    assert.ok(EVENT_VENDOR_BOOKING_LABELS[status], `missing label for ${status}`);
    assert.equal(
      updateEventVendorBookingStatusSchema.safeParse({
        event_id: EVENT_ID,
        event_vendor_id: EVENT_VENDOR_ID,
        booking_status: status,
      }).success,
      true
    );
  }
  assert.equal(
    updateEventVendorBookingStatusSchema.safeParse({
      event_id: EVENT_ID,
      event_vendor_id: EVENT_VENDOR_ID,
      booking_status: "confirmed",
    }).success,
    false
  );
  assert.equal(
    updateEventVendorBookingStatusSchema.safeParse({
      event_id: EVENT_ID,
      event_vendor_id: "bad-id",
      booking_status: "planned",
    }).success,
    false
  );

  for (const status of EVENT_VENDOR_STATUSES) {
    assert.ok(EVENT_VENDOR_STATUS_LABELS[status], `missing label for ${status}`);
    assert.equal(
      setEventVendorStatusSchema.safeParse({
        event_id: EVENT_ID,
        event_vendor_id: EVENT_VENDOR_ID,
        status,
      }).success,
      true
    );
  }
  assert.equal(
    setEventVendorStatusSchema.safeParse({
      event_id: EVENT_ID,
      event_vendor_id: EVENT_VENDOR_ID,
      status: "deleted",
    }).success,
    false
  );
  assert.equal(
    setEventVendorStatusSchema.safeParse({
      event_id: "bad-id",
      event_vendor_id: EVENT_VENDOR_ID,
      status: "active",
    }).success,
    false
  );
});

test("buildEventVendorStatusPayload resets cancelled booking only on reactivation and error messages exist", () => {
  assert.deepEqual(
    buildEventVendorStatusPayload("active", { booking_status: "cancelled" }),
    { status: "active", booking_status: "planned" }
  );
  assert.deepEqual(
    buildEventVendorStatusPayload("active", { booking_status: "booked" }),
    { status: "active" }
  );
  assert.deepEqual(
    buildEventVendorStatusPayload("archived", { booking_status: "cancelled" }),
    { status: "archived" }
  );

  assert.ok(EVENT_VENDOR_ERROR_MESSAGES.already_added);
  assert.ok(EVENT_VENDOR_ERROR_MESSAGES.vendor_unavailable);
  assert.ok(EVENT_VENDOR_ERROR_MESSAGES.invalid);
  assert.ok(EVENT_VENDOR_ERROR_MESSAGES.save_failed);
});
