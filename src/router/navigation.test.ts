import assert from "node:assert/strict";
import { test } from "node:test";
import { createMockData } from "../data/mockData.ts";
import {
  readNavigation,
  shouldReplaceNavigation,
  writeNavigation,
} from "./navigation.ts";

const data = createMockData();
const roundTrip = (state) => {
  const url = new URL(writeNavigation(state), "http://localhost");
  return readNavigation(url.pathname, url.search, data);
};

test("student profiles, registration, tabs and filters survive refresh", () => {
  const profile = roundTrip({
    screen: "students",
    sheet: "student",
    sel: data.students[0].id,
    tab: "pagamentos",
    q: "Ana",
    stuTurma: data.turmas[0].id,
    sorts: { stu: { k: "name", dir: "desc" } },
    pgs: { stu: { p: 2, size: 20 } },
    enrollOpen: true,
    enrollSel: data.turmas[1].id,
  });
  assert.equal(profile.sheet, "student");
  assert.equal(profile.sel, data.students[0].id);
  assert.equal(profile.tab, "pagamentos");
  assert.equal(profile.q, "Ana");
  assert.equal(profile.stuTurma, data.turmas[0].id);
  assert.deepEqual(profile.sorts.stu, { k: "name", dir: "desc" });
  assert.deepEqual(profile.pgs.stu, { p: 2, size: 20 });
  assert.equal(profile.enrollOpen, true);
  assert.equal(profile.enrollSel, data.turmas[1].id);
  assert.equal(roundTrip({ screen: "students", newOpen: true, wz: 3 }).wz, 3);
  assert.equal(roundTrip({ screen: "students", newOpen: true }).newOpen, true);
});

test("course and class deep links restore the selected records", () => {
  assert.equal(
    roundTrip({
      screen: "courses",
      courseSel: data.courses[0].id,
      cdTab: "alunos",
    }).cdTab,
    "alunos",
  );
  assert.equal(
    roundTrip({ screen: "courses", tDetail: data.turmas[0].id }).tDetail,
    data.turmas[0].id,
  );
  assert.equal(
    roundTrip({ screen: "courses", tCancel: data.turmas[0].id }).tCancel,
    data.turmas[0].id,
  );
  assert.equal(
    roundTrip({ screen: "attendance", attTurma: data.turmas[1].id }).attTurma,
    data.turmas[1].id,
  );
  assert.equal(
    roundTrip({ screen: "grades", gradeTurma: data.turmas[1].id }).gradeTurma,
    data.turmas[1].id,
  );
});

test("report, settings and finance locations restore tabs, filters and modals", () => {
  assert.equal(roundTrip({ screen: "reports", repTab: "acad" }).repTab, "acad");
  const settings = roundTrip({
    screen: "settings",
    setTab: "profs",
    sUq: "valter",
    inv: { mode: "invite" },
  });
  assert.equal(settings.setTab, "profs");
  assert.equal(settings.sUq, "valter");
  assert.equal(settings.inv.mode, "invite");
  // Centres, audit and sign-ins moved to /administrator.
  for (const tab of ["centres", "audit", "logins"])
    assert.equal(readNavigation(`/settings/${tab}`, "", data), null);
  const expenses = roundTrip({
    screen: "expenses",
    xTab: "list",
    xF: { docs: true, cat: "serv" },
    xDet: "e1",
  });
  assert.equal(expenses.xTab, "list");
  assert.equal(expenses.xF.docs, true);
  assert.equal(expenses.xF.cat, "serv");
  assert.equal(expenses.xDet, "e1");
  const payments = roundTrip({
    screen: "payments",
    payTab: "paid",
    pq: "Célia",
    pSort: "student",
    pPage: 3,
    rcCh: "s1-0",
  });
  assert.equal(payments.payTab, "paid");
  assert.equal(payments.pq, "Célia");
  assert.equal(payments.pSort, "student");
  assert.equal(payments.pPage, 3);
  assert.equal(payments.rcCh, "s1-0");
  assert.equal(
    roundTrip({ screen: "payments", payModal: { k: "s1-0" } }).payModalId,
    "s1-0",
  );
  assert.equal(
    roundTrip({ screen: "expenses", xPay: { id: "e1" } }).xPayId,
    "e1",
  );
  assert.equal(
    roundTrip({ screen: "expenses", xCan: { id: "e1" } }).xCan.id,
    "e1",
  );
});

test("invalid paths do not select missing records, while search edits replace history", () => {
  assert.equal(readNavigation("/students/missing", "", data), null);
  assert.equal(readNavigation("/courses/classes/missing", "", data), null);
  assert.equal(readNavigation("/reports/missing", "", data), null);
  assert.equal(
    shouldReplaceNavigation(
      { screen: "students", q: "a" },
      { screen: "students", q: "ab" },
    ),
    true,
  );
  assert.equal(
    shouldReplaceNavigation(
      { screen: "students", tab: "resumo" },
      { screen: "students", tab: "pagamentos" },
    ),
    false,
  );
});
