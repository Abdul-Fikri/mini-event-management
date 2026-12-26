import test from "node:test";
import assert from "node:assert/strict";
import {
  BENEFIT_STATUSES,
  CONTRIBUTION_STATUSES,
  CONTRIBUTION_TYPES,
  MAX_SPONSOR_QUANTITY,
  SPONSOR_STATUSES,
  checkSponsorReceiptEligibility,
  eventSponsorSchema,
  eventSponsorStatusSchema,
  isValidCalendarDate,
  parseOptionalSponsorQuantity,
  parseSponsorAmount,
  sponsorBenefitSchema,
  sponsorBenefitStatusSchema,
  sponsorContributionSchema,
  sponsorReceiptSchema,
} from "../src/lib/validators/sponsor.js";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

test("isValidCalendarDate validates real calendar dates including leap years", () => {
  assert.equal(isValidCalendarDate("2026-12-21"), true);
  assert.equal(isValidCalendarDate("2024-02-29"), true);
  assert.equal(isValidCalendarDate("2026-02-29"), false);
  assert.equal(isValidCalendarDate("2026-02-31"), false);
  assert.equal(isValidCalendarDate("2026-04-31"), false);
  assert.equal(isValidCalendarDate("2026-13-01"), false);
  assert.equal(isValidCalendarDate("2026-00-10"), false);
  assert.equal(isValidCalendarDate("21-12-2026"), false);
  assert.equal(isValidCalendarDate(""), false);
});

test("parseSponsorAmount and parseOptionalSponsorQuantity reject empty/invalid inputs", () => {
  assert.equal(parseSponsorAmount("0"), 0);
  assert.equal(parseSponsorAmount("1,500,000"), 1500000);
  assert.equal(parseSponsorAmount(""), null);
  assert.equal(parseSponsorAmount("   "), null);
  assert.equal(parseSponsorAmount("-5000"), null);
  assert.equal(parseSponsorAmount("100.5"), null);
  assert.equal(parseSponsorAmount("99999999999999999999"), null);

  assert.equal(parseOptionalSponsorQuantity(""), null);
  assert.equal(parseOptionalSponsorQuantity("2.5"), 2.5);
  assert.ok(Number.isNaN(parseOptionalSponsorQuantity("0")));
  assert.ok(Number.isNaN(parseOptionalSponsorQuantity("-1")));
  assert.ok(Number.isNaN(parseOptionalSponsorQuantity(String(MAX_SPONSOR_QUANTITY + 1))));
});

test("eventSponsorSchema validates required fields, email, and agreed_value", () => {
  const valid = eventSponsorSchema.safeParse({
    sponsor_name: "PT Maju Bersama",
    contact_name: "Rina",
    email: "rina@example.com",
    phone: "08123456789",
    package_name: "Gold",
    agreed_value: "5,000,000",
    notes: "Pembayaran 2 termin",
  });
  assert.equal(valid.success, true);
  assert.equal(valid.data.agreed_value, 5000000);

  const emptyAgreed = eventSponsorSchema.safeParse({
    sponsor_name: "PT Maju",
    contact_name: "",
    email: "",
    phone: "",
    package_name: "",
    agreed_value: "",
    notes: "",
  });
  assert.equal(emptyAgreed.success, false);

  const badEmail = eventSponsorSchema.safeParse({
    sponsor_name: "PT Maju",
    contact_name: "",
    email: "bukan-email",
    phone: "",
    package_name: "",
    agreed_value: "100000",
    notes: "",
  });
  assert.equal(badEmail.success, false);
});

test("sponsorContributionSchema enforces DB allowlists and defaults empty status", () => {
  for (const status of CONTRIBUTION_STATUSES) {
    for (const type of CONTRIBUTION_TYPES) {
      const res = sponsorContributionSchema.safeParse({
        event_sponsor_id: VALID_UUID,
        contribution_type: type,
        title: "Kontribusi Test",
        quantity: "10",
        unit: "dus",
        estimated_value: "100000",
        status,
        notes: "",
      });
      assert.equal(res.success, true, `expected ${type}/${status} to pass`);
    }
  }

  const defaulted = sponsorContributionSchema.safeParse({
    event_sponsor_id: VALID_UUID,
    contribution_type: "cash",
    title: "Dana tunai",
    quantity: "",
    unit: "",
    estimated_value: "250000",
    status: "",
    notes: "",
  });
  assert.equal(defaulted.success, true);
  assert.equal(defaulted.data.status, "committed");
  assert.equal(defaulted.data.quantity, null);

  const invalidStatus = sponsorContributionSchema.safeParse({
    event_sponsor_id: VALID_UUID,
    contribution_type: "cash",
    title: "Dana tunai",
    quantity: "",
    unit: "",
    estimated_value: "250000",
    status: "approved",
    notes: "",
  });
  assert.equal(invalidStatus.success, false);
});

