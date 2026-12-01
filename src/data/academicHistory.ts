import type { WireData, WireItem } from "./resources.ts";
import type { AcademicHistoryEntry } from "./studentProfile.ts";

const PASS_MARK = 10;
const AVERAGE_WEIGHT = 0.4;
const EXAM_WEIGHT = 0.6;

const round1 = (value: number) => Math.round(value * 10 + 1e-9) / 10;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const nonempty = (value: unknown) =>
  typeof value === "string" && value !== "" ? value : null;

function validScore(value: number): number | null {
  return Number.isFinite(value) && value >= 0 && value <= 20 ? value : null;
}

function score(raw: unknown): number | null {
  let value = raw;
  if (Array.isArray(value)) {
    if (!value.length) return null;
    value = value[0];
  }
  if (typeof value === "number") return validScore(value);
  if (typeof value === "string") {
    const trimmed = value.trim().replace(",", ".");
    if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(trimmed)) return null;
    return validScore(Number(trimmed));
  }
  return null;
}

function categoryAverage(raw: unknown): number | null {
  if (!Array.isArray(raw) || !raw.length) return null;
  const scores = raw.map(score).filter((value) => value !== null);
  return scores.length
    ? scores.reduce((total, value) => total + value, 0) / scores.length
    : null;
}

function applyResult(row: AcademicHistoryEntry) {
  const scores = row.scores ?? {};
  const assessment = row.continuous_assessment ?? {};
  const t1 = score(scores.t1) ?? categoryAverage(assessment.teste);
  const t2 = score(scores.t2) ?? categoryAverage(assessment.oral);
  const tr = score(scores.tr) ?? categoryAverage(assessment.tpc);
  if (t1 === null || t2 === null || tr === null) return;
  const average = (t1 + t2 + tr) / 3;
  row.average = round1(average);
  const exam = score(scores.ex) ?? score(row.exam_grade);
  if (exam === null) return;
  const final = average * AVERAGE_WEIGHT + exam * EXAM_WEIGHT;
  row.final_average = round1(final);
  row.passed = final >= PASS_MARK;
}

/**
 * The per-class academic record of one student, newest class first.
 * Grade entry ids are class id + student id; continuous assessment and exam
 * ids are student id + class id.
 */
export function academicHistory(
  wire: WireData,
  student: WireItem,
): AcademicHistoryEntry[] {
  const studentId = student.id;
  const byClass = new Map<string, AcademicHistoryEntry>();
  const entry = (classId: string) => {
    let row = byClass.get(classId);
    if (!row) {
      row = {
        class_id: classId,
        class_name: null,
        course_id: null,
        course_name: null,
        start_date: null,
        end_date: null,
        enrollment: null,
        scores: {},
        continuous_assessment: {},
        exam_grade: null,
        average: null,
        final_average: null,
        passed: null,
      };
      byClass.set(classId, row);
    }
    return row;
  };
  const classIds = Array.isArray(student.class_ids) ? student.class_ids : [];
  for (const classId of classIds)
    if (typeof classId === "string" && classId) entry(classId);
  const enrollments = (wire["student-enrollments"] ?? []).find(
    (item) => item.id === studentId,
  );
  if (Array.isArray(enrollments?.enrollments))
    for (const enrollment of enrollments.enrollments)
      if (isRecord(enrollment) && typeof enrollment.class_id === "string")
        if (enrollment.class_id)
          entry(enrollment.class_id).enrollment = { ...enrollment } as any;

  const grades = new Map<string, Record<string, unknown>>();
  for (const grade of wire["grade-entries"] ?? []) {
    grades.set(grade.id, isRecord(grade.scores) ? grade.scores : {});
    if (grade.id.endsWith(studentId) && grade.id.length > studentId.length)
      entry(grade.id.slice(0, -studentId.length));
  }
  const assessments = new Map<string, Record<string, unknown>>();
  for (const assessment of wire["continuous-assessments"] ?? []) {
    assessments.set(
      assessment.id,
      isRecord(assessment.scores) ? assessment.scores : {},
    );
    if (
      assessment.id.startsWith(studentId) &&
      assessment.id.length > studentId.length
    )
      entry(assessment.id.slice(studentId.length));
  }
  const exams = new Map<string, unknown>();
  for (const exam of wire["exam-grades"] ?? []) {
    exams.set(exam.id, exam.grade);
    if (exam.id.startsWith(studentId) && exam.id.length > studentId.length)
      entry(exam.id.slice(studentId.length));
  }

  const courses = new Map(
    (wire.courses ?? []).map((course) => [course.id, course]),
  );
  for (const cls of wire.classes ?? []) {
    if (
      !byClass.has(cls.id) &&
      !grades.has(cls.id + studentId) &&
      !assessments.has(studentId + cls.id) &&
      !exams.has(studentId + cls.id)
    )
      continue;
    const row = entry(cls.id);
    row.class_name = nonempty(cls.name);
    row.course_id = nonempty(cls.course_id);
    row.start_date = nonempty(cls.start_date);
    row.end_date = nonempty(cls.end_date);
    const course = courses.get(String(cls.course_id ?? ""));
    if (course) row.course_name = nonempty(course.name);
  }

  const items = [...byClass.values()].map((row) => {
    row.scores = grades.get(row.class_id + studentId) ?? row.scores;
    row.continuous_assessment =
      assessments.get(studentId + row.class_id) ?? row.continuous_assessment;
    const exam = exams.get(studentId + row.class_id);
    row.exam_grade =
      typeof exam === "number" || typeof exam === "string" ? exam : null;
    applyResult(row);
    return row;
  });
  return items.sort(
    (a, b) =>
      (b.start_date ?? "").localeCompare(a.start_date ?? "") ||
      (a.class_id < b.class_id ? -1 : a.class_id > b.class_id ? 1 : 0),
  );
}
