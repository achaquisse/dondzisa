import type {
  AcademicHistoryEntry,
  AttendanceHistoryEntry,
} from "./studentProfile.ts";

export function academicHistoryRows(entries: AcademicHistoryEntry[]) {
  return entries.map((entry) => ({
    name: entry.class_name || entry.class_id,
    period:
      [entry.start_date, entry.end_date].filter(Boolean).join(" – ") || "—",
    result:
      entry.passed === null
        ? "Sem resultado registado"
        : `${entry.passed ? "Aprovado" : "Reprovado"}${entry.final_average === null ? "" : " · " + String(entry.final_average).replace(".", ",")}`,
  }));
}

export function attendanceSessions(
  entries: AttendanceHistoryEntry[],
  classId?: string,
) {
  return entries
    .filter((entry) => entry.class_id === classId)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((entry, i) => ({
      i,
      st: entry.status,
      date: entry.date || "Sem data",
      full: entry.date || "Sem data",
    }));
}

export function attendanceSummary(sessions: { st: string }[]) {
  const count = (status: string) =>
    sessions.filter((entry) => entry.st === status).length;
  return {
    rate: sessions.length
      ? Math.round(((count("P") + count("A")) / sessions.length) * 100)
      : null,
    present: count("P"),
    absent: count("F"),
    late: count("A"),
    justified: count("J"),
  };
}

export function assessmentValues(
  assessment: Record<string, unknown>,
  category: string,
  score: unknown,
): unknown[] {
  if (Array.isArray(assessment[category])) return assessment[category];
  return score === null || score === undefined || score === "" ? [] : [score];
}
