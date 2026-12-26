import test from "node:test";
import assert from "node:assert/strict";
import {
  getFinanceErrorMessage,
  getTransactionSourceMeta,
  summarizeEventFinance,
} from "../src/lib/events/finance.js";
import { getEventFinanceData } from "../src/lib/events/get-finance-data.js";

test("getTransactionSourceMeta classifies manual, procurement, historical, and sponsor transactions", () => {
  assert.deepEqual(
    getTransactionSourceMeta({ id: "t1", reference: "Nota ATK" }),
    {
      linkedToProcurement: false,
      historicalProcurement: false,
      fromProcurement: false,
      fromSponsor: false,
      isReadOnly: false,
      sourceLabel: "Input manual",
      managedLabel: "",
      managedPathSuffix: "",
    }
  );

  assert.deepEqual(
    getTransactionSourceMeta({ id: "t2", procurement_item_id: "p1" }),
    {
      linkedToProcurement: true,
      historicalProcurement: false,
      fromProcurement: true,
      fromSponsor: false,
      isReadOnly: true,
      sourceLabel: "Sumber: Pengadaan",
      managedLabel: "Dikelola dari Pengadaan",
      managedPathSuffix: "/pengadaan",
    }
  );

  assert.deepEqual(
    getTransactionSourceMeta({
      id: "t3",
      procurement_item_id: null,
      reference: "Pengadaan otomatis: Tenda",
    }),
    {
      linkedToProcurement: false,
      historicalProcurement: true,
      fromProcurement: true,
      fromSponsor: false,
      isReadOnly: false,
      sourceLabel: "Sumber: Pengadaan",
      managedLabel: "",
      managedPathSuffix: "",
    }
  );

  assert.deepEqual(
    getTransactionSourceMeta({ id: "t4", sponsor_receipt_id: "sr1" }),
    {
      linkedToProcurement: false,
      historicalProcurement: false,
      fromProcurement: false,
      fromSponsor: true,
      isReadOnly: true,
      sourceLabel: "Sumber: Sponsor",
      managedLabel: "Dikelola dari Sponsor",
      managedPathSuffix: "/sponsors",
    }
  );
});

test("getFinanceErrorMessage respects view scopes including sponsor_managed", () => {
  assert.match(getFinanceErrorMessage("sponsor_managed", "all"), /Sponsor Event/);
  assert.match(getFinanceErrorMessage("sponsor_managed", "transactions"), /Sponsor Event/);
  assert.equal(getFinanceErrorMessage("sponsor_managed", "categories"), "");
  assert.match(getFinanceErrorMessage("category_in_use", "categories"), /Kategori/);
  assert.equal(getFinanceErrorMessage("category_in_use", "transactions"), "");
  assert.match(getFinanceErrorMessage("procurement_managed", "transactions"), /Pengadaan/);
  assert.equal(getFinanceErrorMessage("unknown_code", "all"), "");
});

test("summarizeEventFinance computes totals, commitments, and per-category maps", () => {
  const result = summarizeEventFinance({
    targetBudget: 5000000,
    categories: [
      { id: "c1", planned_amount: 1000000 },
      { id: "c2", planned_amount: 2000000 },
    ],
    transactions: [
      { id: "t1", type: "income", amount: 3500000, category_id: null },
      { id: "t2", type: "expense", amount: 600000, category_id: "c1" },
      { id: "t3", type: "expense", amount: 250000, category_id: null },
    ],
    commitments: [
      { id: "p1", procurement_type: "purchase", quantity: 2, est_unit_price: 250000, category_id: "c1" },
      { id: "p2", procurement_type: "purchase", quantity: 1, est_unit_price: null, category_id: "c2" },
      { id: "p3", procurement_type: "borrow", quantity: 3, est_unit_price: 100000, category_id: "c2" },
    ],
  });

  assert.equal(result.targetBudget, 5000000);
  assert.equal(result.income, 3500000);
  assert.equal(result.expense, 850000);
  assert.equal(result.planned, 3000000);
  assert.equal(result.committed, 500000);
  assert.equal(result.unpricedCommitments, 1);
  assert.equal(result.remainingAfterCommitment, 1650000);
  assert.equal(result.cash, 2650000);
  assert.equal(result.expenseByCategory.get("c1"), 600000);
  assert.equal(result.commitmentByCategory.get("c1"), 500000);
  assert.equal(result.commitmentByCategory.get("c2"), undefined);
});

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
        order(col, opts) {
          filters.push(["order", col, opts]);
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

test("getEventFinanceData scopes recorderMembers to event_members and preserves historical recorders", async () => {
  const supabase = createMockSupabase({
    budget_categories: { data: [{ id: "cat-1", name: "Konsumsi", planned_amount: 100000 }], error: null },
    transactions: {
      data: [
        { id: "trx-1", type: "expense", amount: 50000, recorded_by: "m-old" },
        { id: "trx-2", type: "income", amount: 100000, recorded_by: "m-active" },
      ],
      error: null,
    },
    event_members: { data: [{ member_id: "m-active" }], error: null },
    procurement_items: {
      data: [{ id: "proc-1", name: "Spanduk", quantity: 1, est_unit_price: 50000, procurement_type: "purchase" }],
      error: null,
    },
    members: {
      data: [
        { id: "m-active", full_name: "Andi Panitia" },
        { id: "m-old", full_name: "Budi Eks Panitia" },
      ],
      error: null,
    },
  });

  const data = await getEventFinanceData({
    supabase,
    eventId: "evt-1",
    groupId: "grp-1",
  });

  assert.deepEqual(data.recorderMembers, [{ id: "m-active", full_name: "Andi Panitia" }]);
  assert.equal(data.members.length, 2);
  const procurementCall = supabase.calls.find((c) => c.table === "procurement_items");
  assert.ok(
    procurementCall.filters.some((f) => f[0] === "eq" && f[1] === "procurement_type" && f[2] === "purchase"),
    "commitments query must filter procurement_type = purchase"
  );
  const membersCall = supabase.calls.find((c) => c.table === "members");
  const inFilter = membersCall.filters.find((f) => f[0] === "in" && f[1] === "id");
  assert.deepEqual(inFilter[2].sort(), ["m-active", "m-old"]);
});

test("getEventFinanceData throws when a finance query fails", async () => {
  const supabase = createMockSupabase({
    budget_categories: { data: null, error: { message: "db error" } },
  });

  await assert.rejects(
    () => getEventFinanceData({ supabase, eventId: "evt-1", groupId: "grp-1" }),
    /Gagal memuat data keuangan event/
  );
});
