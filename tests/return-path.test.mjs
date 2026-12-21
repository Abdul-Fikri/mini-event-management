import test from "node:test";
import assert from "node:assert/strict";
import { getEventReturnPath } from "../src/lib/events/return-path.js";

const eventId = "11111111-1111-1111-1111-111111111111";
const makeForm = (returnTo) => ({ get: (key) => (key === "return_to" ? returnTo : null) });

test("allows valid Owner and Panitia event section return paths", () => {
  for (const base of [`/events/${eventId}`, `/panitia/events/${eventId}`]) {
    for (const suffix of ["", "/rundown", "/tugas/all", "/vendors", "/sponsors", "/pengadaan/all", "/keuangan/transactions", "/ekspor"]) {
      const target = `${base}${suffix}`;
      assert.equal(getEventReturnPath(eventId, makeForm(target), base), target);
    }
  }
});

test("rejects unknown suffixes, cross-event paths, and external URLs", () => {
  assert.equal(getEventReturnPath(eventId, makeForm(`/events/${eventId}/unknown`)), `/events/${eventId}`);
  assert.equal(getEventReturnPath(eventId, makeForm(`/panitia/events/${eventId}/unknown`), `/panitia/events/${eventId}`), `/panitia/events/${eventId}`);
  assert.equal(getEventReturnPath(eventId, makeForm("/events/22222222-2222-2222-2222-222222222222/tugas")), `/events/${eventId}`);
  assert.equal(getEventReturnPath(eventId, makeForm("https://evil.example/phish")), `/events/${eventId}`);
});
