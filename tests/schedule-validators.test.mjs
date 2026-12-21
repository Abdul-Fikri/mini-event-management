import test from "node:test";
import assert from "node:assert/strict";
import {
  scheduleEventIdSchema,
  scheduleItemIdSchema,
  scheduleSchema,
} from "../src/lib/validators/schedule.js";

const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const ITEM_ID = "22222222-2222-4222-8222-222222222222";
const PIC_ID = "33333333-3333-4333-8333-333333333333";

const validSchedule = {
  title: "  Pembukaan  ",
  item_date: "2024-02-29",
  start_time: "09:00",
  end_time: "09:00",
  location: "   ",
  pic_member_id: PIC_ID,
  notes: "  Catatan  ",
};

test("schedule schema trims text, normalizes blanks, and accepts a valid leap date", () => {
  const result = scheduleSchema.safeParse(validSchedule);
  assert.equal(result.success, true);
  assert.deepEqual(result.data, {
    ...validSchedule,
    title: "Pembukaan",
    location: null,
    notes: "Catatan",
  });
});

test("schedule schema enforces text limits, required title, UUIDs, and real calendar dates", () => {
  assert.equal(scheduleSchema.safeParse({ ...validSchedule, title: " " }).success, false);
  assert.equal(scheduleSchema.safeParse({ ...validSchedule, title: "x".repeat(161) }).success, false);
  assert.equal(scheduleSchema.safeParse({ ...validSchedule, location: "x".repeat(201) }).success, false);
  assert.equal(scheduleSchema.safeParse({ ...validSchedule, notes: "x".repeat(1001) }).success, false);
  assert.equal(scheduleSchema.safeParse({ ...validSchedule, pic_member_id: "bad-id" }).success, false);
  assert.equal(scheduleSchema.safeParse({ ...validSchedule, item_date: "2026-02-29" }).success, false);
  assert.equal(scheduleSchema.safeParse({ ...validSchedule, item_date: "2026-04-31" }).success, false);
  assert.equal(scheduleSchema.safeParse({ ...validSchedule, item_date: "0000-01-01" }).success, false);
  assert.equal(scheduleSchema.safeParse({ ...validSchedule, item_date: "2026-12-21" }).success, true);
});

test("schedule time range rejects an end time before its start", () => {
  assert.equal(
    scheduleSchema.safeParse({ ...validSchedule, start_time: "10:00", end_time: "09:59" }).success,
    false
  );
  assert.equal(scheduleSchema.safeParse({ ...validSchedule, start_time: "24:00" }).success, false);
});

test("schedule action ID schemas accept UUIDs and reject invalid IDs", () => {
  assert.equal(scheduleEventIdSchema.safeParse(EVENT_ID).success, true);
  assert.equal(scheduleEventIdSchema.safeParse("event-1").success, false);
  assert.equal(scheduleItemIdSchema.safeParse(ITEM_ID).success, true);
  assert.equal(scheduleItemIdSchema.safeParse(null).success, true);
  assert.equal(scheduleItemIdSchema.safeParse("item-1").success, false);
});
