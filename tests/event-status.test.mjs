import test from "node:test";
import assert from "node:assert/strict";
import { getEffectiveEventStatus, getEventStatusLabel } from "../src/lib/events/status.js";

test("manual mode preserves stored status", () => {
  const event = { status_mode: "manual", status: "cancelled", start_date: "2026-12-10" };
  assert.equal(getEffectiveEventStatus(event, "2026-12-11"), "cancelled");
  assert.equal(getEventStatusLabel(event, "2026-12-11"), "Dibatalkan");
});

test("automatic mode transitions across lifecycle phases", () => {
  const event = {
    status_mode: "automatic",
    planning_start_date: "2026-12-01",
    preparation_start_date: "2026-12-05",
    start_date: "2026-12-10",
    end_date: "2026-12-12",
    evaluation_end_date: "2026-12-15",
  };
  assert.equal(getEffectiveEventStatus(event, "2026-11-30"), "planned");
  assert.equal(getEffectiveEventStatus(event, "2026-12-01"), "planning");
  assert.equal(getEffectiveEventStatus(event, "2026-12-05"), "preparation");
  assert.equal(getEffectiveEventStatus(event, "2026-12-10"), "ongoing");
  assert.equal(getEffectiveEventStatus(event, "2026-12-12"), "ongoing");
  assert.equal(getEffectiveEventStatus(event, "2026-12-13"), "evaluation");
  assert.equal(getEffectiveEventStatus(event, "2026-12-15"), "evaluation");
  assert.equal(getEffectiveEventStatus(event, "2026-12-16"), "completed");
});

test("one-day automatic event without optional phases", () => {
  const event = { status_mode: "automatic", start_date: "2026-12-11" };
  assert.equal(getEffectiveEventStatus(event, "2026-12-10"), "planned");
  assert.equal(getEffectiveEventStatus(event, "2026-12-11"), "ongoing");
  assert.equal(getEffectiveEventStatus(event, "2026-12-12"), "completed");
});
