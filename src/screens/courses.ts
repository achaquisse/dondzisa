import {
  INPUT_RULES as IR,
  dateError,
  firstError,
  numberError,
  textError,
} from "../data/inputRules.ts";
import type { Logic } from "../logic.ts";
import { testsOf } from "./courseTests.ts";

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
  } = ctx;

  // courses
  const courseCards = D.courses.map((c) => {
    const ts = D.turmas.filter((t) => t.course === c.id);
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
  const NOW = "2026-10-01",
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
    ...new Set(allT.flatMap((t) => [+t.sd.slice(0, 4), +t.ed.slice(0, 4)])),
  ].sort((a, b) => b - a);
  const tfSt = S.tfSt || "all",
    yFrom = S.tfFrom || "all",
    yTo = S.tfTo || "all";
  const lo = yFrom === "all" ? "0000" : yFrom + "-01-01",
    hi = yTo === "all" ? "9999" : yTo + "-12-31";
  const tFilt = allT
    .filter(
      (t) =>
        (tfSt === "all" ||
          (tfSt === "active" ? tRank(t) === 0 : tSt(t) === tfSt)) &&
        t.sd <= hi &&
        t.ed >= lo,
    )
    .sort(tSort);
  const tfStatus = [
    ["all", "Todas", allT.length],
    ["active", "Activas", allT.filter((t) => tRank(t) === 0).length],
    ["done", "Concluídas", allT.filter((t) => tSt(t) === "done").length],
    ["cancel", "Anuladas", allT.filter((t) => tSt(t) === "cancel").length],
  ]
    .filter((x) => x[0] !== "cancel" || x[2] || tfSt === "cancel")
    .map(([id, label, n]) => ({
      label,
      n,
      onClick: () => this.setState({ tfSt: id }),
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
        teacher_id: teacherParam,
        sort: this.sortParam("tur", TSORT, "def") || "+status,-start_date",
      },
      (item) => tById.get(item.id),
    ),
    turHd = turHdF("tur");
  const turmaRowsNew = turP.rows.map((t) => ({
    ...tRow(t),
    onOpen: () => this.setState({ tDetail: t.id }),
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

  const cdC = S.courseSel && this.course(S.courseSel);
  const cdT = cdC ? D.turmas.filter((t) => t.course === cdC.id) : [],
    cdTAll = cdC ? allT.filter((t) => t.course === cdC.id).sort(tSort) : [],
    cdTIds = cdT.map((t) => t.id);
  const cdS = D.students.filter((x) =>
    x.turmas.some((id) => cdTIds.includes(id)),
  );
  const cdTab = S.cdTab || "turmas",
    cdTurma = S.cdTurma || "all";
  const TTYPES = [
    "Teste escrito",
    "Teste oral",
    "Mini-teste",
    "Trabalho",
    "Trabalho prático",
    "Simulado de exame",
    "Exame final",
  ];
  const cdTests = cdC ? testsOf(cdC) : [],
    cdTestN = cdTests.reduce((a, t) => a + t.qty, 0);
  const cdTestRows = cdTests.map((t) => ({
    type: t.type,
    qty: t.qty + (t.qty === 1 ? " teste" : " testes"),
    peso: t.peso + "%",
    pct: t.peso + "%",
    each:
      t.qty > 1
        ? Math.round((t.peso / t.qty) * 10) / 10 + "% cada"
        : "Avaliação única",
  }));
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
    onClick: () =>
      tSt(t) === "cancel"
        ? this.say("Turma anulada")
        : tSt(t) === "done"
          ? this.say("Turma concluída · " + t.n + " alunos no histórico")
          : this.setState({ cdTab: "alunos", cdTurma: t.id }),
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
  const te = S.tEdit || [],
    teTotal = te.reduce((a, r) => a + (Number(r.peso) || 0), 0);
  const teUpd = (i, patch) =>
    this.setState((st) => ({
      tEdit: st.tEdit.map((r, j) => (j === i ? { ...r, ...patch } : r)),
    }));
  const teRows = te.map((r, i) => ({
    type: r.type,
    qty: r.qty,
    peso: r.peso,
    types: TTYPES.map((o) => ({ o })),
    onType: (e) => teUpd(i, { type: e.target.value }),
    onPeso: (e) =>
      teUpd(i, { peso: e.target.value.replace(/[^0-9]/g, "").slice(0, 3) }),
    dec: () => teUpd(i, { qty: Math.max(1, r.qty - 1) }),
    inc: () => teUpd(i, { qty: Math.min(10, r.qty + 1) }),
    decOp: r.qty <= 1 ? ".35" : "1",
    remove: () =>
      this.setState((st) => ({ tEdit: st.tEdit.filter((_, j) => j !== i) })),
  }));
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
  return {
    isCourses: S.screen === "courses" && !(cdC && !isProf),
    isCourseDetail: S.screen === "courses" && !!cdC && !isProf,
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
    cdNoTests: !cdTests.length,
    cdTestSub:
      cdTestN +
      (cdTestN === 1 ? " avaliação" : " avaliações") +
      " por turma · nota final de 0 a 20 valores",
    openTEdit: () => openTests(cdC),
    teRows,
    addTRow: () =>
      this.setState((st) => ({
        tEdit: [
          ...st.tEdit,
          {
            type:
              TTYPES.find((o) => !st.tEdit.some((r) => r.type === o)) ||
              "Teste escrito",
            qty: 1,
            peso: "",
          },
        ],
      })),
    teTotal: teTotal + "%",
    teOk: teTotal === 100,
    teBad: teTotal !== 100,
    teMsg:
      teTotal > 100
        ? "Excede 100% em " + (teTotal - 100) + "%"
        : "Faltam " + (100 - teTotal) + "% para 100%",
    teCount: te.reduce((a, r) => a + r.qty, 0) + " avaliações por turma",
    saveTEdit: () => {
      if (!te.length) {
        this.say("Adicione pelo menos um tipo de teste");
        return;
      }
      const weightError = firstError(
        ...te.map((r) => numberError("Peso", r.peso, IR.weight)),
      );
      if (weightError) {
        this.say(weightError);
        return;
      }
      if (teTotal !== 100) {
        this.say("Os pesos devem somar 100%");
        return;
      }
      const course = D.courses.find((c) => c.id === S.tEditFor) || cdC;
      if (!course) return;
      course.tests = te.map((r) => ({
        type: r.type,
        qty: r.qty,
        peso: Number(r.peso),
      }));
      this.setState({ tEdit: null, tEditFor: null });
      this.say("Plano de avaliação actualizado");
    },
    tEditCourse:
      (D.courses.find((c) => c.id === S.tEditFor) || cdC)?.name || "",
    cdNoTurmas: !cdTAll.length,
    cdNoStu: !cdStuRows.length,
    cdShowNewTurma: cdTab === "turmas" && !isProf,
    editCourse: () => openCatalog("course", cdC.id),
    turmaRows: turmaRowsNew,
    turPg: turP.pg,
    turHd,
    tfStatus,
    tfYears: YEARS.map(String),
    tfFrom: yFrom,
    tfTo: yTo,
    tfCount: tFilt.length + (tFilt.length === 1 ? " turma" : " turmas"),
    tfEmpty: !tFilt.length,
    tfHasFilter: tfSt !== "all" || yFrom !== "all" || yTo !== "all",
    tdOpen: !!tdT,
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
    tdGoCourse: () => {
      this.setState({
        tDetail: null,
        courseSel: tdT.course,
        cdTab: "turmas",
        cdTurma: "all",
      });
      window.scrollTo(0, 0);
    },
    tdCancel: () => this.setState({ tDetail: null, tCancel: tdT.id }),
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
      const error = firstError(
        D.courses.some((course) => course.id === form.course)
          ? ""
          : "Seleccione um curso válido",
        textError("Nível / nome", form.name, IR.className),
        availableProfessors.some((user) => user.id === form.profId)
          ? ""
          : "Seleccione um professor válido",
        D.rooms?.some((room) => room.name === form.room && room.capacity)
          ? ""
          : "Seleccione uma sala com capacidade definida",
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
      D.turmas.push({
        id: "t" + crypto.randomUUID().replace(/-/g, "").slice(0, 16),
        course: form.course,
        name: form.name.trim(),
        prof: availableProfessors.find((user) => user.id === form.profId).name,
        profId: form.profId,
        room: form.room,
        time: form.startTime + "–" + form.endTime,
        days: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]
          .filter((day) => this.state.tDays[day])
          .join(" · "),
        cap: D.rooms.find((room) => room.name === form.room).capacity,
        n: 0,
        sd: form.sd,
        ed: form.ed,
        start: form.sd.slice(8) + " " + MES[+form.sd.slice(5, 7) - 1],
        end: form.ed.slice(8) + " " + MES[+form.ed.slice(5, 7) - 1],
      });
      this.setState({ turmaOpen: false, turmaForm: null });
      this.say("Turma criada · horário publicado");
    },
  };
}
