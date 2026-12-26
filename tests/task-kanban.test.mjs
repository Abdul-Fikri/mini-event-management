import test from "node:test";
import assert from "node:assert/strict";
import {
  formatTaskDeadline,
  TASK_KANBAN_STATUSES,
  TASK_PRIORITIES,
} from "../src/lib/events/task-kanban.js";

test("Task Kanban status allowlist preserves four board columns", () => {
  assert.deepEqual(
    TASK_KANBAN_STATUSES.map((status) => status.key),
    ["todo", "in_progress", "done", "blocked"]
  );
});

test("Task Kanban priority metadata includes low medium and high", () => {
  assert.deepEqual(Object.keys(TASK_PRIORITIES), ["low", "medium", "high"]);
  assert.equal(TASK_PRIORITIES.low.label, "Rendah");
  assert.equal(TASK_PRIORITIES.medium.label, "Sedang");
  assert.equal(TASK_PRIORITIES.high.label, "Tinggi");
});

test("Task deadline formatting uses an explicit empty-state copy", () => {
  assert.equal(formatTaskDeadline(null), "Tanpa deadline");
  assert.equal(formatTaskDeadline(""), "Tanpa deadline");
  assert.match(formatTaskDeadline("2026-12-23"), /2026/);
});
