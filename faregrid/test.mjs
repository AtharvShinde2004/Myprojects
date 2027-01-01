import { test } from "node:test";
import assert from "node:assert/strict";
import { schedule } from "./api/dispatch.ts";
const t = { from: "Mumbai", to: "Thane", vehicle: 0, start: "08:00", pax: 2 };
test("prices both directions", () => {
  for (const trip of [t, { ...t, from: t.to, to: t.from }])
    assert.equal(schedule([trip])[0].fare, 636);
});
test("allows exact turnover", () =>
  assert.equal(schedule([{ ...t, start: "08:50" }, t])[1].begin, 530));
test("rejects conflicts", () =>
  assert.throws(() => schedule([t, t]), /booked/));
test("parallel vehicles", () =>
  assert.equal(schedule([t, { ...t, vehicle: 1 }]).length, 2));
test("rejects invalid inputs", () => {
  for (const patch of [
    { pax: 5 },
    { start: "24:00" },
    { start: "23:50" },
    { to: t.from },
    { vehicle: -1 },
  ])
    assert.throws(() => schedule([{ ...t, ...patch }]));
});
