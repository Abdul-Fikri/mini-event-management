import test from "node:test";
import assert from "node:assert/strict";
import {
  eventDivisionEventIdSchema,
  eventDivisionIdSchema,
  eventDivisionSchema,
} from "../src/lib/validators/event-division.js";

const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const DIVISION_ID = "22222222-2222-4222-8222-222222222222";

test("event division schema trims names and maps an empty description to null", () => {
  const result = eventDivisionSchema.safeParse({
    name: "  Acara  ",
    description: "   ",
  });
  assert.equal(result.success, true);
  assert.deepEqual(result.data, { name: "Acara", description: null });
});

test("event division schema matches SQL length constraints", () => {
  assert.equal(eventDivisionSchema.safeParse({ name: " ", description: "" }).success, false);
  assert.equal(eventDivisionSchema.safeParse({ name: "x".repeat(81), description: "" }).success, false);
  assert.equal(eventDivisionSchema.safeParse({ name: "x".repeat(80), description: "x".repeat(250) }).success, true);
  assert.equal(eventDivisionSchema.safeParse({ name: "Acara", description: "x".repeat(251) }).success, false);
});

test("event division action IDs require UUIDs, with nullable division ID for creation", () => {
  assert.equal(eventDivisionEventIdSchema.safeParse(EVENT_ID).success, true);
  assert.equal(eventDivisionEventIdSchema.safeParse("event-1").success, false);
  assert.equal(eventDivisionIdSchema.safeParse(DIVISION_ID).success, true);
  assert.equal(eventDivisionIdSchema.safeParse(null).success, true);
  assert.equal(eventDivisionIdSchema.safeParse("division-1").success, false);
});
