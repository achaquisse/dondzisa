import {
  NATURALITY_GROUPS,
  STUDENT_CONTACT_KEYS,
  STUDENT_GUARDIAN_KEYS,
  STUDENT_PERSONAL_KEYS,
  studentAge,
  studentField,
} from "./studentFields.ts";
import { documentSides } from "../data/documentScan.ts";
import { isEnrolledFor, isoDayLabel } from "../data/enrolmentYears.ts";
import type { Logic } from "../logic.ts";

/**
 * New-student wizard (document capture, personal data, classes, discount)
 * and the enrolment dialog of an existing student.
 *
 * Called by Logic.renderVals only while this part of the app is visible;
 * `ctx` carries the shared values it reads from the base view model.
 */
export function newStudentView(this: Logic, ctx: Record<string, any>) {
  const { D, S, fmt, s } = ctx;

  // new student
  const F = S.form,
    ocrKeys = S.ocrKeys || [];
  const mkF = (key) => {
    const o = S.ocr === 2 && ocrKeys.includes(key);
    return {
      ...studentField(key, F[key], (e) => {
        const v = e.target.value;
        this.setState((st) => ({ form: { ...st.form, [key]: v } }));
      }),
      ocr: o,
      bg: o ? "#FFF8E8" : "#F7F4F5",
      bd: o ? "#F5D27A" : "#ECE7E8",
    };
  };
  const fPersonal = STUDENT_PERSONAL_KEYS.map(mkF);
  const fContact = STUDENT_CONTACT_KEYS.map(mkF),
    fAddr = mkF("address");
  const fp = {};
  fPersonal.forEach((f) => {
    fp[f.key] = f;
  });
  const natGroups = NATURALITY_GROUPS;
  const bornAge = studentAge(F.birth);
  const fGuard = STUDENT_GUARDIAN_KEYS.map(mkF);
  const minor = bornAge.minor;
  const DT = {
    bi: ["Bilhete de Identidade", "badge", "Frente e verso", true, "BI"],
    carta: [
      "Carta de Condução",
      "directions_car",
      "Frente e verso",
      true,
      "carta",
    ],
    eleitor: [
      "Cartão de Eleitor",
      "how_to_vote",
      "Apenas frente",
      false,
      "cartão",
    ],
    outro: [
      "Outro documento",
      "description",
      "Passaporte, DIRE…",
      false,
      "documento",
    ],
  };
  const dtk = S.docType || "bi",
    dt = DT[dtk],
    sides = documentSides(dtk),
    two = sides.length > 1,
    cap = S.cap || {};
  const allCap = sides.every((s) => cap[s]);
  const nextSide = sides.find((s) => !cap[s]);
  const resetCap = (extra) => {
    clearInterval(this._ocr);
    this._scan = null;
    this.setState({
      cap: {},
      side: "front",
      ocr: 0,
      ocrPct: 0,
      ocrErr: "",
      ocrKeys: [],
      ...extra,
    });
  };
  const docTypes = Object.keys(DT).map((k) => ({
    key: k,
    label: DT[k][0],
    sub: DT[k][2],
  }));
  const sideName = (s) =>
    two ? (s === "front" ? "Frente" : "Verso") : "Documento";
  // An image file dropped on a capture slot (desktop front desks).
  const dropImage = (target, e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file) this.captureImage(target, { target: { files: [file] } });
  };
  const capSides = sides.map((s, i) => {
    const img = cap[s] || "",
      active = !img && s === nextSide,
      next = img ? sides.find((x) => x !== s && !cap[x]) : undefined;
    return {
      key: s,
      badge: two
        ? sideName(s).toUpperCase() + " · " + (i + 1) + " DE " + sides.length
        : "DOCUMENTO",
      icon: s === "back" ? "flip" : dt[1],
      hint: active ? "Toque para fotografar" : "Fotografar depois",
      hasImg: !!img,
      noImg: !img,
      bgImg: img ? 'url("' + img + '")' : "none",
      bd: img
        ? S.ocr === 2
          ? "#BFE3CD"
          : "#E7E1E2"
        : active
          ? "#D9123F"
          : "#DDD5D7",
      bg: active ? "#FFF5F7" : "#FBF9F9",
      ic: active ? "#D9123F" : "#A39A9D",
      scanning: !!img && S.ocr === 1,
      read: !!img && S.ocr === 2,
      onFile: (e) => this.captureImage(s, e),
      onCam: () => this.setState({ camOpen: { target: s } }),
      onDrop: (e) => dropImage(s, e),
      hasNext: !!next,
      nextLabel: next === "back" ? "Fotografar verso" : "Fotografar frente",
      onNextFile: (e) => next && this.captureImage(next, e),
    };
  });
  const photo = S.photo || "";
  const mkT = (selId, set) => (t) => {
    const c = this.course(t.course),
      on = selId === t.id,
      cap = Math.max(0, +t.cap || 0),
      n = Math.max(0, +t.n || 0),
      full = cap > 0 && n >= cap,
      from = isoDayLabel(t.sd),
      to = isoDayLabel(t.ed);
    return {
      id: t.id,
      name: t.name,
      start5: t.time.slice(0, 5),
      days: t.days,
      prof: t.prof,
      price: fmt(c.price) + "/mês",
      free: !full
        ? cap - n + (cap - n === 1 ? " vaga" : " vagas")
        : "Turma cheia",
      // Period of the class and its occupancy (enrolled / capacity).
      period:
        from && to ? from + " – " + to : from || to || "Datas por definir",
      enrolled: n + "/" + cap + " inscritos",
      fillPct: cap ? Math.min(100, Math.round((n / cap) * 100)) + "%" : "0%",
      fillBg: full ? "#B50F35" : n / (cap || 1) >= 0.8 ? "#C77700" : "#1E6B43",
      full,
      bg: full ? "#FAF8F8" : on ? "#FDECEF" : "#fff",
      bd: on ? "#D9123F" : "#ECE7E8",
      // A full class cannot be chosen (it can still be unselected).
      onClick: () => {
        if (full && !on) {
          this.say(t.name + " está cheia (" + n + "/" + cap + ")");
          return;
        }
        this.setState({ [set]: on && set === "newTurma" ? "" : t.id });
      },
    };
  };
  // Existing students (renewal) are offered only classes they are not in.
  // A class enrolment from the profile ("class") reuses the existing-student
  // flow with a fixed student and no enrolment fee.
  const classOnly = S.wzMode === "class";
  const existing = S.wzMode === "existing" || classOnly;
  const renewStudent = existing
    ? D.students.find((x) => x.id === S.renewSid)
    : null;
  const year = this.enrolYear();
  // Only classes that run in the enrolment year (see Logic.wizardTurmas).
  const newTurmas = this.wizardTurmas().map(mkT(S.newTurma, "newTurma"));
  const nt = this.wizardTurma();
  // Every month of the chosen class is charged from the enrolment on; the
  // months picked on the review step are paid with the enrolment.
  const tui = nt
    ? this.wizardTuitions(
        existing ? renewStudent : { id: "new", turmas: [], years: [year] },
        nt,
      )
    : { all: [], paid: [] };
  const withTuition = tui.paid.length > 0;
  // Renewing a year whose fee was kept when it was cancelled: nothing to pay.
  const feeKept =
    !classOnly && !!renewStudent && this.enrolmentFeeKept(renewStudent, year);
  const feeDue = feeKept || classOnly ? 0 : this.enrolmentFee();
  // A new student who is already registered (same BI, or name and birth).
  const dup = existing ? null : this.duplicateStudent(F);
  const dupEnrolled = !!dup && isEnrolledFor(dup, year);
  const tuiGross = (c) => c.gross ?? c.amt ?? 0;
  const ntFee = tui.paid.reduce((n, c) => n + tuiGross(c), 0);
  const tuiMonth = (c) => String(c.item).replace(/^Mensalidade de /, "");
  const tuiSpan = !withTuition
    ? ""
    : tui.paid.length === 1
      ? tuiMonth(tui.paid[0])
      : tuiMonth(tui.paid[0]) + " – " + tuiMonth(tui.paid[tui.paid.length - 1]);
  const tuiPaidL =
    tui.paid.length === 1 ? "1 mensalidade" : tui.paid.length + " mensalidades";
  const setTuiN = (n) => nt && this.setState({ wzTui: { turma: nt.id, n } });
  const newScope = !withTuition
    ? "fee"
    : feeKept || classOnly
      ? "tuition"
      : S.ed?.scope || "both";
  const newScopeGross =
    (newScope !== "tuition" ? feeDue : 0) + (newScope !== "fee" ? ntFee : 0);
  const newDiscount = this.readDiscount("ed", newScopeGross);
  return {
    fp,
    fAddr,
    natGroups,
    ageHas: bornAge.has,
    ageL: bornAge.label,
    ageFg: bornAge.fg,
    ocrSummary:
      ocrKeys.length +
      (ocrKeys.length === 1 ? " campo preenchido" : " campos preenchidos") +
      " por OCR · confiança " +
      (S.ocrConf || 0) +
      "%",
    docName: dt[0],
    redoDoc: () => resetCap({}),
    docTypeVal: dtk,
    onDocType: (e) => {
      const v = e.target.value;
      if (v !== dtk) resetCap({ docType: v });
    },
    docTypes,
    capSides,
    capTwo: two,
    capHint: allCap
      ? S.ocr === 2
        ? "Documento lido · confirme os dados no passo seguinte"
        : S.ocr === 1
          ? "A ler o documento…"
          : "Fotografias prontas para leitura"
      : two
        ? "Toque " +
          (nextSide === "back" ? "no verso" : "na frente") +
          " para fotografar · boa luz, sem reflexos"
        : "Toque no documento para fotografar · boa luz, sem reflexos",
    camAvailable:
      typeof navigator !== "undefined" &&
      !!navigator.mediaDevices?.getUserMedia,
    openPhotoCam: () => this.setState({ camOpen: { target: "photo" } }),
    onPhotoDrop: (e) => dropImage("photo", e),
    onDragOver: (e) => e.preventDefault(),
    docProgress: sides.filter((x) => cap[x]).length + " de " + sides.length,
    docStatus:
      S.ocr === 2
        ? "Lido"
        : S.ocr === 1
          ? "A ler…"
          : allCap
            ? "Fotografado"
            : sides.some((x) => cap[x])
              ? "Em curso"
              : "Em falta",
    docStatusOk: allCap,
    photoStatus: photo ? "Capturada" : "Em falta",
    phHas: !!photo,
    phNone: !photo,
    phImg: photo ? 'url("' + photo + '")' : "none",
    fPersonal,
    fContact,
    fGuard,
    guardShow: minor,
    guardBg: minor ? "#FFF8E8" : "#FBF8F8",
    guardNote: bornAge.guardNote,
    newTurmas,
    newTurmasEmpty: newTurmas.length === 0,
    newTurmasEmptyL: classOnly
      ? "Não há turmas disponíveis para este estudante: todas as turmas em funcionamento já o têm inscrito ou exigem uma matrícula para um ano em que ele não está matriculado."
      : "Não há turmas em funcionamento em " +
        year +
        ". Pode matricular o estudante sem turma e inscrevê-lo mais tarde a partir do perfil.",
    newTurmasYearL: classOnly
      ? "Turmas disponíveis"
      : "Turmas em funcionamento em " + year,
    newFeeShow: !classOnly,
    newFeeLabel:
      "Taxa de matrícula " + year + (feeKept ? " · já paga (retida)" : ""),
    newFeeDue: fmt(feeDue),
    newFeeKept: feeKept,
    dupHas: !!dup,
    dupText: dup
      ? dupEnrolled
        ? `${dup.name} (${dup.code}) já está registado com estes dados e matriculado em ${year}.`
        : `${dup.name} (${dup.code}) já está registado com estes dados.`
      : "",
    dupCanEnrol: !!dup && !dupEnrolled,
    dupEnrol: () =>
      dup &&
      this.setState({
        wzMode: "existing",
        renewSid: dup.id,
        wz: 1,
        wzDir: "wzNext",
        newTurma: "",
        ed: null,
      }),
    dupOpen: () =>
      dup &&
      this.setState({
        newOpen: false,
        sel: dup.id,
        sheet: "student",
        tab: "resumo",
      }),
    newHasTuition: withTuition,
    newTuiLabel: withTuition ? tuiPaidL + " (" + tuiSpan + ")" : "",
    newFirstFee: withTuition ? fmt(ntFee) : "—",
    newTuiShow: tui.all.length > 0,
    newTuiTitle: nt ? "Mensalidades · " + nt.name : "",
    newTuiCount: tui.paid.length + " de " + tui.all.length + " a pagar hoje",
    newTuiRows: tui.all.map((c, i) => {
      const on = i < tui.paid.length;
      return {
        k: c.k,
        label: tuiMonth(c),
        due: "Vence " + c.due,
        amt: fmt(tuiGross(c)),
        on,
        toggle: () => setTuiN(on ? i : i + 1),
      };
    }),
    newTuiAllOn: tui.paid.length === tui.all.length,
    newTuiNoneOn: tui.paid.length === 0,
    newTuiAll: () => setTuiN(tui.all.length),
    newTuiNone: () => setTuiN(0),
    newTotal: fmt(feeDue + ntFee - newDiscount.amt),
    newTotalHint: [
      classOnly
        ? ""
        : "Taxa de matrícula " + year + (feeKept ? " (já paga)" : ""),
      withTuition ? tuiPaidL + " (" + tuiSpan + ") " + fmt(ntFee) : "",
      newDiscount.amt > 0 ? "desconto −" + fmt(newDiscount.amt) : "",
    ]
      .filter(Boolean)
      .join(" · "),
    newGrossTotal: fmt(feeDue + ntFee),
    newHasDiscount: newDiscount.amt > 0,
    newDiscountL: "−" + fmt(newDiscount.amt),
    newDisc: this.discountEditor("ed", newScopeGross),
    newDiscShow: classOnly ? withTuition : !feeKept || withTuition,
    newDiscScopesShow: withTuition && !feeKept && !classOnly,
    newDiscScopes: [
      ["both", "Taxa e mensalidades"],
      ["fee", "Só a taxa de matrícula"],
      ["tuition", "Só as mensalidades"],
    ].map(([id, label]) => ({
      id,
      label,
      on: newScope === id,
      pick: () =>
        this.setState((st) => ({ ed: { ...(st.ed || {}), scope: id } })),
    })),
  };
}
