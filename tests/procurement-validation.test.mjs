import test from "node:test";
import assert from "node:assert/strict";
import {
  getLinkedExpenseStatusError,
  purchasedStatuses,
  validateTypeAndExpense,
} from "../src/lib/events/procurement-validation.js";

const values = { name: "Proyektor" };

test("purchase status validation preserves the finance expense requirements", () => {
  assert.equal(purchasedStatuses.has("purchased"), true);
  assert.equal(purchasedStatuses.has("ready"), true);
  assert.equal(purchasedStatuses.has("ordered"), false);

  const missingPrice = validateTypeAndExpense({
    procurement_type: "purchase",
    status: "purchased",
    actual_unit_price: null,
    quantity: 1,
  }, false, values);
  assert.match(missingPrice.message, /harga aktual/);
  assert.equal(missingPrice.errors.actual_unit_price.length > 0, true);

  assert.equal(validateTypeAndExpense({
    procurement_type: "purchase",
    status: "ordered",
    actual_unit_price: null,
    quantity: 1,
  }, false, values), null);
});

test("linked expenses cannot be detached by changing procurement type or status", () => {
  const invalidStatus = getLinkedExpenseStatusError("requested", true, values);
  assert.match(invalidStatus.message, /Status tidak dapat dikembalikan/);
  assert.equal(getLinkedExpenseStatusError("ready", true, values), null);
  assert.equal(getLinkedExpenseStatusError("requested", false, values), null);

  const changedType = validateTypeAndExpense({
    procurement_type: "borrow",
    status: "ready",
    actual_unit_price: null,
    quantity: 1,
  }, true, values);
  assert.match(changedType.message, /terhubung ke Keuangan/);
  assert.equal(changedType.values, values);
});

test("non-purchase items reject purchase-only statuses without changing valid borrow flow", () => {
  const invalidBorrow = validateTypeAndExpense({
    procurement_type: "borrow",
    status: "purchased",
    actual_unit_price: null,
    quantity: 1,
  }, false, values);
  assert.match(invalidBorrow.message, /hanya berlaku/);
  assert.ok(invalidBorrow.errors.status);

  assert.equal(validateTypeAndExpense({
    procurement_type: "borrow",
    status: "ready",
    actual_unit_price: null,
    quantity: 1,
  }, false, values), null);
});

test("purchase total must be positive and within the safe integer range", () => {
  assert.equal(validateTypeAndExpense({
    procurement_type: "purchase",
    status: "ready",
    actual_unit_price: 1000,
    quantity: 2,
  }, false, values), null);

  const zeroTotal = validateTypeAndExpense({
    procurement_type: "purchase",
    status: "ready",
    actual_unit_price: 1,
    quantity: 0.1,
  }, false, values);
  assert.match(zeroTotal.message, /Total pembelian tidak valid/);

  const unsafeTotal = validateTypeAndExpense({
    procurement_type: "purchase",
    status: "purchased",
    actual_unit_price: Number.MAX_SAFE_INTEGER,
    quantity: 2,
  }, false, values);
  assert.match(unsafeTotal.message, /Total pembelian tidak valid/);
});
