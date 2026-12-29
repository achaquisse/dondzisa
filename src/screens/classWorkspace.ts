import {
  EXAM_KEY,
  RESIT_KEY,
  STATUS_COLOURS,
  STATUS_LABELS,
  STATUS_RANK,
  componentApplies,
  gradeLabel,
  gradeResult,
  parseGrade,
  planComponents,
  planFormula,
  planOf,
  planSummary,
  readScores,
} from "../data/assessment.ts";
import type {
  AssessmentComponent,
  GradeResult,
  Scores,
} from "../data/assessment.ts";
import { ATTENDANCE_OPTIONS } from "../data/attendanceReport.ts";
import {
  classSessions,
  longDateLabel,
  todayInMaputo,
} from "../data/attendanceSessions.ts";
import {
  attendanceKey,
  attendanceRate,
  classRoster,
} from "../data/listViews.ts";
import { safeFileName } from "../data/reportExport.ts";
import { attendanceView } from "./attendance.ts";
import { certificateView } from "./certificates.ts";
import type { Logic } from "../logic.ts";
import type { ClassTab } from "../router/paths.ts";

/** Who may do what in a class page. */
export type ClassPermissions = {
  /** Mark attendance and enter grades (Gestor principal, Professor). */
  teach: boolean;
  /** Create, edit and cancel classes (Gestor principal). */
  manage: boolean;
  /** Send documents by email/WhatsApp (Gestor principal, Secretaria). */
  send: boolean;
};

const TABS: [ClassTab, string, string][] = [
  ["alunos", "Estudantes", "groups"],
  ["presencas", "Presenças", "how_to_reg"],
  ["avaliacoes", "Avaliações", "grading"],
  ["certificados", "Certificados", "workspace_premium"],
];

/**
 * The page of a class (Turmas → turma): its students, attendance register,
 * grade entry and certificates, with quick navigation to the other classes.
 *
 * `ctx.cls` is the class; `ctx.status` its status ("active", "done",
 * "soon", "cancel"); `ctx.classes` the classes the user may open.
 */
