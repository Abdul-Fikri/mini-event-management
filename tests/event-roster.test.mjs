import test from "node:test";
import assert from "node:assert/strict";
import { getEventRoster } from "../src/lib/events/get-event-roster.js";

function createMockSupabase(responses) {
  const calls = [];
  return {
    calls,
    from(table) {
      const filters = [];
      const builder = {
        select(cols) {
          filters.push(["select", cols]);
          return builder;
        },
        eq(col, val) {
          filters.push(["eq", col, val]);
          return builder;
        },
        in(col, vals) {
          filters.push(["in", col, vals]);
          return builder;
        },
        order(col) {
          filters.push(["order", col]);
          return builder;
        },
        then(resolve) {
          calls.push({ table, filters });
          return Promise.resolve(responses[table] ?? { data: [], error: null }).then(resolve);
        },
      };
      return builder;
    },
  };
}

test("getEventRoster deduplicates active and historical IDs and sorts names in id-ID order", async () => {
  const supabase = createMockSupabase({
    event_members: {
      data: [
        { member_id: "m-2" },
        { member_id: "m-1" },
        { member_id: "m-2" },
        { member_id: null },
        { member_id: "" },
      ],
      error: null,
    },
    members: {
      data: [
        { id: "m-2", full_name: "Citra" },
        { id: "m-3", full_name: "Budi Eks Panitia" },
        { id: "m-1", full_name: "Andi" },
      ],
      error: null,
    },
  });

  const roster = await getEventRoster({
    supabase,
    eventId: "evt-1",
    groupId: "grp-1",
    historicalMemberIds: ["m-3", "m-2", null, ""],
  });

  assert.deepEqual(roster.activeMemberIds, ["m-2", "m-1"]);
  assert.deepEqual(
    roster.activeMembers.map((m) => m.full_name),
    ["Andi", "Citra"]
  );
  assert.deepEqual(
    roster.members.map((m) => m.full_name),
    ["Andi", "Budi Eks Panitia", "Citra"]
  );

  const membersCall = supabase.calls.find((call) => call.table === "members");
  const inFilter = membersCall.filters.find((filter) => filter[0] === "in" && filter[1] === "id");
  assert.deepEqual(inFilter[2].sort(), ["m-1", "m-2", "m-3"]);
});

test("getEventRoster returns empty arrays without querying members when no IDs exist", async () => {
  const supabase = createMockSupabase({
    event_members: { data: [], error: null },
  });

  const roster = await getEventRoster({
    supabase,
    eventId: "evt-1",
    groupId: "grp-1",
  });

  assert.deepEqual(roster, {
    activeMemberIds: [],
    activeMembers: [],
    members: [],
  });
  assert.equal(supabase.calls.length, 1);
  assert.equal(supabase.calls[0].table, "event_members");
});

test("getEventRoster reuses pre-fetched assignments without querying event_members again", async () => {
  const supabase = createMockSupabase({
    members: {
      data: [{ id: "m-1", full_name: "Andi" }],
      error: null,
    },
  });

  const roster = await getEventRoster({
    supabase,
    eventId: "evt-1",
    groupId: "grp-1",
    assignments: [{ member_id: "m-1" }, { member_id: "m-1" }],
  });

  assert.deepEqual(roster.activeMemberIds, ["m-1"]);
  assert.deepEqual(roster.activeMembers, [{ id: "m-1", full_name: "Andi" }]);
  assert.equal(supabase.calls.length, 1);
  assert.equal(supabase.calls[0].table, "members");
});

test("getEventRoster throws explicit error message when event_members or members query fails", async () => {
  const failingAssignments = createMockSupabase({
    event_members: { data: null, error: { message: "boom" } },
  });
  await assert.rejects(
    () =>
      getEventRoster({
        supabase: failingAssignments,
        eventId: "evt-1",
        groupId: "grp-1",
        errorMessage: "Gagal memuat daftar PIC rundown.",
      }),
    /Gagal memuat daftar PIC rundown/
  );

  const failingMembers = createMockSupabase({
    event_members: { data: [{ member_id: "m-1" }], error: null },
    members: { data: null, error: { message: "boom" } },
  });
  await assert.rejects(
    () =>
      getEventRoster({
        supabase: failingMembers,
        eventId: "evt-1",
        groupId: "grp-1",
        errorMessage: "Gagal memuat daftar PIC pengadaan.",
      }),
    /Gagal memuat daftar PIC pengadaan/
  );
});
