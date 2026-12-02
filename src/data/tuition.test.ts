import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_TUITION_RULES,
  fineFor,
  periodEnd,
  tuitionMonths,
  tuitionRules,
} from "./tuition.ts";
import { studentCharges } from "./listViews.ts";

const rules = DEFAULT_TUITION_RULES;
const periods = (months: { period: string }[]) => months.map((m) => m.period);

test("one tuition per month of the class period, due on the centre's day", () => {
  const months = tuitionMonths(
    { sd: "2026-07-01", ed: "2026-10-30" },
    null,
    rules,
  );
  assert.deepEqual(periods(months), [
    "2026-07",
    "2026-08",
    "2026-09",
    "2026-10",
  ]);
  assert.equal(months[0].due, "2026-07-05");
  assert.equal(months[0].label, "Mensalidade de Julho 2026");
  const later = tuitionMonths({ sd: "2026-07-01", ed: "2026-08-30" }, null, {
    ...rules,
    dueDay: 10,
  });
  assert.equal(later[1].due, "2026-08-10");
});

test("classes crossing the year are charged in both years", () => {
  assert.deepEqual(
    periods(tuitionMonths({ sd: "2026-11-02", ed: "2027-02-26" }, null, rules)),
    ["2026-11", "2026-12", "2027-01", "2027-02"],
  );
});

test("months before a mid-course enrolment are not charged", () => {
  const cls = { sd: "2026-07-01", ed: "2026-10-30" };
  const months = tuitionMonths(cls, "2026-09-03", rules);
  assert.deepEqual(periods(months), ["2026-09", "2026-10"]);
  // The first month is due on the enrolment day, not before.
  assert.equal(months[0].due, "2026-09-05");
  assert.equal(tuitionMonths(cls, "2026-09-10", rules)[0].due, "2026-09-10");
  // With the rule off the student pays the whole course.
  assert.equal(
    tuitionMonths(cls, "2026-09-03", { ...rules, skipBeforeEnrolment: false })
      .length,
    4,
  );
});

test("enrolling after the middle of the month skips that month", () => {
  const cls = { sd: "2026-07-01", ed: "2026-10-30" };
  assert.deepEqual(periods(tuitionMonths(cls, "2026-08-20", rules)), [
    "2026-09",
    "2026-10",
  ]);
  assert.deepEqual(periods(tuitionMonths(cls, "2026-08-15", rules)), [
    "2026-08",
    "2026-09",
    "2026-10",
  ]);
  assert.deepEqual(
    periods(
      tuitionMonths(cls, "2026-08-20", { ...rules, skipLateStartMonth: false }),
    ),
    ["2026-08", "2026-09", "2026-10"],
  );
  // A class starting after the middle of the month is charged from the next.
  assert.deepEqual(
    periods(tuitionMonths({ sd: "2026-06-22", ed: "2026-08-30" }, null, rules)),
    ["2026-07", "2026-08"],
  );
});

test("a course ending before the middle of the month skips that month", () => {
  const cls = { sd: "2026-07-06", ed: "2026-11-13" };
  assert.deepEqual(periods(tuitionMonths(cls, null, rules)), [
    "2026-07",
    "2026-08",
    "2026-09",
    "2026-10",
  ]);
  assert.equal(
    tuitionMonths(cls, null, { ...rules, skipEarlyEndMonth: false }).length,
    5,
  );
  // A course within a single month is always charged once.
  assert.equal(
    tuitionMonths({ sd: "2026-07-20", ed: "2026-07-25" }, null, rules).length,
    1,
  );
});

test("the centre settings give the rules, with defaults", () => {
  assert.deepEqual(tuitionRules(undefined), DEFAULT_TUITION_RULES);
  const custom = tuitionRules({
    tuitionDueDay: 10,
    tuitionCutoffDay: 20,
    tuitionSkipLateStartMonth: false,
    finesEnabled: true,
    finePercent: 15,
    fineAfterDays: 3,
  });
  assert.equal(custom.dueDay, 10);
  assert.equal(custom.cutoffDay, 20);
  assert.equal(custom.skipLateStartMonth, false);
  assert.equal(custom.skipBeforeEnrolment, true);
  assert.equal(custom.finePercent, 15);
  assert.equal(tuitionRules({ tuitionDueDay: 40 }).dueDay, 5);
});

