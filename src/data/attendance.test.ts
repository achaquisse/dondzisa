import assert from "node:assert/strict";
import { test } from "node:test";
import {
  adjacentSession,
  classSessions,
  defaultSessionDate,
  longDateLabel,
  sessionNumber,
  todayInMaputo,
} from "./attendanceSessions.ts";
import {
  attendanceEntries,
  attendanceKey,
  attendanceMark,
  attendanceRate,
  parseAttendanceKey,
} from "./listViews.ts";
import { buildAttendanceReport } from "./attendanceReport.ts";

const cls = {
  id: "t1",
  name: "Inglês 1º Nível",
  sd: "2026-10-05",
  ed: "2026-10-30",
  days: "Seg · Qua · Sex",
};

test("class sessions follow the weekday label and the class period", () => {
  const sessions = classSessions(cls, "2026-10-14");
  assert.deepEqual(sessions, [
    "2026-10-05",
    "2026-10-07",
    "2026-10-09",
    "2026-10-12",
    "2026-10-14",
  ]);
  assert.equal(classSessions(cls, "2026-12-31").at(-1), "2026-10-30");
  assert.equal(sessionNumber(cls, "2026-10-14"), 5);
  assert.equal(sessionNumber(cls, "2026-10-13"), null);
});

test("the default day is the latest session, and navigation skips non-class days", () => {
  assert.equal(defaultSessionDate(cls, "2026-10-13"), "2026-10-12");
  assert.equal(defaultSessionDate(cls, "2026-11-07"), "2026-10-30");
  assert.equal(defaultSessionDate(cls, "2026-09-01"), "2026-10-05");
  assert.equal(
    adjacentSession(cls, "2026-10-12", -1, "2026-10-30"),
    "2026-10-09",
  );
  assert.equal(
    adjacentSession(cls, "2026-10-12", 1, "2026-10-30"),
    "2026-10-14",
  );
  assert.equal(adjacentSession(cls, "2026-10-14", 1, "2026-10-14"), null);
  assert.equal(longDateLabel("2026-10-30"), "Sexta-feira, 30 Out 2026");
  assert.match(todayInMaputo(new Date("2026-11-07T23:30:00Z")), /^2026-11-08$/);
});

test("marks are dated, unmarked by default, and rates count present and late", () => {
  const key = attendanceKey("2026-10-12", "t1", "s1");
  assert.deepEqual(parseAttendanceKey(key), {
    date: "2026-10-12",
    classId: "t1",
    studentId: "s1",
  });
  assert.equal(parseAttendanceKey("t1s1"), null);
  const ops = {
    att: {
      [key]: "P",
      [attendanceKey("2026-10-14", "t1", "s1")]: "A",
      [attendanceKey("2026-10-16", "t1", "s1")]: "F",
      [attendanceKey("2026-10-19", "t1", "s1")]: "J",
      [attendanceKey("2026-10-12", "t1", "s2")]: "P",
    },
  };
  assert.equal(attendanceMark("t1", "s1", ops, "2026-10-12"), "P");
  assert.equal(attendanceMark("t1", "s3", ops, "2026-10-12"), null);
  assert.equal(attendanceRate("s1", ops, "t1"), 50);
  assert.equal(attendanceRate("s3", ops, "t1"), null);
  assert.equal(attendanceEntries(ops, { studentId: "s1" }).length, 4);

  const students = [
    { id: "s1", name: "Ana" },
    { id: "s2", name: "Bruno" },
  ];
  const report = buildAttendanceReport(
    { kind: "class" },
    { cls, students, ops, today: "2026-10-19" },
  );
  assert.equal(report?.kind, "class");
  if (report?.kind !== "class") return;
  assert.equal(report.heldSessions, 7);
  assert.deepEqual(
    report.students.map((s) => s.id),
    ["s1", "s2"],
  );
  assert.equal(report.students[0].atRisk, true);
  const monday = report.sessions.find((s) => s.date === "2026-10-12");
  assert.deepEqual({ P: monday?.P, none: monday?.none }, { P: 2, none: 0 });
  const personal = buildAttendanceReport(
    { kind: "student", id: "s1" },
    { cls, students, ops, today: "2026-10-19" },
  );
  assert.equal(personal?.kind, "student");
  if (personal?.kind !== "student") return;
  assert.equal(personal.summary.total, 4);
  assert.equal(personal.months[0].month, "2026-10");
  assert.equal(personal.sessions.at(-1)?.status, "J");
});
