import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { buildReport, reportPeriod } from "./insights.ts";
import { chargeReceipt } from "./listViews.ts";
import {
  expectedRecurring,
  monthCount,
  monthsOf,
  periodLabel,
  periodPresets,
  shiftPeriod,
} from "./periods.ts";
import { fixToday } from "./today.ts";

const NAMES = "Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez".split(" ");

fixToday("2027-01-02");
afterEach(() => fixToday("2027-01-02"));

const preset = (label: string, years?: string[]) => {
  const found = periodPresets(years).find((item) => item.label === label);
  assert.ok(found, label);
  return [found.from, found.to];
};

test("the periods offered follow today", () => {
  assert.deepEqual(preset("Este mês"), ["2027-01", "2027-01"]);
  assert.deepEqual(preset("Mês anterior"), ["2026-12", "2026-12"]);
  assert.deepEqual(preset("Últimos 6 meses"), ["2026-08", "2027-01"]);
  assert.deepEqual(preset("Próximos 6 meses"), ["2027-02", "2027-07"]);
  assert.deepEqual(preset("Ano 2027"), ["2027-01", "2027-12"]);
  assert.deepEqual(preset("Ano 2026"), ["2026-01", "2026-12"]);
  fixToday("2028-03-10");
  assert.deepEqual(preset("Próximos 6 meses"), ["2028-04", "2028-09"]);
  assert.deepEqual(preset("Ano 2028"), ["2028-01", "2028-12"]);
});

test("other years are offered when there is something in them", () => {
  const labels = (years: string[]) =>
    periodPresets(years)
      .map((item) => item.label)
      .filter((label) => label.startsWith("Ano"));
  assert.deepEqual(labels([]), ["Ano 2027", "Ano 2026"]);
  assert.deepEqual(labels(["2024", "2026", "", "2028"]), [
    "Ano 2028",
    "Ano 2027",
    "Ano 2026",
    "Ano 2024",
  ]);
});

test("a period moves by its own length", () => {
  const month = { from: "2027-01", to: "2027-01" };
  assert.deepEqual(shiftPeriod(month, -1), { from: "2026-12", to: "2026-12" });
  const half = { from: "2026-08", to: "2027-01" };
  assert.equal(monthCount(half), 6);
  assert.equal(monthsOf(half)[5], "2027-01");
  assert.deepEqual(shiftPeriod(half, 1), { from: "2027-02", to: "2027-07" });
  assert.equal(periodLabel(month, NAMES), "Jan 2027");
  assert.equal(periodLabel(half, NAMES), "Ago 2026 – Jan 2027");
  assert.equal(
    periodLabel({ from: "2026-08", to: "2026-10" }, NAMES),
    "Ago – Out 2026",
  );
});

const RENT = {
  id: "r1",
  cat: "renda",
  title: "Renda",
  amt: 15000,
  day: 5,
  active: true,
};

test("recurring expenses are expected only in the coming months without them", () => {
  const months = ["2026-12", "2027-01", "2027-02", "2027-03"];
  const registered = [{ recId: "r1", due: "2027-02-05", status: "due" }];
  const expected = expectedRecurring(months, registered, [
    RENT,
    { ...RENT, id: "r2", active: false },
  ]);
  assert.deepEqual(
    expected.map((item) => [item.recId, item.due, item.amt]),
    [["r1", "2027-03-05", 15000]],
  );
});

const centre = () =>
  ({
    records: {
      tenants: [{ slug: "c", fee: 0 }],
      courses: [{ id: "k", name: "Inglês", price: 1000 }],
      turmas: [
        {
          id: "t",
          sd: "2026-11-02",
          ed: "2027-04-30",
          course: "k",
          name: "T",
          time: "07:00",
        },
      ],
      pastTurmas: [],
      students: [{ id: "s1", code: "STU1", years: [2026], turmas: ["t"] }],
      tests: {},
    },
    operations: {
      enr: { s1: [{ id: "t", st: "active" }] },
      cs: { enrolmentFee: 0 },
    },
    finance: {
      L: [
        { id: "x1", status: "due", due: "2027-02-10", amt: 700, cat: "agua" },
        {
          id: "x2",
          status: "paid",
          due: "2026-12-10",
          paid: "2026-12-10",
          amt: 300,
          cat: "agua",
        },
      ],
      R: [RENT],
    },
    administration: { users: [], invites: [] },
  }) as any;

const financial = (from: string, to: string) => {
  const period = reportPeriod(from, to);
  assert.ok(typeof period === "object");
  return buildReport(centre(), "c", "financial", period) as any;
};

test("a period still to come shows what is expected", () => {
  const report = financial("2027-02", "2027-07");
  assert.equal(report.income.amount, 0);
  // Fevereiro, Março and Abril of the class.
  assert.equal(report.expected_income.amount, 3000);
  assert.equal(report.expected_income_count, 3);
  assert.equal(report.expected_expenses.amount, 6 * 15000 + 700);
  assert.deepEqual(report.expected_by_course, [
    {
      course_id: "k",
      course_name: "Inglês",
      amount: { amount: 3000, currency: "MZN" },
    },
  ]);
  const [february] = report.monthly;
  assert.equal(february.expected_income.amount, 1000);
  assert.equal(february.expected_expenses.amount, 15700);
  assert.equal(report.by_class[0].month, "2027-02");
});

test("past months expect nothing: what was not paid is late", () => {
  const report = financial("2026-11", "2026-12");
  assert.equal(report.expected_income.amount, 0);
  assert.equal(report.expected_expenses.amount, 0);
  assert.equal(report.expenses.amount, 300);
  assert.equal(report.by_class[0].month, "2026-12");
  // Of a whole year, classes are compared in the current month.
  assert.equal(financial("2027-01", "2027-12").by_class[0].month, "2027-01");
});

test("a payment without a receipt is not given an invented one", () => {
  assert.deepEqual(chargeReceipt("s1-x", "05 Mar 2027", {}), {
    ref: "—",
    date: "05 Mar 2027",
    no: "—",
    by: "—",
  });
  const stored = { ref: "A1", date: "06 Mar 2027", no: "2027/4", by: "Ana" };
  assert.deepEqual(
    chargeReceipt("s1-x", "05 Mar 2027", { payInfo: { "s1-x": stored } }),
    stored,
  );
});