export function classWorkspaceView(this: Logic, ctx: Record<string, any>) {
  const { D, S, cls, status, statusLabel, period, classes, edit, cancel } = ctx;
  const perms: ClassPermissions = ctx.perms;
  const course = this.course(cls.course);
  const plan = planOf(course);
  const components = planComponents(plan);
  const cancelled = status === "cancel";
  const done = status === "done";
  const locked = cancelled || done;
  const lockLabel = cancelled ? "Turma anulada" : "Turma concluída";
  const lockedNote = locked ? lockLabel + " · apenas consulta" : "";
  const canTeach = perms.teach && !locked;
  const canCertify = perms.teach && !cancelled;
  const tab: ClassTab = S.cwTab || "alunos";
  const today = todayInMaputo();

  // Students from their enrolments. A finished or archived class keeps its
  // record: who completed it, dropped out or was transferred out.
  const finished = done || !D.turmas.includes(cls);
  const roster = classRoster(
    cls.id,
    D.students,
    { enr: S.enr },
    finished || cancelled,
  ).sort((a, b) =>
    String(a.student.name).localeCompare(String(b.student.name), "pt"),
  );
  const students = roster.map((entry) => entry.student);
  const stateOf = new Map(roster.map((e) => [e.student.id, e.state]));
  const ROSTER_LABELS = {
    dropped: ["Desistente", "#FFF0D9", "#8A4B00"],
    transferred: ["Transferido", "#EEF0F4", "#4A5160"],
  };

  // Grades ------------------------------------------------------------------
  const entryOf = (sid: string) => (S.grades || {})[cls.id + sid];
  const scoresOf = (sid: string): Scores =>
    readScores(entryOf(sid), (S.exam || {})[sid + cls.id]);
  const results = new Map<string, GradeResult>(
    students.map((x) => {
      const result = gradeResult(plan, scoresOf(x.id));
      // Students who left the class get no certificate for it.
      return [
        x.id,
        stateOf.get(x.id) === "active"
          ? result
          : { ...result, certifiable: false },
      ];
    }),
  );
  // Results of the students still enrolled (not those who left the class).
  const enrolledResults = students
    .filter((x) => stateOf.get(x.id) === "active")
    .map((x) => results.get(x.id)!);
  const noGrades = () =>
    this.say(
      locked
        ? lockLabel + " · as notas já não podem ser alteradas"
        : "Sem permissão para lançar notas nesta turma",
    );
  /** Saves (or, with "", removes) one grade; false when it is not valid. */
  const setGrade = (sid: string, key: string, raw: string): boolean => {
    if (!canTeach) {
      noGrades();
      return false;
    }
    const text = String(raw ?? "").trim();
    const value = text === "" ? null : parseGrade(text);
    if (text !== "" && value === null) {
      this.say("Indique uma nota entre 0 e 20");
      return false;
    }
    const current = scoresOf(sid);
    if ((current[key] ?? null) === value) return true;
    if (key === RESIT_KEY && value !== null) {
      const exam = current[EXAM_KEY];
      if (exam === undefined || exam >= 10) {
        this.say("A recorrência só se aplica com exame abaixo de 10");
        return false;
      }
    }
    this.setState((st) => {
      const id = cls.id + sid;
      const entry = (st.grades || {})[id] || {};
      const scores = readScores(entry, (st.exam || {})[sid + cls.id]);
      if (value === null) delete scores[key];
      else scores[key] = value;
      // A passed exam makes the resit unnecessary.
      if (key === EXAM_KEY && (value === null || value >= 10))
        delete scores[RESIT_KEY];
      // Older entries kept the scores at the top level: only the issued
      // certificate is carried over.
      const next = entry.cert ? { scores, cert: entry.cert } : { scores };
      return { grades: { ...(st.grades || {}), [id]: next } };
    });
    return true;
  };

  // Attendance ----------------------------------------------------------------
  const attOps = { att: S.att || {} };
  const rateOf = (sid: string) => attendanceRate(sid, attOps, cls.id);
  const rateLabel = (rate: number | null) =>
    rate === null ? "—" : String(rate).replace(".", ",") + "%";
  const noMarks = () =>
    this.say(
      locked
        ? lockLabel + " · as presenças já não podem ser alteradas"
        : "Sem permissão para marcar presenças nesta turma",
    );
  const setMark = (sid: string, date: string, mark: string | null) => {
    if (!canTeach) return noMarks();
    this.setState((st) => {
      const att = { ...(st.att || {}) };
      const key = attendanceKey(date, cls.id, sid);
      if (mark === null || att[key] === mark) delete att[key];
      else att[key] = mark;
      return { att };
    });
  };

  const chip = (sid: string) => {
    const state = stateOf.get(sid);
    if (state && state !== "active") {
      const [label, bg, fg] = ROSTER_LABELS[state];
      return { label, bg, fg };
    }
    const result = results.get(sid)!;
    const [bg, fg] = STATUS_COLOURS[result.status];
    return { label: STATUS_LABELS[result.status], bg, fg };
  };
  const person = (x) => {
    const a = this.av(x.name);
    return {
      id: x.id,
      studentId: x.id,
      name: x.name,
      code: x.code || "",
      centre: this.props.centre,
      ini: this.ini(x.name),
      avBg: a[0],
      avFg: a[1],
    };
  };
  const openStudent = (sid: string, sub = "notas") =>
    this.setState({ cwStu: sid, cwStuTab: sub });
  const openCert = (sid: string) => this.setState({ certFor: sid });

  // Header and quick navigation ------------------------------------------------
  const byCourse = new Map<string, any[]>();
  for (const t of classes) {
    const list = byCourse.get(t.course) || [];
    list.push(t);
    byCourse.set(t.course, list);
  }
  const switchTo = (id: string) =>
    id &&
    id !== cls.id &&
    this.setState({
      tDetail: id,
      cwComp: "",
      cwStu: null,
      certFor: null,
      attDate: null,
      attRep: null,
      pgs: { ...(S.pgs || {}), cws: { p: 0 }, att: { p: 0 } },
    });

  // Students tab ----------------------------------------------------------------
  const rowOf = (x) => {
    const result = results.get(x.id)!;
    const cert = entryOf(x.id)?.cert;
    return {
      ...person(x),
      rate: rateLabel(rateOf(x.id)),
      freq: gradeLabel(result.frequency),
      exam: gradeLabel(result.examUsed),
      final: gradeLabel(result.final),
      chip: chip(x.id),
      certLabel: cert?.no
        ? "Nº " + cert.no
        : result.certifiable && !cancelled
          ? "Disponível"
          : "—",
      certOn: !!cert?.no || (result.certifiable && !cancelled),
      onOpen: () => openStudent(x.id),
      onCert: () => openCert(x.id),
      onProfile: () =>
        this.setState({ sel: x.id, tab: "resumo", sheet: "student" }),
    };
  };
  const sorted = this.sortBy(
    "cws",
    students,
    {
      name: (x) => x.name,
      rate: (x) => rateOf(x.id) ?? -1,
      freq: (x) => results.get(x.id)!.frequency ?? -1,
      fin: (x) => results.get(x.id)!.final ?? -1,
      st: (x) => STATUS_RANK[results.get(x.id)!.status],
    },
    "name",
  );
  const stuPager = this.pager("cws", sorted);
  const stuHd = {
    name: this.hd("cws", "name", "Estudante", "name"),
    rate: this.hd("cws", "rate", "Presença", "name"),
    freq: this.hd("cws", "freq", "Média F.", "name"),
    fin: this.hd("cws", "fin", "Final", "name"),
    st: this.hd("cws", "st", "Resultado", "name"),
  };

  // Grades tab ------------------------------------------------------------------
  const applies = (component: AssessmentComponent, sid: string) =>
    componentApplies(component, scoresOf(sid));
  const progress = (component: AssessmentComponent) => {
    const eligible = students.filter((x) => applies(component, x.id));
    return {
      done: eligible.filter((x) => scoresOf(x.id)[component.key] !== undefined)
        .length,
      total: eligible.length,
    };
  };
  const comp =
    components.find((c) => c.key === S.cwComp) ||
    components.find((c) => {
      const p = progress(c);
      return p.total > 0 && p.done < p.total;
    }) ||
    components[0];
  const pick = (key: string) => this.setState({ cwComp: key });
  const groups = [
    ...plan.types.map((type) => ({
      id: type.id,
      label: type.name,
      items: components.filter((c) => c.typeId === type.id),
    })),
    ...components
      .filter((c) => c.kind !== "type")
      .map((c) => ({ id: c.key, label: c.group, items: [c] })),
  ];
  const groupChips = groups.map((group) => {
    const done = group.items.reduce((n, c) => n + progress(c).done, 0);
    const total = group.items.reduce((n, c) => n + progress(c).total, 0);
    const active = group.items.includes(comp);
    return {
      id: group.id,
      label: group.label,
      count: group.items.length > 1 ? group.items.length + "×" : "",
      progress: total ? done + "/" + total : "—",
      complete: total > 0 && done === total,
      active,
      onClick: () => {
        if (active) return;
        const next =
          group.items.find((c) => {
            const p = progress(c);
            return p.done < p.total;
          }) || group.items[0];
        pick(next.key);
      },
    };
  });
  const activeGroup = groups.find((group) => group.items.includes(comp));
  const ordinalChips =
    activeGroup && activeGroup.items.length > 1
      ? activeGroup.items.map((c) => {
          const p = progress(c);
          return {
            key: c.key,
            label: c.short,
            progress: p.done + "/" + p.total,
            complete: p.total > 0 && p.done === p.total,
            active: c === comp,
            onClick: () => pick(c.key),
          };
        })
      : [];
  const entryRows = comp
    ? students.map((x) => {
        const scores = scoresOf(x.id);
        const ok = applies(comp, x.id);
        const value = scores[comp.key];
        return {
          ...person(x),
          value: value === undefined ? "" : gradeLabel(value),
          applies: ok,
          note: ok
            ? ""
            : comp.kind === "resit"
              ? scores[EXAM_KEY] === undefined
                ? "Sem nota de exame"
                : "Aprovado no exame"
              : "",
          chip: chip(x.id),
          final: gradeLabel(results.get(x.id)!.final),
          onCommit: (text: string) => {
            // Keep this assessment selected once it fills up.
            if (S.cwComp !== comp.key) this.setState({ cwComp: comp.key });
            return setGrade(x.id, comp.key, text);
          },
          onOpen: () => openStudent(x.id),
        };
      })
    : [];
  const compProgress = comp ? progress(comp) : { done: 0, total: 0 };

  // Pauta: every grade of every student
  const pautaCols = components.map((c) => ({
    key: c.key,
    group: c.kind === "type" ? c.group : "",
    label: c.kind === "type" ? c.short : c.short,
  }));
  const pautaRows = students.map((x) => {
    const scores = scoresOf(x.id);
    const result = results.get(x.id)!;
    return {
      ...person(x),
      cells: components.map((c) =>
        !componentApplies(c, scores)
          ? "·"
          : scores[c.key] === undefined
            ? "—"
            : gradeLabel(scores[c.key]),
      ),
      freq: gradeLabel(result.frequency),
      final: gradeLabel(result.final),
      chip: chip(x.id),
      onOpen: () => openStudent(x.id),
    };
  });
  const exportPauta = () =>
    this.exportDocument("pdf", {
      title: "Pauta · " + cls.name,
      subtitle: [
        course.name,
        [cls.days, cls.time].filter(Boolean).join(" · "),
        cls.prof ? "Professor: " + cls.prof : "",
        planSummary(plan),
      ]
        .filter(Boolean)
        .join(" · "),
      fileName: safeFileName("pauta-" + cls.name + "-" + cls.id),
      sections: [
        {
          kind: "table",
          title: students.length + " estudantes",
          columns: [
            "Estudante",
            "Código",
            ...components.map((c) => c.label),
            "Média F.",
            "Final",
            "Resultado",
          ],
          rows: pautaRows.map((row) => [
            row.name,
            row.code,
            ...row.cells,
            row.freq,
            row.final,
            row.chip.label,
          ]),
        },
      ],
    } as any);

  // Certificates tab ------------------------------------------------------------
  const certRows = students.map((x) => {
    const result = results.get(x.id)!;
    const cert = entryOf(x.id)?.cert;
    const state = cert?.no
      ? "issued"
      : result.certifiable
        ? "ready"
        : stateOf.get(x.id) !== "active"
          ? "left"
          : result.status === "failed"
            ? "failed"
            : "pending";
    return {
      ...person(x),
      final: gradeLabel(result.final),
      state,
      label: {
        issued: "Emitido · Nº " + (cert?.no || ""),
        ready: cancelled
          ? "Aprovado · certificado não emitido"
          : "Pronto a emitir",
        failed: "Reprovado · sem certificado",
        left: chip(x.id).label + " · sem certificado",
        pending: "Falta: " + result.missing.slice(0, 3).join(", "),
      }[state],
      sub:
        state === "issued"
          ? [
              cert.date ? "Emitido a " + longDateLabel(cert.date) : "",
              cert.emailTo ? "Email ✓" : "",
              cert.waTo ? "WhatsApp ✓" : "",
            ]
              .filter(Boolean)
              .join(" · ")
          : state === "pending" && result.missing.length > 3
            ? "e mais " + (result.missing.length - 3)
            : "",
      bg: {
        left: "#F4F0F1",
        issued: "#E6F4EC",
        ready: "#E8EFFB",
        failed: "#FDECEF",
        pending: "#F4F0F1",
      }[state],
      fg: {
        left: "#6E6668",
        issued: "#1E6B43",
        ready: "#1D4489",
        failed: "#B50F35",
        pending: "#6E6668",
      }[state],
      canOpen: state === "issued" || (state === "ready" && !cancelled),
      onOpen: () => openCert(x.id),
      onGrades: () => openStudent(x.id),
    };
  });
  const certCounts = {
    issued: certRows.filter((r) => r.state === "issued").length,
    ready: certRows.filter((r) => r.state === "ready").length,
    pending: certRows.filter((r) => r.state === "pending").length,
  };

  // Student dialog (grades and attendance of one student) -----------------------
  const stuX = S.cwStu && students.find((x) => x.id === S.cwStu);
  let student: Record<string, any> | null = null;
  if (stuX) {
    const scores = scoresOf(stuX.id);
    const result = results.get(stuX.id)!;
    const sessions = classSessions(cls, today < cls.ed ? today : cls.ed)
      .slice()
      .reverse();
    const AO = ATTENDANCE_OPTIONS;
    const mark = (date: string) =>
      (S.att || {})[attendanceKey(date, cls.id, stuX.id)] ?? null;
    const sub = S.cwStuTab === "presencas" ? "presencas" : "notas";
    student = {
      ...person(stuX),
      chip: chip(stuX.id),
      final: gradeLabel(result.final),
      freq: gradeLabel(result.frequency),
      rate: rateLabel(rateOf(stuX.id)),
      missing: result.missing.join(", "),
      canEdit: canTeach,
      tabs: [
        ["notas", "Notas", "grading"],
        ["presencas", "Presenças", "how_to_reg"],
      ].map(([id, label, icon]) => ({
        id,
        label,
        icon,
        active: sub === id,
        onClick: () => this.setState({ cwStuTab: id }),
      })),
      isNotas: sub === "notas",
      isPresencas: sub === "presencas",
      groups: groups.map((group) => {
        const type = result.types.find((t) => t.id === group.id);
        return {
          id: group.id,
          label: group.label,
          average: type ? gradeLabel(type.average) : "",
          items: group.items.map((c) => {
            const ok = componentApplies(c, scores);
            return {
              key: c.key,
              label: group.items.length > 1 ? c.short : c.label,
              value:
                scores[c.key] === undefined ? "" : gradeLabel(scores[c.key]),
              applies: ok,
              note: ok ? "" : "Só com exame abaixo de 10",
              onCommit: (text: string) => setGrade(stuX.id, c.key, text),
            };
          }),
        };
      }),
      sessions: sessions.map((date) => {
        const cur = mark(date);
        return {
          date,
          label: longDateLabel(date),
          opts: Object.keys(AO).map((k) => ({
            s: k,
            title: AO[k][0],
            on: cur === k,
            bg: cur === k ? AO[k][1] : "#fff",
            fg: cur === k ? AO[k][2] : "#8A8083",
            bd: cur === k ? AO[k][3] : "#E3DCDE",
            onClick: () => setMark(stuX.id, date, k),
          })),
        };
      }),
      noSessions: !sessions.length,
      canCert:
        (result.certifiable && !cancelled) || !!entryOf(stuX.id)?.cert?.no,
      onCert: () => this.setState({ certFor: stuX.id, cwStu: null }),
      onProfile: () =>
        this.setState({
          cwStu: null,
          sel: stuX.id,
          tab: "avaliacoes",
          sheet: "student",
        }),
      onClose: () => this.setState({ cwStu: null }),
    };
  }

  // Certificate dialog ------------------------------------------------------------
  const certX = S.certFor && students.find((x) => x.id === S.certFor);
  const certificate = certX
    ? certificateView.call(this, {
        cls,
        course,
        student: certX,
        result: results.get(certX.id)!,
        entry: entryOf(certX.id),
        perms: { ...perms, teach: canCertify },
        locked: cancelled ? lockedNote : "",
      })
    : null;

  // Attendance tab ------------------------------------------------------------------
  const att =
    tab === "presencas"
      ? attendanceView.call(this, {
          D,
          S,
          at: cls,
          canEdit: canTeach,
          students,
          locked: locked
            ? lockLabel + " · as presenças já não podem ser alteradas"
            : "",
        })
      : null;

  return {
    id: cls.id,
    name: cls.name,
    course: course.name,
    icon: course.icon || "school",
    status: statusLabel,
    period,
    info: [
      ["Professor", cls.prof || "—"],
      ["Horário", [cls.days, cls.time].filter(Boolean).join(" · ") || "—"],
      ["Sala", cls.room || "—"],
      ["Período", period],
    ].map(([k, v]) => ({ k, v })),
    crumbs: [
      {
        label: "Turmas",
        onClick: () =>
          this.setState({
            tDetail: null,
            courseSel: null,
            cwStu: null,
            certFor: null,
          }),
      },
      {
        label: course.name,
        onClick: () =>
          this.setState({
            tDetail: null,
            courseSel: course.id,
            cdTab: "turmas",
            cwStu: null,
            certFor: null,
          }),
      },
    ],
    switcher: {
      value: cls.id,
      groups: [...byCourse.entries()].map(([courseId, list]) => ({
        label: this.course(courseId).name,
        options: list.map((t) => ({
          id: t.id,
          label: t.name + (t.time ? " · " + String(t.time).slice(0, 5) : ""),
        })),
      })),
      // The class itself is listed even when it is no longer active.
      extra: classes.some((t) => t.id === cls.id)
        ? null
        : { id: cls.id, label: cls.name },
      onChange: (e) => switchTo(e.target.value),
    },
    canManage: perms.manage && !locked && D.turmas.includes(cls),
    onEdit: edit,
    onCancel: cancel,
    readOnlyNote: cancelled
      ? lockedNote
      : done
        ? "Turma concluída · notas e presenças apenas para consulta"
        : !perms.teach
          ? "Só o Gestor principal e o professor marcam presenças e lançam notas"
          : "",
    tab,
    tabs: TABS.map(([id, label, icon]) => ({
      id,
      label,
      icon,
      n:
        id === "alunos"
          ? students.length
          : id === "avaliacoes"
            ? components.length
            : id === "certificados"
              ? certCounts.issued + certCounts.ready || ""
              : "",
      active: tab === id,
      onClick: () => this.setState({ cwTab: id, cwStu: null, certFor: null }),
    })),
    isAlunos: tab === "alunos",
    isPresencas: tab === "presencas",
    isAvaliacoes: tab === "avaliacoes",
    isCertificados: tab === "certificados",
    empty: !students.length,
    emptyMsg: cancelled
      ? "Turma anulada"
      : finished
        ? cls.n
          ? "Turma concluída com " +
            cls.n +
            " estudantes · sem registos de inscrição individuais nesta turma"
          : "Turma concluída · sem estudantes"
        : "Ainda sem estudantes inscritos",
    // students
    stuRows: stuPager.rows.map(rowOf),
    stuPg: stuPager.pg,
    stuHd,
    stuStats: [
      ["Estudantes", students.length],
      [
        "Presença média",
        ((rates) =>
          rates.length
            ? rateLabel(
                Math.round(
                  (rates.reduce((a, b) => a + b, 0) / rates.length) * 10,
                ) / 10,
              )
            : "—")(
          students
            .map((x) => rateOf(x.id))
            .filter((r) => r !== null) as number[],
        ),
      ],
      [
        "Aprovados",
        enrolledResults.filter((r) => r.status === "passed").length,
      ],
      [
        "Por avaliar",
        enrolledResults.filter(
          (r) => r.status !== "passed" && r.status !== "failed",
        ).length,
      ],
    ].map(([label, val]) => ({ label, val })),
    // attendance
    att,
    // grades
    plan: {
      summary: planSummary(plan),
      formula: planFormula(plan),
      own: !!course.assessment,
      canEdit: perms.manage,
      onEdit: () => ctx.openPlan?.(course),
    },
    gradeMode: S.cwMode === "pauta" ? "pauta" : "lancar",
    setGradeMode: (mode: string) => this.setState({ cwMode: mode }),
    groupChips,
    ordinalChips,
    comp: comp ? { key: comp.key, label: comp.label } : null,
    compProgress: compProgress.done + " de " + compProgress.total + " lançadas",
    compComplete:
      compProgress.total > 0 && compProgress.done === compProgress.total,
    entryRows,
    canGrade: canTeach,
    pautaCols,
    pautaRows,
    exportPauta,
    // certificates
    certRows,
    certSummary:
      certCounts.issued +
      " emitidos · " +
      certCounts.ready +
      (cancelled ? " aprovados sem certificado · " : " prontos a emitir · ") +
      certCounts.pending +
      (locked ? " com notas em falta" : " com notas por lançar"),
    // dialogs
    student,
    certificate,
  };
}
