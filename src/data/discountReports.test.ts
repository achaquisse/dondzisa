import assert from "node:assert/strict";
import { test } from "node:test";
import { createInitialData } from "./mockServer.ts";
import { studentCharges, tuitionCharges } from "./listViews.ts";
import { buildReport } from "./insights.ts";

test("discounts reduce charges and appear in the financial report", () => {
  const data = createInitialData();
  const student = (data.records.students as any[]).find(
    (item) => item.status === "ok",
  );
  const records = data.records as any;
  const paidMonth = studentCharges(student, records, data.operations).find(
    (charge) => charge.st === "paid" && !charge.k.endsWith("-i"),
  )!;
  const other = studentCharges(student, records, data.operations).find(
    (charge) =>
      charge.st === "paid" &&
      !charge.k.endsWith("-i") &&
      charge.k !== paidMonth.k,
  )!;
  const before = buildReport(data, "omniscience-matola", "financial") as any;

  data.operations.disc = {
    [paidMonth.k]: {
      pct: 50,
      amt: paidMonth.amt / 2,
      reason: "Bolsa de estudo",
    },
    [other.k]: { pct: 100, amt: other.amt, reason: "Filho de funcionário" },
  };
  const charges = studentCharges(student, records, data.operations);
  const half = charges.find((charge) => charge.k === paidMonth.k)!;
  const free = charges.find((charge) => charge.k === other.k)!;
  assert.equal(half.gross, paidMonth.amt);
  assert.equal(half.disc, paidMonth.amt / 2);
  assert.equal(half.amt, paidMonth.amt / 2);
  assert.equal(free.amt, 0);
  assert.equal(free.st, "paid");

  const listed = tuitionCharges(data as any, data.operations).find(
    (charge) => charge.id === paidMonth.k,
  ) as any;
  assert.equal(listed.amount.amount, paidMonth.amt / 2);
  assert.equal(listed.gross_amount.amount, paidMonth.amt);
  assert.equal(listed.discount_reason, "Bolsa de estudo");

  // Use a period that covers both payments.
  const after = buildReport(data, "omniscience-matola", "financial", {
    months: ["2026-07", "2026-08", "2026-09", "2026-10"],
    previous: ["2026-03", "2026-04", "2026-05", "2026-06"],
  }) as any;
  assert.equal(after.discounts.amount, paidMonth.amt / 2 + other.amt);
  assert.equal(after.discount_count, 2);
  assert.equal(after.discount_free_count, 1);
  assert.deepEqual(
    after.by_discount_reason.map((row: any) => row.reason).sort(),
    ["Bolsa de estudo", "Filho de funcionário"],
  );
  assert.equal(
    after.gross_income.amount - after.income.amount,
    after.discounts.amount,
  );
  assert.ok(before.discounts.amount === 0);
});
