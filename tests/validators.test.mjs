import test from "node:test";
import assert from "node:assert/strict";
import { createEventSchema } from "../src/lib/validators/event.js";
import { procurementSchema } from "../src/lib/validators/procurement.js";
import { budgetCategorySchema, transactionSchema } from "../src/lib/validators/finance.js";
import { vendorSchema } from "../src/lib/validators/vendor.js";

test("createEventSchema enforces Jakarta today for new events and allows unchanged legacy past dates", () => {
  const schemaNew = createEventSchema({ today: "2026-12-11" });
  const pastRes = schemaNew.safeParse({
    name: "Seminar",
    description: "",
    category: "",
    start_date: "2026-12-01",
    end_date: "",
    planning_start_date: "",
    preparation_start_date: "",
    evaluation_end_date: "",
    status_mode: "automatic",
    status: "planned",
    location: "",
    coordinator_id: "",
    target_budget: "",
  });
  assert.equal(pastRes.success, false);

  const schemaEdit = createEventSchema({
    today: "2026-12-11",
    existingEvent: { start_date: "2026-12-01", end_date: "2026-12-02" },
  });
  const unchangedEdit = schemaEdit.safeParse({
    name: "Seminar",
    description: "",
    category: "",
    start_date: "2026-12-01",
    end_date: "2026-12-02",
    planning_start_date: "",
    preparation_start_date: "",
    evaluation_end_date: "",
    status_mode: "manual",
    status: "completed",
    location: "",
    coordinator_id: "",
    target_budget: "500.000",
  });
  assert.equal(unchangedEdit.success, true);
  assert.equal(unchangedEdit.data.target_budget, 500000);
});

test("procurementSchema normalizes money and validates types", () => {
  const valid = procurementSchema.safeParse({
    name: "Sound System",
    specification: "",
    quantity: "2",
    unit: "paket",
    procurement_type: "borrow",
    fulfillment_source: "other",
    sponsor_contribution_id: "",
    est_unit_price: "",
    actual_unit_price: "",
    category_id: "",
    vendor_id: "",
    purchased_date: "",
    expected_return_date: "2026-12-15",
    pic_member_id: "",
    status: "ready",
    supplier: "UKM Musik",
    notes: "",
  });
  assert.equal(valid.success, true);
  assert.equal(valid.data.quantity, 2);
});

test("finance and vendor schemas validate amounts and email", () => {
  const cat = budgetCategorySchema.safeParse({ name: "Konsumsi", planned_amount: "1.500.000" });
  assert.equal(cat.success, true);
  assert.equal(cat.data.planned_amount, 1500000);

  const zeroTrx = transactionSchema.safeParse({
    type: "expense",
    trx_date: "2026-12-11",
    description: "Snack",
    amount: "0",
    category_id: "",
    recorded_by: "",
    reference: "",
  });
  assert.equal(zeroTrx.success, false);

  const badVendor = vendorSchema.safeParse({
    name: "Vendor A",
    category: "",
    contact_name: "",
    phone: "",
    email: "not-an-email",
    website: "",
    address: "",
    service_area: "",
    description: "",
    indicative_price_note: "",
  });
  assert.equal(badVendor.success, false);
});
