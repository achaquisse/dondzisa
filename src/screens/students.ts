import {
  classInPeriod,
  enrolledYears,
  studentListStatus,
} from "../data/listViews.ts";
import { currentYear } from "../data/today.ts";
import type { Logic } from "../logic.ts";

/**
 * Student list: filters, search, sorting and paging.
 *
 * Called by Logic.renderVals only while this part of the app is visible;
 * `ctx` carries the shared values it reads from the base view model.
 */
export function studentsView(this: Logic, ctx: Record<string, any>) {
  const { D, S, allTurmas, isProf, myIds, myT, visStu } = ctx;

  const anyTurma = (id) => allTurmas.find((t) => t.id === id) || this.turma(id);
  const ql = S.q.trim().toLowerCase();
  const stT = S.stuTurma || "all",
    stY = S.stuYear || "all",
    sDir = S.sortDir || "asc";
  const isRange = stY === "range",
    stFrom = isRange ? S.stuFrom || "" : "",
    stTo = isRange ? S.stuTo || "" : "";
  // A class belongs to every year (or date range) its period touches.
  const turmaInYear = (t, y, from = stFrom, to = stTo) =>
    y === "all" ||
    !t.sd ||
    (y === "range"
      ? classInPeriod(t, from, to)
      : t.sd.slice(0, 4) <= y && (t.ed || t.sd).slice(0, 4) >= y);
  const stuOps = { enr: S.enr, cancelledT: S.cancelledT };
  const stuStatus = (s) => studentListStatus(s, stuOps, D);
  // Students matching every filter except the status: the status options count
  // within this set, so their numbers follow the class, year and search.
  const stuOthers = visStu.filter(
    (s) =>
      (stT === "all" || s.turmas.includes(stT)) &&
      (stY === "all" ||
        (isRange
          ? s.turmas.some((id) => classInPeriod(anyTurma(id), stFrom, stTo))
          : enrolledYears(s).includes(stY))) &&
      (!ql || (s.name + s.code + (s.bi || "")).toLowerCase().includes(ql)),
  );
  const stuRowsSrc = stuOthers.filter(
    (s) => S.stuFilter === "all" || stuStatus(s) === S.stuFilter,
  );
  const studentRows = stuRowsSrc.map((s) => {
    const t = anyTurma(s.turmas[0]),
      c = this.chip(stuStatus(s)),
      a = this.av(s.name);
    return {
      name: s.name,
      code: s.code,
      centre: this.props.centre,
      studentId: s.id,
      ini: this.ini(s.name),
      avBg: a[0],
      avFg: a[1],
      turma: t.name + " · " + t.time.slice(0, 5),
      turmaSub: this.course(t.course).name,
      single: s.turmas.length === 1,
      multi: s.turmas.length > 1,
      tlist: s.turmas.map((id) => {
        const x = anyTurma(id);
        return { label: x.name + " · " + x.time.slice(0, 5) };
      }),
      phone: s.phone,
      st: c[0],
      stBg: c[1],
      stFg: c[2],
      onClick: () =>
        this.setState({ sel: s.id, tab: "resumo", sheet: "student" }),
    };
  });
  const stuById = new Map(stuRowsSrc.map((s, i) => [s.id, studentRows[i]]));
  const stuP = this.remotePager(
    "stu",
    "/students",
    {
      class_id: stT !== "all" ? [stT] : isProf ? myIds : undefined,
      status: S.stuFilter === "all" ? undefined : S.stuFilter,
      enrollment_year: stY === "all" || isRange ? undefined : stY,
      class_period:
        isRange && (stFrom || stTo)
          ? [stFrom || "0000-01-01", stTo || "9999-12-31"]
          : undefined,
      q: S.q.trim() || undefined,
      sort: this.sortParam(
        "stu",
        { name: "name", turma: "class", phone: "phone", st: "status" },
        "name",
      ),
    },
    (item) => stuById.get(item.id),
  );
  const stuHd = {
    name: this.hd("stu", "name", "Estudante", "name"),
    turma: this.hd("stu", "turma", "Turma", "name"),
    phone: this.hd("stu", "phone", "Telefone", "name"),
    st: this.hd("stu", "st", "Estado", "name"),
  };
  const stuStatusCount = stuOthers.reduce(
    (n, s) => ((n[stuStatus(s)] = (n[stuStatus(s)] || 0) + 1), n),
    {},
  );
  const stuFilters = [
    ["all", "Todos os estados"],
    ["ok", "Em dia"],
    ["late", "Em atraso"],
    ["drop", "Desistentes"],
    ["done", "Concluídos"],
    ["none", "Não matriculados"],
  ]
    .filter((f) => !isProf || f[0] !== "late")
    .map(([id, label]) => ({
      id,
      label,
      n: id === "all" ? stuOthers.length : stuStatusCount[id] || 0,
    }));
  return {
    stuFilters,
    studentRows: stuP.rows,
    stuPg: stuP.pg,
    stuHd,
    stuTurma: stT,
    stuYear: stY,
    // The years with enrolments, and always the current one; newest first.
    stuYearOpts: [...new Set([currentYear(), ...visStu.flatMap(enrolledYears)])]
      .sort()
      .reverse()
      .map((year) => ({ id: year, label: "Inscritos em " + year })),
    stuTurmaOpts: myT
      .filter((t) => turmaInYear(t, stY))
      .map((t) => ({
        id: t.id,
        label: t.name + " · " + t.time.slice(0, 5),
      })),
    stuTurmaBd: stT === "all" ? "transparent" : "#1F1A1C",
    stuYearBd: stY === "all" ? "transparent" : "#1F1A1C",
    // Changing the period drops a selected class that falls outside it.
    onStuYear: (e) => {
      const y = e.target.value,
        cur = myT.find((t) => t.id === stT);
      this.setState({
        stuYear: y,
        stuTurma:
          cur && turmaInYear(cur, y, S.stuFrom || "", S.stuTo || "")
            ? stT
            : "all",
      });
    },
    stuIsRange: isRange,
    stuFrom: stFrom,
    stuTo: stTo,
    onStuFrom: (e) => {
      const from = e.target.value,
        cur = myT.find((t) => t.id === stT);
      this.setState({
        stuFrom: from,
        stuTurma: cur && turmaInYear(cur, "range", from, stTo) ? stT : "all",
      });
    },
    onStuTo: (e) => {
      const to = e.target.value,
        cur = myT.find((t) => t.id === stT);
      this.setState({
        stuTo: to,
        stuTurma: cur && turmaInYear(cur, "range", stFrom, to) ? stT : "all",
      });
    },
    stuHasFilter:
      stT !== "all" || stY !== "all" || (S.stuFilter || "all") !== "all",
    toggleSort: () =>
      this.setState({ sortDir: sDir === "asc" ? "desc" : "asc" }),
    sortIcon: sDir === "asc" ? "arrow_upward" : "arrow_downward",
  };
}
