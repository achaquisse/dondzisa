import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BASE_ENROLMENT_YEAR,
  cancelledEnrolmentYears,
  classInYear,
  classOpenForYear,
  isoDayLabel,
  enrolmentFeeCharges,
  enrolmentFeeKey,
  enrolmentYearOptions,
  isEnrolledFor,
  isEnrolmentFeeKey,
  studentEnrolmentYears,
} from "./enrolmentYears.ts";
import { studentCharges } from "./listViews.ts";

test("enrolments are for the current year until October", () => {
  assert.deepEqual(enrolmentYearOptions(new Date(2027, 0, 10)), {
    years: [2027],
    preferred: 2027,
  });
  assert.deepEqual(enrolmentYearOptions(new Date(2027, 9, 31)), {
    years: [2027],
    preferred: 2027,
  });
});

test("from November the next year opens and is preselected", () => {
  assert.deepEqual(enrolmentYearOptions(new Date(2026, 10, 1)), {
    years: [2026, 2027],
    preferred: 2027,
  });
  assert.deepEqual(enrolmentYearOptions(new Date(2026, 11, 31)), {
    years: [2026, 2027],
    preferred: 2027,
  });
});

test("students without a year list are enrolled for the base year", () => {
  assert.deepEqual(studentEnrolmentYears({ id: "s1" }), [BASE_ENROLMENT_YEAR]);
  assert.deepEqual(
    studentEnrolmentYears({ years: [2027, 2026, 2027] }),
    [2026, 2027],
  );
  assert.deepEqual(studentEnrolmentYears({ years: [] }), []);
  assert.equal(isEnrolledFor({ years: [2027] }, 2026), false);
});

test("each year has its own enrolment fee key", () => {
  assert.equal(enrolmentFeeKey("s1", BASE_ENROLMENT_YEAR), "s1-i");
  assert.equal(enrolmentFeeKey("s1", 2027), "s1-i2027");
  assert.ok(isEnrolmentFeeKey("s1-i"));
  assert.ok(isEnrolmentFeeKey("s1-i2027"));
  assert.ok(!isEnrolmentFeeKey("s1-3"));
});

test("a renewal adds a pending fee for the new year", () => {
  const charges = enrolmentFeeCharges(
    { id: "s1", years: [2026, 2027] },
    1500,
    true,
  );
  assert.deepEqual(
    charges.map((c) => [c.k, c.item, c.st]),
    [
      ["s1-i", "Taxa de inscrição 2026", "paid"],
      ["s1-i2027", "Taxa de inscrição 2027", "pending"],
    ],
  );
});

test("tuition follows the class period, whatever the enrolled year", () => {
  const records = {
    turmas: [
      {
        id: "t1",
        course: "c1",
        name: "A",
        time: "08:00–10:00",
        sd: "2026-07-01",
        ed: "2026-10-30",
      },
    ],
    courses: [{ id: "c1", price: 2000 }],
  };
  const later = studentCharges(
    { id: "s9", turmas: ["t1"], status: "ok", years: [2027] },
    records,
    {},
    1500,
  );
  assert.deepEqual(
    later.map((c) => c.k),
    [
      "s9-i2027",
      "s9-t1-202607",
      "s9-t1-202608",
      "s9-t1-202609",
      "s9-t1-202610",
    ],
  );
  // Payments recorded under the former keys (Julho … Outubro 2026) count.
  const legacy = studentCharges(
    { id: "s1", turmas: ["t1"], status: "ok" },
    records,
    { paid: { "s1-0": true, "s1-3": true } },
    1500,
  );
  assert.deepEqual(
    legacy.map((c) => [c.k, c.st]),
    [
      ["s1-i", "paid"],
      ["s1-0", "paid"],
      ["s1-t1-202608", "late"],
      ["s1-t1-202609", "late"],
      ["s1-3", "paid"],
    ],
  );
  // A former student without a class keeps the fee of a renewed year.
  const former = studentCharges(
    { id: "s2", turmas: [], status: "ok", years: [2026, 2027] },
    records,
    { paid: { "s2-i2027": true } },
    1500,
  );
  assert.deepEqual(
    former.map((c) => [c.k, c.st]),
    [
      ["s2-i", "paid"],
      ["s2-i2027", "paid"],
    ],
  );
});

test("a cancelled year keeps its fee in the history", () => {
  const student = {
    id: "s3",
    turmas: [],
    status: "ok",
    years: [2026],
    yearsCancelled: {
      2027: {
        date: "01 Dez 2026",
        reason: "Pedido do estudante",
        refunded: true,
        amount: 500,
        by: "",
      },
    },
  };
  assert.deepEqual(cancelledEnrolmentYears(student), [2027]);
  assert.equal(isEnrolledFor(student, 2027), false);
  const records = { turmas: [], courses: [] };
  // Returned: the payment is removed and the fee annulled.
  const refunded = studentCharges(
    student,
    records,
    { cancelled: { "s3-i2027": "Matrícula anulada" } },
    500,
  );
  assert.deepEqual(
    refunded.map((c) => [c.k, c.item, c.st]),
    [
      ["s3-i", "Taxa de inscrição 2026", "paid"],
      ["s3-i2027", "Taxa de inscrição 2027 · matrícula anulada", "cancel"],
    ],
  );
  // Kept: the fee stays paid.
  const kept = studentCharges(
    student,
    records,
    { paid: { "s3-i2027": true } },
    500,
  );
  assert.equal(kept.find((c) => c.k === "s3-i2027")?.st, "paid");
});

test("classes count for the years their period touches", () => {
  assert.ok(classInYear({ sd: "2026-06-01", ed: "2027-02-01" }, 2027));
  assert.ok(!classInYear({ sd: "2026-06-01", ed: "2026-10-30" }, 2027));
  assert.ok(classInYear({}, 2027));
});

test("only classes still running in the enrolment year are offered", () => {
  const today = "2026-12-01";
  const endsOct = { sd: "2026-06-22", ed: "2026-10-30" };
  const endsDec = { sd: "2026-10-01", ed: "2026-12-31" };
  const endsMar27 = { sd: "2026-11-02", ed: "2027-03-31" };
  // Already finished: never offered.
  assert.equal(classOpenForYear(endsOct, 2026, today), false);
  // Running now, ends this year: valid for 2026 only.
  assert.equal(classOpenForYear(endsDec, 2026, today), true);
  assert.equal(classOpenForYear(endsDec, 2027, today), false);
  // Ends in 2027: valid for both years.
  assert.equal(classOpenForYear(endsMar27, 2026, today), true);
  assert.equal(classOpenForYear(endsMar27, 2027, today), true);
  // No end date: open.
  assert.equal(classOpenForYear({}, 2027, today), true);
});

test("class dates are shown as day, month and year", () => {
  assert.equal(isoDayLabel("2026-06-22"), "22 Jun 2026");
  assert.equal(isoDayLabel(""), "");
});
