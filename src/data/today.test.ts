import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  buildDashboard,
  defaultReportRange,
  reportPeriod,
} from "./insights.ts";
import {
  chargeReceipt,
  classStatus,
  enrolledYears,
  enrollmentYear,
  expenseStatus,
  studentCharges,
} from "./listViews.ts";
import { createInitialData } from "./mockServer.ts";
import { readNavigation, writeNavigation } from "../router/navigation.ts";
import {
  currentMonth,
  currentYear,
  DEMO_TODAY,
  fixToday,
  receiptNumber,
  shiftMonth,
  todayIso,
  todayLabel,
} from "./today.ts";

afterEach(() => fixToday(DEMO_TODAY));

test("the demonstration works with the day its data describes", () => {
  assert.equal(todayIso(), "2026-10-01");
});

test("without a fixed day, today is the real one in Maputo", () => {
  fixToday(null);
  const real = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Maputo",
  }).format(new Date());
  assert.equal(todayIso(), real);
  assert.equal(currentYear(), real.slice(0, 4));
  assert.equal(currentMonth(), real.slice(0, 7));
});

test("receipts carry the date and the year they are issued in", () => {
  fixToday("2027-01-02");
  assert.equal(todayLabel(), "02 Jan 2027");
  assert.equal(receiptNumber(42), "2027/42");
  assert.equal(receiptNumber(undefined), "2027/1");
  assert.match(chargeReceipt("s1-x", "05 Mar 2027", {}).no, /^2027\/\d+$/);
  assert.match(chargeReceipt("s1-x", "15 Jan", {}).no, /^2026\/\d+$/);
});

test("months are counted across years", () => {
  assert.equal(shiftMonth("2027-01", -1), "2026-12");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2027-01", -13), "2025-12");
});

test("what is late follows the day", () => {
  const cls = { id: "c", sd: "2026-09-01", ed: "2026-12-15", course: "k" };
  const expense = { status: "due", due: "2026-12-20" };
  const student = { id: "s1", code: "STU00001", years: [2026], turmas: ["c"] };
  const late = () =>
    studentCharges(
      student,
      { turmas: [cls], courses: [{ id: "k", price: 1000 }] },
      { enr: { s1: [{ id: "c", st: "active" }] } },
    ).filter((charge) => charge.st === "late").length;
  const before = late();
  assert.equal(classStatus(cls, {}), "active");
  assert.equal(expenseStatus(expense), "due");
  fixToday("2027-01-02");
  assert.equal(classStatus(cls, {}), "done");
  assert.equal(expenseStatus(expense), "overdue");
  assert.ok(late() > before);
});

test("reports include the current month; the dashboard, the last closed one", () => {
  fixToday("2027-01-02");
  assert.deepEqual(defaultReportRange(), { from: "2026-08", to: "2027-01" });
  const period = reportPeriod();
  assert.ok(typeof period === "object");
  assert.equal(period.months.length, 6);
  assert.equal(period.previous.at(-1), "2026-07");
  const data = createInitialData();
  const centre = (data.records as any).tenants[0].slug;
  const dashboard = buildDashboard(data, centre);
  assert.equal(dashboard.reference_date, "2027-01-02");
  assert.equal(dashboard.month, "2026-12");
});

test("students belong to the years they are enrolled for", () => {
  assert.deepEqual(enrolledYears({ code: "STU00001", years: [2027, 2026] }), [
    "2026",
    "2027",
  ]);
  assert.equal(enrollmentYear({ code: "STU00001", years: [2027] }), "2027");
  assert.equal(enrollmentYear({ code: "STU00001", years: [] }), "");
  assert.equal(enrollmentYear({ code: "STU01400" }), "2026");
});

test("fees and expenses open on the current year and month", () => {
  fixToday("2027-01-02");
  const data = (createInitialData().records as any) ?? {};
  const payments = readNavigation("/payments", "", data)!;
  assert.equal(payments.pFrom, "2027-01-01");
  assert.equal(payments.pTo, "2027-12-31");
  assert.equal(writeNavigation(payments), "/payments");
  const expenses = readNavigation("/expenses", "", data)!;
  assert.equal(expenses.xMonth, "2027-01");
  assert.equal(writeNavigation(expenses), "/expenses");
  const older = readNavigation("/expenses", "?month=2026-12", data)!;
  assert.equal(older.xMonth, "2026-12");
  assert.equal(writeNavigation(older), "/expenses?month=2026-12");
  const range = readNavigation(
    "/expenses",
    "?month=2026-08&until=2027-01",
    data,
  )!;
  assert.equal(range.xMonthTo, "2027-01");
  assert.equal(writeNavigation(range), "/expenses?month=2026-08&until=2027-01");
  // A period that ends before it starts is only its first month.
  assert.equal(
    readNavigation("/expenses", "?month=2026-08&until=2026-07", data)!.xMonthTo,
    "",
  );
  // Links from before months carried their year.
  assert.equal(
    readNavigation("/expenses", "?month=8", data)!.xMonth,
    "2026-08",
  );
  assert.equal(
    readNavigation("/expenses", "?month=2026-13", data)!.xMonth,
    "2027-01",
  );
});
