import { api, ApiError, fetchListPage } from "./api.ts";

export type ImagePayload = {
  data: string;
  content_type: string;
};

export type AttendanceHistoryEntry = {
  class_id: string;
  student_id: string;
  date: string;
  status: string;
};

export type StudentEnrollmentHistory = {
  class_id?: string;
  status?: string;
  status_date_label: string;
  reason: string;
  transferred_from_label: string;
  transfer_date_label: string;
};

export type AcademicGrade = number | string | null;
export type AcademicScores = Record<string, unknown> | null;

export type AcademicHistoryEntry = {
  class_id: string;
  class_name: string | null;
  course_id: string | null;
  course_name: string | null;
  start_date: string | null;
  end_date: string | null;
  enrollment: StudentEnrollmentHistory | null;
  scores: AcademicScores;
  continuous_assessment: AcademicScores;
  exam_grade: AcademicGrade;
  average: number | null;
  final_average: number | null;
  passed: boolean | null;
  /** Result status (see data/assessment.ts). */
  status?: string | null;
  /** The certificate issued for this class, when there is one. */
  certificate?: Record<string, unknown> | null;
};

export type TuitionCharge = {
  id: string;
  student_id: string;
  student_name: string;
  student_code: string;
  course_id?: string;
  class_label: string;
  description: string;
  /** Amount due after discount. */
  amount: { amount: number; currency: string };
  gross_amount?: { amount: number; currency: string };
  discount_amount?: { amount: number; currency: string };
  discount_percent?: number | null;
  discount_reason?: string | null;
  /** Fine owed (late) or paid on the tuition. */
  fine_amount?: { amount: number; currency: string };
  /** Date (ISO) from which a fine applies, when the centre charges fines. */
  fine_from?: string | null;
  class_id?: string | null;
  due_date?: string | null;
  due_year?: number | null;
  due_period?: string | null;
  due_month: number;
  due_label: string;
  status: "late" | "pending" | "paid" | "cancel";
};

function studentPath(centre: string, student: string): string {
  return `/centres/${encodeURIComponent(centre)}/students/${encodeURIComponent(student)}`;
}

function documentImagePath(
  centre: string,
  student: string,
  document: string,
): string {
  return `${studentPath(centre, student)}/documents/${encodeURIComponent(document)}/image`;
}

export function imageDataUrl(image: ImagePayload | null): string | null {
  return image ? `data:${image.content_type};base64,${image.data}` : null;
}

function readImage(body: unknown, path: string): ImagePayload {
  if (
    !isRecord(body) ||
    typeof body.data !== "string" ||
    typeof body.content_type !== "string" ||
    !["image/jpeg", "image/png", "image/gif"].includes(body.content_type)
  )
    throw new ApiError(`Unexpected response: invalid image for ${path}`);
  return { data: body.data, content_type: body.content_type };
}

async function getImage(path: string): Promise<ImagePayload | null> {
  try {
    const response = await api.get<ImagePayload>(path);
    return readImage(response.data, path);
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) return null;
    throw cause;
  }
}

export function getStudentPhoto(
  centre: string,
  student: string,
): Promise<ImagePayload | null> {
  return getImage(`${studentPath(centre, student)}/photo`);
}

export async function putStudentPhoto(
  centre: string,
  student: string,
  image: ImagePayload,
): Promise<void> {
  await api.put(`${studentPath(centre, student)}/photo`, image);
}

export async function deleteStudentPhoto(
  centre: string,
  student: string,
): Promise<void> {
  await api.delete(`${studentPath(centre, student)}/photo`);
}

export function getStudentDocumentImage(
  centre: string,
  student: string,
  document: string,
): Promise<ImagePayload | null> {
  return getImage(documentImagePath(centre, student, document));
}

export async function putStudentDocumentImage(
  centre: string,
  student: string,
  document: string,
  image: ImagePayload,
): Promise<void> {
  await api.put(documentImagePath(centre, student, document), image);
}

export async function deleteStudentDocumentImage(
  centre: string,
  student: string,
  document: string,
): Promise<void> {
  await api.delete(documentImagePath(centre, student, document));
}

export async function fetchStudentAttendanceHistory(
  centre: string,
  student: string,
): Promise<AttendanceHistoryEntry[]> {
  const path = `${studentPath(centre, student)}/attendance-history`;
  const response = await api.get<AttendanceHistoryEntry[]>(path);
  if (!Array.isArray(response.data))
    throw new ApiError(
      `Unexpected response: invalid attendance history for ${path}`,
    );
  return response.data;
}

export async function fetchStudentAcademicHistory(
  centre: string,
  student: string,
): Promise<AcademicHistoryEntry[]> {
  const path = `${studentPath(centre, student)}/academic-history`;
  const response = await api.get<AcademicHistoryEntry[]>(path);
  if (!Array.isArray(response.data))
    throw new ApiError(
      `Unexpected response: invalid academic history for ${path}`,
    );
  return response.data;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTuitionCharge(value: unknown): value is TuitionCharge {
  if (!isRecord(value) || !isRecord(value.amount)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.student_id === "string" &&
    typeof value.student_name === "string" &&
    typeof value.student_code === "string" &&
    (value.course_id === undefined ||
      value.course_id === null ||
      typeof value.course_id === "string") &&
    typeof value.class_label === "string" &&
    typeof value.description === "string" &&
    typeof value.amount.amount === "number" &&
    typeof value.amount.currency === "string" &&
    typeof value.due_month === "number" &&
    typeof value.due_label === "string" &&
    typeof value.status === "string"
  );
}

export async function fetchStudentCharges(
  centre: string,
  student: string,
  limit = 500,
): Promise<TuitionCharge[]> {
  const path = `/centres/${encodeURIComponent(centre)}/tuition-charges`;
  const items: TuitionCharge[] = [];
  let offset = 0;
  let total = Number.POSITIVE_INFINITY;
  while (offset < total) {
    const page = await fetchListPage(path, {
      student_id: student,
      offset,
      limit,
    });
    if (!page.items.every(isTuitionCharge))
      throw new ApiError(
        `Unexpected response: invalid tuition charge for ${path}`,
      );
    items.push(...page.items);
    total = page.total;
    if (page.items.length === 0 && offset < total)
      throw new ApiError(
        `Unexpected response: incomplete tuition charge page for ${path}`,
      );
    offset += page.items.length;
  }
  return items;
}
