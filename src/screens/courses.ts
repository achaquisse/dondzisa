import {
  INPUT_RULES as IR,
  dateError,
  firstError,
  numberError,
  textError,
} from "../data/inputRules.ts";
import type { Logic } from "../logic.ts";
import { todayIso } from "../data/today.ts";
import { planComponents, planOf, planSummary } from "../data/assessment.ts";
import { classWorkspaceView } from "./classWorkspace.ts";

/**
 * Courses screen (catalogue, course detail, classes) and the class dialogs
 * (edit assessment plan, class detail, new/edit class).
 *
 * Called by Logic.renderVals only while this part of the app is visible;
 * `ctx` carries the shared values it reads from the base view model.
 */
export function coursesView(this: Logic, ctx: Record<string, any>) {
  const {
    D,
    S,
    availableProfessors,
    curS,
    isProf,
    myT,
    openCatalog,
    openTests,
    perms,
  } = ctx;

  // Teachers see the courses they teach, with their own classes only.
  const visibleT = isProf ? myT : D.turmas;
  const visibleCourses = isProf
    ? D.courses.filter((c) => visibleT.some((t) => t.course === c.id))
    : D.courses;

  // courses
  const courseCards = visibleCourses.map((c) => {
    const ts = visibleT.filter((t) => t.course === c.id);
    return {
      onClick: () => {
        this.setState({ courseSel: c.id, cdTab: "turmas", cdTurma: "all" });
        window.scrollTo(0, 0);
      },
      name: c.name,
      icon: c.icon,
      levels: c.levels,
      nT: ts.length,
      nS: ts.reduce((a, t) => a + t.n, 0),
    };
  });
  const NOW = todayIso(),
    MES = [
      "Jan",
      "Fev",
      "Mar",
      "Abr",
      "Mai",
      "Jun",
      "Jul",
      "Ago",
      "Set",
      "Out",
      "Nov",
      "Dez",
    ];
  const fd = (d) =>
    d.slice(8) + " " + MES[+d.slice(5, 7) - 1] + " " + d.slice(0, 4);
  const tSt = (t) =>
    S.cancelledT[t.id]
      ? "cancel"
      : t.ed < NOW
        ? "done"
        : t.sd > NOW
          ? "soon"
          : "active";
  const TST = {
    active: ["Activa", "#E6F4EC", "#1E6B43"],
    done: ["Concluída", "#F1ECED", "#6E6668"],
    soon: ["Por iniciar", "#E8EFFB", "#1D4489"],
    cancel: ["Anulada", "#FDECEF", "#B50F35"],
  };
  const allT = [...D.turmas, ...(D.pastTurmas || [])].filter(
    (t) => !isProf || t.profId === S.meU,
  );
  // A manager who also teaches may narrow the list to their own classes.
  const hasOwnT = !isProf && !!S.meU && allT.some((t) => t.profId === S.meU);
  const onlyOwnT = hasOwnT && !!S.tfOwn;
  const listT = onlyOwnT ? allT.filter((t) => t.profId === S.meU) : allT;
  const tRow = (t) => {
    const r = t.n / t.cap,
      st = tSt(t),
      done = st === "done" || st === "cancel",
      canCancel =
        !isProf &&
        !done &&
        t.n === 0 &&
        !D.students.some((x) => x.turmas.includes(t.id));
    return {
      name: t.name,
      course: this.course(t.course).name,
      room: t.room,
      time: t.time,
      days: t.days,
      prof: t.prof,
      period: fd(t.sd) + " – " + fd(t.ed),
      occ: t.n + "/" + t.cap,
      pct: r * 100 + "%",
      barBg: done
        ? "#C9BFC2"
        : r >= 1
          ? "#D9123F"
          : r > 0.7
            ? "#E89A2C"
            : "#3E9A6A",
      stL: TST[st][0],
      stBg: TST[st][1],
      stFg: TST[st][2],
      op: done ? ".62" : "1",
      canCancel,
      noCancel: !canCancel,
      onCancel: (e) => {
        if (e) e.stopPropagation();
        this.setState({ tCancel: t.id });
      },
    };
  };
  const tRank = (t) => ({ cancel: 2, done: 1 })[tSt(t)] || 0;
  const tSort = (a, b) => tRank(a) - tRank(b) || b.sd.localeCompare(a.sd);
  const YEARS = [
    ...new Set(listT.flatMap((t) => [+t.sd.slice(0, 4), +t.ed.slice(0, 4)])),
  ].sort((a, b) => b - a);
  const tfSt = S.tfSt || "all",
    yFrom = S.tfFrom || "all",
    yTo = S.tfTo || "all";
  const lo = yFrom === "all" ? "0000" : yFrom + "-01-01",
    hi = yTo === "all" ? "9999" : yTo + "-12-31";
  const tFilt = listT
    .filter(
      (t) =>
        (tfSt === "all" ||
          (tfSt === "active" ? tRank(t) === 0 : tSt(t) === tfSt)) &&
        t.sd <= hi &&
        t.ed >= lo,
    )
    .sort(tSort);
  const tfStatus = [
    ["all", "Todas", listT.length],
    ["active", "Activas", listT.filter((t) => tRank(t) === 0).length],
    ["done", "Concluídas", listT.filter((t) => tSt(t) === "done").length],
    ["cancel", "Anuladas", listT.filter((t) => tSt(t) === "cancel").length],
  ]
    .filter((x) => x[0] !== "cancel" || x[2] || tfSt === "cancel")
    .map(([id, label, n]) => ({
      label,
      n,
      onClick: () => this.setState({ tfSt: id }),
      on: tfSt === id,
      bg: tfSt === id ? "#fff" : "transparent",
      fg: tfSt === id ? "#1F1A1C" : "#6E6668",
      sh: tfSt === id ? "0 1px 3px rgba(31,26,28,.12)" : "none",
    }));
  const turHdF = (key) => ({
    name: this.hd(key, "name", "Turma", "def"),
    time: this.hd(key, "time", "Horário", "def"),
    prof: this.hd(key, "prof", "Professor", "def"),
    period: this.hd(key, "period", "Estado · Período", "def"),
    occ: this.hd(key, "occ", "Ocupação", "def"),
  });
  const TSORT = {
    name: "name",
    time: "time_slot",
    prof: "teacher_name",
    period: "start_date",
    occ: "occupancy",
  };
  const tById = new Map(allT.map((t) => [t.id, t]));
  const teacherParam = isProf ? S.meU : undefined;
  const turP = this.remotePager(
      "tur",
      "/classes",
      {
        status:
          tfSt === "all" ? undefined : tfSt === "cancel" ? "cancelled" : tfSt,
        period_from: yFrom === "all" ? undefined : yFrom,
        period_to: yTo === "all" ? undefined : yTo,
        teacher_id: onlyOwnT ? S.meU : teacherParam,
        sort: this.sortParam("tur", TSORT, "def") || "+status,-start_date",
      },
      (item) => tById.get(item.id),
    ),
    turHd = turHdF("tur");
  const openPage = (t) =>
    this.setState({
      tDetail: t.id,
      cwTab: "alunos",
      cwComp: "",
      cwStu: null,
      certFor: null,
      attDate: null,
      attRep: null,
    });
  const turmaRowsNew = turP.rows.map((t) => ({
    ...tRow(t),
    onOpen: () => openPage(t),
  }));
  const tdT = S.tDetail && allT.find((t) => t.id === S.tDetail);
  const tdStu = tdT ? D.students.filter((x) => x.turmas.includes(tdT.id)) : [];
  const td: Record<string, any> = tdT
    ? {
        ...tRow(tdT),
        icon: this.course(tdT.course).icon,
        info: [
          ["Curso", this.course(tdT.course).name],
          ["Professor", tdT.prof],
          ["Horário", tdT.time],
          ["Dias", tdT.days],
          ["Sala", tdT.room],
          ["Período", fd(tdT.sd) + " – " + fd(tdT.ed)],
        ].map(([k, v]) => ({ k, v })),
        stuN: tdStu.length,
        preview: tdStu.slice(0, 5).map((x) => {
          const a = this.av(x.name);
          return {
            name: x.name,
            centre: this.props.centre,
            studentId: x.id,
            ini: this.ini(x.name),
            avBg: a[0],
            avFg: a[1],
          };
        }),
        more: tdStu.length > 5 ? "+" + (tdStu.length - 5) : "",
      }
    : {};
  const tdLive = !!tdT && D.turmas.includes(tdT) && tSt(tdT) !== "cancel";
  const tdRoster = !!tdT && S.tdRoster === tdT.id;
  const tdRosterRows = tdRoster
    ? [...tdStu]
        .sort((a, b) => String(a.name).localeCompare(String(b.name), "pt"))
        .map((x) => {
          const a = this.av(x.name),
            ch = this.chip(x.status);
          return {
            name: x.name,
            code: x.code || "",
            phone: x.phone || "—",
            centre: this.props.centre,
            studentId: x.id,
            ini: this.ini(x.name),
            avBg: a[0],
            avFg: a[1],
            chip: ch[0],
            chBg: ch[1],
            chFg: ch[2],
            onClick: () =>
              this.setState({
                tDetail: null,
                tdRoster: null,
                sel: x.id,
                tab: "resumo",
                sheet: "student",
              }),
          };
        })
    : [];
  const turmaRows = myT.map((t) => {
    const r = t.n / t.cap;
    return {
      name: t.name,
      course: this.course(t.course).name,
      room: t.room,
      time: t.time,
      days: t.days,
      prof: t.prof,
      period: t.start + " – " + t.end,
      occ: t.n + "/" + t.cap,
      pct: r * 100 + "%",
      barBg: r >= 1 ? "#D9123F" : r > 0.7 ? "#E89A2C" : "#3E9A6A",
    };
  });

  const cdC =
    S.courseSel &&
    visibleCourses.some((c) => c.id === S.courseSel) &&
    this.course(S.courseSel);
  const cdT = cdC ? visibleT.filter((t) => t.course === cdC.id) : [],
    cdTAll = cdC ? allT.filter((t) => t.course === cdC.id).sort(tSort) : [],
    cdTIds = cdT.map((t) => t.id);
  const cdS = D.students.filter((x) =>
    x.turmas.some((id) => cdTIds.includes(id)),
  );
  const cdTab = S.cdTab || "turmas",
    cdTurma = S.cdTurma || "all";
  const cdPlan = cdC ? planOf(cdC) : null;
  const cdComponents = cdPlan ? planComponents(cdPlan) : [];
  const cdTestN = cdComponents.length;
  const cdTestRows = cdPlan
    ? [
        ...cdPlan.types.map((t) => ({
          type: t.name,
          qty: t.count + (t.count === 1 ? " avaliação" : " avaliações"),
          peso: "",
          pct: "",
          each: "Média do tipo",
        })),
        ...(cdPlan.exam
          ? [
              {
                type: "Exame final",
                qty: cdPlan.resit ? "Com recorrência" : "Sem recorrência",
                peso: cdPlan.examWeight + "%",
                pct: cdPlan.examWeight + "%",
                each: "Peso na nota final",
              },
            ]
          : []),
      ]
    : [];
  const cdCap = cdT.reduce((a, t) => a + t.cap, 0),
    cdN = cdT.reduce((a, t) => a + t.n, 0);
  const cd = cdC ? { name: cdC.name, icon: cdC.icon, levels: cdC.levels } : {};
  const cdStats = cdC
    ? [
        ["Turmas", cdT.length],
        ["Alunos", cdS.length],
        ["Ocupação", cdCap ? Math.round((cdN / cdCap) * 100) + "%" : "—"],
      ].map(([label, val]) => ({ label, val }))
    : [];
  const cdTabs = [
    ["turmas", "Turmas", cdTAll.length],
    ["alunos", "Alunos", cdS.length],
    ["testes", "Avaliação", cdTestN],
  ].map(([id, label, n]) => ({
    label,
    n,
    onClick: () => this.setState({ cdTab: id }),
    on: cdTab === id,
    bg: cdTab === id ? "#fff" : "transparent",
    fg: cdTab === id ? "#1F1A1C" : "#6E6668",
    sh: cdTab === id ? "0 1px 3px rgba(31,26,28,.12)" : "none",
  }));
  const cdtP = cdC
      ? this.remotePager(
          "cdt",
          "/classes",
          {
            course_id: cdC.id,
            teacher_id: teacherParam,
            sort: this.sortParam("cdt", TSORT, "def") || "+status,-start_date",
          },
          (item) => tById.get(item.id),
        )
      : this.pager("cdt", []),
    cdtHd = turHdF("cdt");
  const cdTurmaRows = cdtP.rows.map((t) => ({
    ...tRow(t),
    onClick: () => openPage(t),
  }));
  const cdTurmaChips = [
    { id: "all", label: "Todas as turmas", n: cdS.length },
    ...cdT.map((t) => ({
      id: t.id,
      label: t.name + " · " + t.time.slice(0, 5),
      n: cdS.filter((x) => x.turmas.includes(t.id)).length,
    })),
  ].map((f) => {
    const on = cdTurma === f.id;
    return {
      ...f,
      on,
      onClick: () => this.setState({ cdTurma: f.id }),
      bd: on ? "#1F1A1C" : "#E3DCDE",
      bg: on ? "#1F1A1C" : "#fff",
      fg: on ? "#fff" : "#3D3538",
    };
  });
  const cdStuSrc = cdS.filter(
    (x) => cdTurma === "all" || x.turmas.includes(cdTurma),
  );
  const cdStuRows = cdStuSrc.map((x) => {
    const ts = x.turmas
        .filter(
          (id) => cdTIds.includes(id) && (cdTurma === "all" || id === cdTurma),
        )
        .map((id) => this.turma(id)),
      a = this.av(x.name),
      ch = this.chip(x.status);
    return {
      name: x.name,
      code: x.code,
      centre: this.props.centre,
      studentId: x.id,
      ini: this.ini(x.name),
      avBg: a[0],
      avFg: a[1],
      phone: x.phone || "—",
      turma: ts.map((t) => t.name).join(", "),
      turmaSub: ts.map((t) => t.days + " · " + t.time.slice(0, 5)).join(" / "),
      chip: ch[0],
      chBg: ch[1],
      chFg: ch[2],
      onClick: () =>
        this.setState({ sel: x.id, tab: "resumo", sheet: "student" }),
    };
  });
  const cdsById = new Map(cdStuSrc.map((x, i) => [x.id, cdStuRows[i]]));
  const cdsP =
    cdC && cdTIds.length
      ? this.remotePager(
          "cds",
          "/students",
          {
            class_id: cdTurma === "all" ? cdTIds : [cdTurma],
            sort: this.sortParam(
              "cds",
              { name: "name", turma: "class", phone: "phone", st: "status" },
              "name",
            ),
          },
          (item) => cdsById.get(item.id),
        )
      : this.pager("cds", []);
  const cdsHd = {
    name: this.hd("cds", "name", "Estudante", "name"),
    turma: this.hd("cds", "turma", "Turma", "name"),
    phone: this.hd("cds", "phone", "Telefone", "name"),
    st: this.hd("cds", "st", "Estado", "name"),
  };
  const tdEdit = () => {
    const [startTime = "", endTime = ""] = String(tdT.time || "").split(
      /\s*[–-]\s*/u,
    );
    const days = String(tdT.days || "")
      .split("·")
      .map((day) => day.trim())
      .filter(Boolean);
    this.setState({
      tdRoster: null,
      turmaOpen: true,
      turmaForm: {
        id: tdT.id,
        centre: curS,
        course: tdT.course,
        name: tdT.name || "",
        profId: tdT.profId || "",
        room: tdT.room || "",
        startTime,
        endTime,
        sd: tdT.sd || "",
        ed: tdT.ed || "",
      },
      tDays: Object.fromEntries(days.map((day) => [day, true])),
    });
  };
  // The class page: students, attendance, grades and certificates.
  const cw = tdT
    ? classWorkspaceView.call(this, {
        D,
        S,
        cls: tdT,
        status: tSt(tdT),
        statusLabel: {
          label: TST[tSt(tdT)][0],
          bg: TST[tSt(tdT)][1],
          fg: TST[tSt(tdT)][2],
        },
        period: fd(tdT.sd) + " – " + fd(tdT.ed),
        classes: (isProf ? myT : D.turmas).filter((t) => !S.cancelledT[t.id]),
        perms,
        openPlan: openTests,
        edit: () => tdEdit(),
        cancel: () => this.setState({ tCancel: tdT.id }),
      })
    : null;
  return {
    isCourses: S.screen === "courses" && !cdC && !tdT,
    isCourseDetail: S.screen === "courses" && !!cdC && !tdT,
    isClassPage: S.screen === "courses" && !!tdT,
    cw,
    hasCourseCards: courseCards.length > 0,
    canManageClasses: !!perms?.manage,
    courseCards,
    cd,
    cdStats,
    cdTabs,
    cdTurmaRows,
    cdTurmaChips,
    cdStuRows: cdsP.rows,
    cdsPg: cdsP.pg,
    cdtPg: cdtP.pg,
    cdtHd,
    cdsHd,
    cdIsTurmas: cdTab === "turmas",
    cdIsAlunos: cdTab === "alunos",
    cdIsTestes: cdTab === "testes",
    cdTestRows,
    cdNoTests: !cdTestN,
    cdTestSub: cdPlan
      ? planSummary(cdPlan) + " · nota final de 0 a 20 valores"
      : "",
    cdCanEditPlan: !!perms?.manage,
    openTEdit: () => openTests(cdC),
    cdNoTurmas: !cdTAll.length,
    cdNoStu: !cdStuRows.length,
    cdShowNewTurma: cdTab === "turmas" && !!perms?.manage,
    editCourse: () => openCatalog("course", cdC.id),
    turmaRows: turmaRowsNew,
    turPg: turP.pg,
    turHd,
    tfStatus,
    tfOwn: hasOwnT
      ? {
          on: onlyOwnT,
          onClick: () => this.setState({ tfOwn: !onlyOwnT }),
        }
      : null,
    tfYears: YEARS.map(String),
    tfFrom: yFrom,
    tfTo: yTo,
    tfCount: tFilt.length + (tFilt.length === 1 ? " turma" : " turmas"),
    tfEmpty: !tFilt.length,
    tfHasFilter: onlyOwnT || tfSt !== "all" || yFrom !== "all" || yTo !== "all",
    // The class opens as a page (cw); the older summary dialog stays closed.
    tdOpen: false,
    td,
    tdHasMore: !!td.more,
    tdCanStu: tdLive && tdStu.length > 0,
    tdNoStu: !(tdLive && tdStu.length > 0),
    tdNoStuMsg: !tdT
      ? ""
      : tSt(tdT) === "cancel"
        ? "Turma anulada"
        : tSt(tdT) === "done"
          ? "Turma concluída · " + tdT.n + " alunos no histórico"
          : "Ainda sem estudantes inscritos",
    tdGoStu: () =>
      this.go("students", {
        stuTurma: tdT.id,
        stuYear: "all",
        tDetail: null,
      }),
    tdRoster,
    tdInfo: !tdRoster,
    tdRosterRows,
    tdRosterEmpty: !tdRosterRows.length,
    tdRosterCount:
      tdStu.length + (tdStu.length === 1 ? " estudante" : " estudantes"),
    tdViewTurma: () => this.setState({ tdRoster: tdT.id }),
    tdBack: () => this.setState({ tdRoster: null }),
    tdCanEdit: !!perms?.manage && tdLive,
    tdEdit,
    tdCancel: () => this.setState({ tCancel: tdT.id }),
    newTurma: (this._openTurmaForm = () =>
      this.setState({
        turmaOpen: true,
        turmaForm: {
          centre: curS,
          course: D.courses.some((course) => course.id === cdC?.id)
            ? cdC.id
            : D.courses[0]?.id || "",
          name: "",
          profId: availableProfessors[0]?.id || "",
          room: D.rooms?.[0]?.name || "",
          startTime: "07:00",
          endTime: "08:10",
          sd: "",
          ed: "",
        },
        tDays: { Seg: true, Ter: true, Qua: true, Qui: true, Sex: true },
      })),
    saveTurma: () => {
      const form = this.state.turmaForm;
      if (!form || form.centre !== curS) return;
      const editing = form.id
        ? D.turmas.find((turma) => turma.id === form.id)
        : null;
      if (form.id && !editing) {
        this.say("A turma já não está disponível para edição");
        return;
      }
      const enrolled = editing
        ? Math.max(
            editing.n || 0,
            D.students.filter((x) => x.turmas.includes(editing.id)).length,
          )
        : 0;
      const capacity =
        D.rooms?.find((room) => room.name === form.room)?.capacity || 0;
      const error = firstError(
        D.courses.some((course) => course.id === form.course)
          ? ""
          : "Seleccione um curso válido",
        editing && enrolled && form.course !== editing.course
          ? "Não é possível alterar o curso de uma turma com estudantes inscritos"
          : "",
        textError("Nível / nome", form.name, IR.className),
        availableProfessors.some((user) => user.id === form.profId) ||
          (editing && form.profId === editing.profId)
          ? ""
          : "Seleccione um professor válido",
        capacity ? "" : "Seleccione uma sala com capacidade definida",
        editing && capacity < enrolled
          ? "A sala seleccionada tem " +
              capacity +
              " lugares, mas a turma tem " +
              enrolled +
              " estudantes inscritos"
          : "",
        /^([01]\d|2[0-3]):[0-5]\d$/u.test(form.startTime) &&
          /^([01]\d|2[0-3]):[0-5]\d$/u.test(form.endTime) &&
          form.endTime > form.startTime
          ? ""
          : "Indique um horário válido",
        Object.values(this.state.tDays).some(Boolean)
          ? ""
          : "Seleccione pelo menos um dia da semana",
        dateError("Data de início", form.sd, { required: true }),
        dateError("Data de fim", form.ed, { required: true }),
        form.sd && form.ed && form.ed < form.sd
          ? "A data de fim deve ser posterior à data de início"
          : "",
      );
      if (error) {
        this.say(error);
        return;
      }
      const fields = {
        course: form.course,
        name: form.name.trim(),
        prof:
          availableProfessors.find((user) => user.id === form.profId)?.name ||
          editing?.prof,
        profId: form.profId,
        room: form.room,
        time: form.startTime + "–" + form.endTime,
        days: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]
          .filter((day) => this.state.tDays[day])
          .join(" · "),
        cap: capacity,
        sd: form.sd,
        ed: form.ed,
        start: form.sd.slice(8) + " " + MES[+form.sd.slice(5, 7) - 1],
        end: form.ed.slice(8) + " " + MES[+form.ed.slice(5, 7) - 1],
      };
      if (editing) {
        Object.assign(editing, fields);
        this.setState({ turmaOpen: false, turmaForm: null });
        this.say("Turma actualizada · horário publicado");
        return;
      }
      D.turmas.push({
        id: "t" + crypto.randomUUID().replace(/-/g, "").slice(0, 16),
        ...fields,
        n: 0,
      });
      this.setState({ turmaOpen: false, turmaForm: null });
      this.say("Turma criada · horário publicado");
    },
  };
}
