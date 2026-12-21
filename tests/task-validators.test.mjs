import test from "node:test";
import assert from "node:assert/strict";
import {
  taskEventIdSchema,
  taskItemIdSchema,
  taskSchema,
  taskStatuses,
  taskStatusUpdateSchema,
} from "../src/lib/validators/task.js";

const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const TASK_ID = "22222222-2222-4222-8222-222222222222";
const MEMBER_ID = "33333333-3333-4333-8333-333333333333";

const validTask = {
  title: "  Siapkan perlengkapan  ",
  description: "  Detail  ",
  assigned_to: MEMBER_ID,
  due_date: "2024-02-29",
  priority: "medium",
  status: "todo",
  notes: "   ",
};

test("task schema trims text, normalizes optional fields, and accepts past calendar dates", () => {
  const result = taskSchema.safeParse(validTask);
  assert.equal(result.success, true);
  assert.deepEqual(result.data, {
    ...validTask,
    title: "Siapkan perlengkapan",
    description: "Detail",
    notes: null,
  });

  const noDeadline = taskSchema.safeParse({ ...validTask, due_date: "" });
  assert.equal(noDeadline.success, true);
  assert.equal(noDeadline.data.due_date, null);
});

test("task schema enforces UUIDs, text lengths, valid dates, and priority/status allowlists", () => {
  assert.equal(taskSchema.safeParse({ ...validTask, assigned_to: "bad-id" }).success, false);
  assert.equal(taskSchema.safeParse({ ...validTask, title: "x".repeat(161) }).success, false);
  assert.equal(taskSchema.safeParse({ ...validTask, description: "x".repeat(2001) }).success, false);
  assert.equal(taskSchema.safeParse({ ...validTask, notes: "x".repeat(1001) }).success, false);
  assert.equal(taskSchema.safeParse({ ...validTask, due_date: "2026-02-30" }).success, false);
  assert.equal(taskSchema.safeParse({ ...validTask, priority: "urgent" }).success, false);
  assert.equal(taskSchema.safeParse({ ...validTask, status: "cancelled" }).success, false);

  for (const status of taskStatuses) {
    assert.equal(taskSchema.safeParse({ ...validTask, status }).success, true);
  }
});

test("task status mutation validates event/task UUIDs and the status allowlist", () => {
  for (const status of taskStatuses) {
    assert.equal(taskStatusUpdateSchema.safeParse({
      event_id: EVENT_ID,
      task_id: TASK_ID,
      status,
    }).success, true);
  }

  assert.equal(taskEventIdSchema.safeParse(EVENT_ID).success, true);
  assert.equal(taskEventIdSchema.safeParse("bad-id").success, false);
  assert.equal(taskItemIdSchema.safeParse(TASK_ID).success, true);
  assert.equal(taskItemIdSchema.safeParse(null).success, true);
  assert.equal(taskStatusUpdateSchema.safeParse({
    event_id: "bad-id",
    task_id: TASK_ID,
    status: "todo",
  }).success, false);
  assert.equal(taskStatusUpdateSchema.safeParse({
    event_id: EVENT_ID,
    task_id: "bad-id",
    status: "todo",
  }).success, false);
  assert.equal(taskStatusUpdateSchema.safeParse({
    event_id: EVENT_ID,
    task_id: TASK_ID,
    status: "unknown",
  }).success, false);
});
