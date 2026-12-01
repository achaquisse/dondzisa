import { comparePt } from "./intl.ts";
import {
  attendanceEntries,
  ATTENDANCE_STATUSES,
  summariseAttendance,
} from "./listViews.ts";
import type { AttendanceStatus, AttendanceSummary } from "./listViews.ts";
import {
  classSessions,
  monthLabel,
  shortDateLabel,
} from "./attendanceSessions.ts";
import type { SessionClass } from "./attendanceSessions.ts";

/** Label, tint, ink, border and chart fill per status (chart fills are CVD-checked). */
export const ATTENDANCE_OPTIONS: Record<
  AttendanceStatus,
  [string, string, string, string]
> = {
  P: ["Presente", "#E6F4EC", "#1E6B43", "#BFE3CD"],
  F: ["Falta", "#FDECEF", "#B50F35", "#F4A3B5"],
  A: ["Atraso", "#FFF0D9", "#8A4B00", "#F5D27A"],
  J: ["Justificada", "#EEF0F4", "#4A5160", "#C9CEDA"],
};

export const ATTENDANCE_FILLS: Record<AttendanceStatus | "none", string> = {
  P: "#17633E",
  F: "#F0436A",
  A: "#D99A12",
  J: "#7C8597",
  none: "#E9E4E5",
};

/** Below this rate a student is flagged as at risk. */
export const ATTENDANCE_RISK_RATE = 75;

const SESSION_WINDOW = 30;

type ReportStudent = { id: string; name: string };
type ReportClass = SessionClass & {
  id: string;
  name?: string;
  time?: string;
};
type Operations = Record<string, any>;

export type SessionCell = {
  date: string;
  label: string;
  status: AttendanceStatus | null;
};

export type StudentAttendanceReport = {
  kind: "student";
  studentId: string;
  title: string;
  subtitle: string;
  summary: AttendanceSummary;
  atRisk: boolean;
  sessions: SessionCell[];
  heldSessions: number;
  months: (AttendanceSummary & { month: string; label: string })[];
};

export type ClassAttendanceReport = {
  kind: "class";
  title: string;
  subtitle: string;
  summary: AttendanceSummary;
  heldSessions: number;
  markedSessions: number;
  sessions: (Record<AttendanceStatus | "none", number> & {
    date: string;
    label: string;
  })[];
  students: (AttendanceSummary & {
    id: string;
    name: string;
    atRisk: boolean;
  })[];
};

export type AttendanceReport = StudentAttendanceReport | ClassAttendanceReport;

export function buildAttendanceReport(
  request: { kind: "student"; id: string } | { kind: "class" } | null,
  {
    cls,
    students,
    ops,
    today,
  }: {
    cls: ReportClass;
    students: readonly ReportStudent[];
    ops: Operations;
    today: string;
  },
): AttendanceReport | null {
  if (!request || !cls?.id) return null;
  const held = classSessions(cls, today);
  const window = held.slice(-SESSION_WINDOW);
  const classEntries = attendanceEntries(ops, { classId: cls.id });
  const schedule = [cls.days, cls.time].filter(Boolean).join(" · ");
  const sessionsHeld = held.length
    ? `${held.length} aulas até hoje`
    : "Ainda sem aulas";

  if (request.kind === "student") {
    const student = students.find((item) => item.id === request.id);
    if (!student) return null;
    const entries = classEntries.filter(
      (entry) => entry.studentId === student.id,
    );
    const byDate = new Map(entries.map((entry) => [entry.date, entry.status]));
    const byMonth = new Map<string, typeof entries>();
    for (const entry of entries) {
      const month = entry.date.slice(0, 7);
      byMonth.set(month, [...(byMonth.get(month) ?? []), entry]);
    }
    const summary = summariseAttendance(entries);
    return {
      kind: "student",
      studentId: student.id,
      title: student.name,
      subtitle: [cls.name, sessionsHeld].filter(Boolean).join(" · "),
      summary,
      atRisk: summary.rate !== null && summary.rate < ATTENDANCE_RISK_RATE,
      heldSessions: held.length,
      sessions: window.map((date) => ({
        date,
        label: shortDateLabel(date),
        status: byDate.get(date) ?? null,
      })),
      months: [...byMonth.keys()].sort().map((month) => ({
        month,
        label: monthLabel(month),
        ...summariseAttendance(byMonth.get(month)!),
      })),
    };
  }

  const enrolled = new Set(students.map((student) => student.id));
  const relevant = classEntries.filter((entry) =>
    enrolled.has(entry.studentId),
  );
  const sessions = window.map((date) => {
    const counts = { P: 0, F: 0, A: 0, J: 0, none: 0 };
    for (const entry of relevant)
      if (entry.date === date) counts[entry.status]++;
    counts.none = Math.max(
      0,
      students.length - ATTENDANCE_STATUSES.reduce((n, s) => n + counts[s], 0),
    );
    return { date, label: shortDateLabel(date), ...counts };
  });
  const rows = students
    .map((student) => {
      const summary = summariseAttendance(
        relevant.filter((entry) => entry.studentId === student.id),
      );
      return {
        id: student.id,
        name: student.name,
        ...summary,
        atRisk: summary.rate !== null && summary.rate < ATTENDANCE_RISK_RATE,
      };
    })
    .sort(
      (a, b) => (a.rate ?? 101) - (b.rate ?? 101) || comparePt(a.name, b.name),
    );
  return {
    kind: "class",
    title: cls.name ?? "Turma",
    subtitle: [schedule, sessionsHeld].filter(Boolean).join(" · "),
    summary: summariseAttendance(relevant),
    heldSessions: held.length,
    markedSessions: new Set(relevant.map((entry) => entry.date)).size,
    sessions,
    students: rows,
  };
}