test("sponsorBenefitSchema validates optional due_date calendar validity and quantity cap", () => {
  const emptyDate = sponsorBenefitSchema.safeParse({
    event_sponsor_id: VALID_UUID,
    title: "Logo di panggung",
    description: "",
    quantity: "",
    unit: "",
    due_date: "",
    notes: "",
  });
  assert.equal(emptyDate.success, true);
  assert.equal(emptyDate.data.due_date, null);

  const validDate = sponsorBenefitSchema.safeParse({
    event_sponsor_id: VALID_UUID,
    title: "Post Instagram",
    description: "2 feed",
    quantity: "2",
    unit: "post",
    due_date: "2024-02-29",
    notes: "Tag akun resmi",
  });
  assert.equal(validDate.success, true);

  const badDate = sponsorBenefitSchema.safeParse({
    event_sponsor_id: VALID_UUID,
    title: "Post Instagram",
    description: "",
    quantity: "",
    unit: "",
    due_date: "2026-02-30",
    notes: "",
  });
  assert.equal(badDate.success, false);

  const hugeQty = sponsorBenefitSchema.safeParse({
    event_sponsor_id: VALID_UUID,
    title: "Banner",
    description: "",
    quantity: "99999999999",
    unit: "buah",
    due_date: "",
    notes: "",
  });
  assert.equal(hugeQty.success, false);
});

test("sponsorReceiptSchema and status schemas enforce strict values", () => {
  const validReceipt = sponsorReceiptSchema.safeParse({
    contribution_id: VALID_UUID,
    amount: "500000",
    received_at: "2026-12-21",
    notes: "Transfer bank",
  });
  assert.equal(validReceipt.success, true);
  assert.equal(validReceipt.data.amount, 500000);

  assert.equal(
    sponsorReceiptSchema.safeParse({
      contribution_id: VALID_UUID,
      amount: "0",
      received_at: "2026-12-21",
      notes: "",
    }).success,
    false
  );
  assert.equal(
    sponsorReceiptSchema.safeParse({
      contribution_id: VALID_UUID,
      amount: "1000",
      received_at: "2026-04-31",
      notes: "",
    }).success,
    false
  );

  for (const status of SPONSOR_STATUSES) {
    assert.equal(
      eventSponsorStatusSchema.safeParse({ event_sponsor_id: VALID_UUID, status }).success,
      true
    );
  }
  assert.equal(
    eventSponsorStatusSchema.safeParse({ event_sponsor_id: VALID_UUID, status: "unknown" }).success,
    false
  );

  for (const status of BENEFIT_STATUSES) {
    assert.equal(
      sponsorBenefitStatusSchema.safeParse({ benefit_id: VALID_UUID, status }).success,
      true
    );
  }
  assert.equal(
    sponsorBenefitStatusSchema.safeParse({ benefit_id: "not-uuid", status: "pending" }).success,
    false
  );
});

test("checkSponsorReceiptEligibility blocks non-cash, cancelled, and over-receipt attempts", () => {
  assert.deepEqual(
    checkSponsorReceiptEligibility({ contribution: null, existingReceipts: [], amount: 1000 }),
    { ok: false, errorCode: "invalid" }
  );
  assert.deepEqual(
    checkSponsorReceiptEligibility({
      contribution: { contribution_type: "product", status: "committed", estimated_value: 1000000 },
      existingReceipts: [],
      amount: 1000,
    }),
    { ok: false, errorCode: "invalid" }
  );
  assert.deepEqual(
    checkSponsorReceiptEligibility({
      contribution: { contribution_type: "cash", status: "cancelled", estimated_value: 1000000 },
      existingReceipts: [],
      amount: 1000,
    }),
    { ok: false, errorCode: "contribution_cancelled" }
  );
  assert.deepEqual(
    checkSponsorReceiptEligibility({
      contribution: { contribution_type: "cash", status: "committed", estimated_value: 1000000 },
      existingReceipts: [{ amount: 600000 }],
      amount: 400001,
    }),
    { ok: false, errorCode: "over_receipt" }
  );
  assert.deepEqual(
    checkSponsorReceiptEligibility({
      contribution: { contribution_type: "cash", status: "partially_received", estimated_value: 1000000 },
      existingReceipts: [{ amount: 600000 }],
      amount: 400000,
    }),
    { ok: true, received: 600000, remaining: 400000 }
  );
});
