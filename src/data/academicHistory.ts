import { gradeResult, planOf, readScores } from "./assessment.ts";
import type { WireData, WireItem } from "./resources.ts";
import type { AcademicHistoryEntry } from "./studentProfile.ts";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const nonempty = (value: unknown) =>
  typeof value === "string" && value !== "" ? value : null;

function applyResult(row: AcademicHistoryEntry, course: unknown) {
  const scores = readScores(row.scores, row.exam_grade);
  const result = gradeResult(planOf(course), scores);
  row.scores = scores;
  row.status = result.status;
  row.average = result.frequency;
  row.final_average = result.final;
  row.passed =
    result.status === "passed"
      ? true
      : result.status === "failed"
        ? false
        : null;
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
        status: null,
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
  const gradeEntries = new Map<string, WireItem>();
  for (const grade of wire["grade-entries"] ?? []) {
    gradeEntries.set(grade.id, grade);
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
    const grade = gradeEntries.get(row.class_id + studentId);
    if (grade?.certificate) row.certificate = grade.certificate as any;
    applyResult(row, courses.get(String(row.course_id ?? "")));
    return row;
  });
  return items.sort(
    (a, b) =>
      (b.start_date ?? "").localeCompare(a.start_date ?? "") ||
      (a.class_id < b.class_id ? -1 : a.class_id > b.class_id ? 1 : 0),
  );
}
