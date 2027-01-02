import assert from "node:assert/strict";
import { test } from "node:test";
import {
  academicHistoryRows,
  classEnrolmentStatus,
  assessmentValues,
  attendanceSessions,
  attendanceSummary,
} from "./studentProfileViews.ts";
import type {
  AcademicHistoryEntry,
  AttendanceHistoryEntry,
} from "./studentProfile.ts";

const academic: AcademicHistoryEntry = {
  class_id: "class-1",
  class_name: "Português",
  course_id: "course-1",
  course_name: "Português",
  start_date: "2026-01-01",
  end_date: "2026-06-30",
  enrollment: null,
  scores: {},
  continuous_assessment: {},
  exam_grade: null,
  average: null,
  final_average: null,
  passed: null,
};

test("empty histories do not manufacture classes, grades, or attendance rates", () => {
  assert.deepEqual(academicHistoryRows([]), []);
  assert.deepEqual(attendanceSessions([], "class-1"), []);
  assert.deepEqual(attendanceSummary([]), {
    rate: null,
    present: 0,
    absent: 0,
    late: 0,
    justified: 0,
  });
  assert.deepEqual(assessmentValues({}, "teste", undefined), []);
});

test("academic rows show only backend periods and final results", () => {
  assert.deepEqual(academicHistoryRows([academic]), [
    {
      name: "Português",
      period: "2026-01-01 – 2026-06-30",
      result: "Sem resultado registado",
    },
  ]);
  assert.equal(
    academicHistoryRows([{ ...academic, final_average: 14.2, passed: true }])[0]
      .result,
    "Aprovado · 14,2",
  );
  assert.equal(
    academicHistoryRows([{ ...academic, start_date: null, end_date: null }])[0]
      .period,
    "—",
  );
});

test("attendance is scoped to the selected class and sorted by actual dates", () => {
  const rows: AttendanceHistoryEntry[] = [
    { class_id: "class-1", student_id: "s1", date: "2026-10-08", status: "F" },
    { class_id: "class-2", student_id: "s1", date: "2026-10-01", status: "P" },
    { class_id: "class-1", student_id: "s1", date: "2026-10-02", status: "P" },
    { class_id: "class-1", student_id: "s1", date: "2026-10-03", status: "A" },
    { class_id: "class-1", student_id: "s1", date: "2026-10-04", status: "J" },
  ];
  const sessions = attendanceSessions(rows, "class-1");
  assert.deepEqual(
    sessions.map((session) => session.date),
    ["2026-10-02", "2026-10-03", "2026-10-04", "2026-10-08"],
  );
  assert.deepEqual(attendanceSummary(sessions), {
    rate: 50,
    present: 1,
    absent: 1,
    late: 1,
    justified: 1,
  });
  assert.equal(rows[0].date, "2026-10-08");
});

test("undated attendance remains undated rather than receiving a generated date", () => {
  assert.equal(
    attendanceSessions(
      [{ class_id: "class-1", student_id: "s1", date: "", status: "F" }],
      "class-1",
    )[0].date,
    "Sem data",
  );
});

test("assessment categories read actual stored arrays or grade-entry values", () => {
  assert.deepEqual(assessmentValues({ teste: ["12", "14"] }, "teste", 20), [
    "12",
    "14",
  ]);
  assert.deepEqual(assessmentValues({ teste: [] }, "teste", 20), []);
  assert.deepEqual(assessmentValues({}, "teste", 0), [0]);
  assert.deepEqual(assessmentValues({}, "teste", ""), []);
});

test("an enrolment is active only while its class is a current one", () => {
  const enrolments = [
    { id: "now", st: "active" },
    { id: "finished", st: "active" },
    { id: "left", st: "dropped" },
    { id: "annulled", st: "cancelled" },
    { id: "new", st: "active", fromId: "old" },
    { id: "back", st: "dropped" },
    { id: "back", st: "active" },
  ];
  const current = new Set([
    "now",
    "left",
    "annulled",
    "new",
    "old",
    "back",
    "graded",
  ]);
  const status = (id: string, recorded?: string) =>
    classEnrolmentStatus(id, enrolments, current, recorded);
  assert.equal(status("now", "active"), "active");
  assert.equal(status("finished", "active"), "done");
  assert.equal(status("left", "active"), "dropped");
  assert.equal(status("annulled"), "cancelled");
  assert.equal(status("back"), "active");
  assert.equal(status("old", "active"), "transferred");
  // Classes known only from the academic history.
  assert.equal(status("graded"), "done");
  assert.equal(status("past", "active"), "done");
  assert.equal(status("past", "dropped"), "dropped");
});
