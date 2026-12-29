import {
  ATTENDANCE_OPTIONS,
  buildAttendanceReport,
} from "../data/attendanceReport.ts";
import {
  adjacentSession,
  defaultSessionDate,
  isIsoDate,
  longDateLabel,
  sessionNumber,
  todayInMaputo,
} from "../data/attendanceSessions.ts";
import { attendanceKey, attendanceRate } from "../data/listViews.ts";
import type { Logic } from "../logic.ts";

/**
 * Attendance of a class (Turmas → turma → Presenças): the session register,
 * its navigation and reports.
 *
 * `ctx.at` is the class; `ctx.canEdit` whether the user marks attendance
 * (Gestor principal and Professor, in classes that were not cancelled).
 */
export function attendanceView(this: Logic, ctx: Record<string, any>) {
  const { D, S, at, canEdit, locked } = ctx;

  // The class page passes its students (from their enrolments).
  const attStu =
    ctx.students ||
    D.students.filter((x) => x.turmas.includes(at.id) && x.status !== "drop");
  const attToday = todayInMaputo();
  const attDate = isIsoDate(S.attDate)
    ? S.attDate
    : defaultSessionDate(at, attToday);
  const attOps = { att: S.att || {} };
  const attKey = (studentId) => attendanceKey(attDate, at.id, studentId);
  const getAtt = (x) => S.att?.[attKey(x.id)] ?? null;
  const AO = ATTENDANCE_OPTIONS;
  const readOnly = () =>
    this.say(locked || "Sem permissão para marcar presenças nesta turma");
  const setMark = (studentId, status) =>
    !canEdit
      ? readOnly()
      : this.setState((st) => {
          const att = { ...(st.att || {}) };
          const key = attendanceKey(attDate, at.id, studentId);
          if (status === null || att[key] === status) delete att[key];
          else att[key] = status;
          return { att };
        });
  const attRows = attStu.map((x) => {
    const cur = getAtt(x),
      a = this.av(x.name),
      rate = attendanceRate(x.id, attOps, at.id);
    return {
      cur,
      name: x.name,
      centre: this.props.centre,
      studentId: x.id,
      ini: this.ini(x.name),
      avBg: a[0],
      avFg: a[1],
      rate: rate === null ? "—" : String(rate).replace(".", ",") + "%",
      openReport: () =>
        this.setState({ attRep: { kind: "student", id: x.id } }),
      opts: Object.keys(AO).map((k) => {
        const on = cur === k;
        return {
          s: k,
          title: AO[k][0] + (on ? " · clique para desmarcar" : ""),
          on,
          bg: on ? AO[k][1] : "#fff",
          fg: on ? AO[k][2] : "#8A8083",
          bd: on ? AO[k][3] : "#E3DCDE",
          onClick: () => setMark(x.id, k),
        };
      }),
    };
  });
  const unmarkedCount = attStu.filter((x) => getAtt(x) === null).length;
  const attStats = [
    ...Object.keys(AO).map((k) => ({
      s: k,
      label: AO[k][0] + "s",
      n: attStu.filter((x) => getAtt(x) === k).length,
      bg: AO[k][1],
      fg: AO[k][2],
    })),
    {
      s: "–",
      label: "Por marcar",
      n: unmarkedCount,
      bg: "#F4F0F1",
      fg: "#6E6668",
    },
  ];
  const attPrev = adjacentSession(at, attDate, -1, attToday);
  const attNext = adjacentSession(at, attDate, 1, attToday);
  const attSessionNo = sessionNumber(at, attDate);
  const attById = new Map(attStu.map((x, i) => [x.id, attRows[i]]));
  const attP = attStu.length
    ? this.remotePager(
        "att",
        "/classes/" + encodeURIComponent(at.id) + "/students",
        {
          date: attDate,
          sort: this.sortParam(
            "att",
            { name: "name", rate: "attendance_rate", st: "attendance_mark" },
            "name",
          ),
        },
        (item) => attById.get(item.id),
      )
    : this.pager("att", []);
  const attReport = buildAttendanceReport(S.attRep, {
    cls: at,
    students: attStu,
    ops: attOps,
    today: attToday,
  });
  const attHd = {
    name: this.hd("att", "name", "Estudante", "name"),
    rate: this.hd("att", "rate", "Presença acumulada", "name"),
    st: this.hd("att", "st", "Marcação", "name"),
  };
  return {
    attStats,
    attRows: attP.rows,
    attPg: attP.pg,
    attHd,
    attTitle: attStu.length + " estudantes",
    attDateLabel:
      longDateLabel(attDate) +
      (attSessionNo ? " · Aula nº " + attSessionNo : " · Sem aula neste dia"),
    attDateV: attDate,
    attDateMin: at.sd || "",
    attDateMax: at.ed && at.ed < attToday ? at.ed : attToday,
    attIsToday: attDate === defaultSessionDate(at, attToday),
    attPrevOk: !!attPrev,
    attNextOk: !!attNext,
    attPrev: () => attPrev && this.setState({ attDate: attPrev }),
    attNext: () => attNext && this.setState({ attDate: attNext }),
    attGoToday: () =>
      this.setState({ attDate: defaultSessionDate(at, attToday) }),
    attUnmarked: unmarkedCount,
    attCanEdit: !!canEdit,
    allPresent: () =>
      !canEdit
        ? readOnly()
        : this.setState((st) => {
            const att = { ...(st.att || {}) };
            attStu.forEach(
              (x) => (att[attendanceKey(attDate, at.id, x.id)] = "P"),
            );
            return { att };
          }),
    clearAttendance: () =>
      !canEdit
        ? readOnly()
        : this.setState((st) => {
            const att = { ...(st.att || {}) };
            attStu.forEach(
              (x) => delete att[attendanceKey(attDate, at.id, x.id)],
            );
            return { att };
          }),
    attReport,
  };
}