test("fines apply only when enabled and past the grace days", () => {
  const on = {
    ...rules,
    finesEnabled: true,
    finePercent: 10,
    fineAfterDays: 5,
  };
  assert.equal(fineFor(1000, "2026-09-05", "2026-10-01", rules), 0);
  assert.equal(fineFor(1000, "2026-09-05", "2026-09-10", on), 0);
  assert.equal(fineFor(1000, "2026-09-05", "2026-09-11", on), 100);
});

test("periodEnd gives the last day of a course of n months", () => {
  assert.equal(periodEnd("2026-07-06", 4), "2026-11-05");
  assert.equal(periodEnd("2026-01-31", 1), "2026-02-27");
});

const records = {
  turmas: [
    {
      id: "t1",
      course: "c1",
      name: "Inglês",
      time: "08:00–10:00",
      sd: "2026-07-01",
      ed: "2026-12-18",
    },
    {
      id: "t2",
      course: "c1",
      name: "Inglês B",
      time: "16:00–17:00",
      sd: "2026-07-01",
      ed: "2026-12-18",
    },
  ],
  courses: [{ id: "c1", price: 1000 }],
};

test("charges are generated at enrolment so later months can be paid ahead", () => {
  const student = { id: "s1", turmas: ["t1"], status: "ok", years: [] };
  const ops = {
    enr: { s1: [{ id: "t1", st: "active", since: "2026-09-20" }] },
    paid: { "s1-t1-202612": true },
  };
  const charges = studentCharges(student, records, ops, 0, "2026-10-01");
  assert.deepEqual(
    charges.map((c) => [c.k, c.st, c.amt]),
    [
      ["s1-t1-202610", "pending", 1000],
      ["s1-t1-202611", "pending", 1000],
      ["s1-t1-202612", "paid", 1000],
    ],
  );
});

test("late tuition carries the centre's fine", () => {
  const student = { id: "s1", turmas: ["t1"], status: "ok", years: [] };
  const ops = {
    cs: { finesEnabled: true, finePercent: 10, fineAfterDays: 5 },
    enr: { s1: [{ id: "t1", st: "active", since: "2026-09-01" }] },
    disc: { "s1-t1-202609": { pct: 50, amt: 500, reason: "Bolsa" } },
  };
  const [september, october] = studentCharges(
    student,
    records,
    ops,
    0,
    "2026-10-08",
  );
  assert.equal(september.st, "late");
  assert.equal(september.fine, 50);
  assert.equal(september.amt, 550);
  assert.equal(september.fineFrom, "2026-09-11");
  // October is late but still within the grace days.
  assert.equal(october.st, "late");
  assert.equal(october.fine, 0);
  // A paid tuition keeps the fine recorded with the payment.
  const paid = studentCharges(
    student,
    records,
    {
      ...ops,
      paid: { "s1-t1-202609": true },
      payInfo: { "s1-t1-202609": { no: "2026/1", fine: 50 } },
    },
    0,
    "2026-10-08",
  )[0];
  assert.equal(paid.st, "paid");
  assert.equal(paid.amt, 550);
});

test("transfers keep the former class's months and dropouts stop charging", () => {
  const student = { id: "s1", turmas: ["t2"], status: "ok", years: [] };
  const transferred = studentCharges(
    student,
    records,
    {
      enr: {
        s1: [
          {
            id: "t2",
            st: "active",
            fromId: "t1",
            tdate: "01 Set 2026",
            since: "2026-07-01",
          },
        ],
      },
      paid: { "s1-t1-202607": true, "s1-t1-202609": true },
    },
    0,
    "2026-10-01",
  );
  assert.deepEqual(
    transferred.map((c) => c.k),
    [
      "s1-t1-202607",
      "s1-t1-202608",
      "s1-t1-202609",
      "s1-t2-202610",
      "s1-t2-202611",
      "s1-t2-202612",
    ],
  );
  const dropped = studentCharges(
    { id: "s1", turmas: ["t1"], status: "ok", years: [] },
    records,
    {
      enr: {
        s1: [
          { id: "t1", st: "dropped", date: "20 Ago 2026", since: "2026-07-01" },
        ],
      },
    },
    0,
    "2026-10-01",
  );
  assert.deepEqual(
    dropped.map((c) => c.st),
    ["late", "late", "cancel", "cancel", "cancel", "cancel"],
  );
});
