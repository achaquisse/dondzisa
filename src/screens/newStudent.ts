import { ADULT_AGE, LIMITS, ageOn, localTodayIso } from "../data/inputRules.ts";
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
  const FORM_MAX = {
    first: LIMITS.studentNamePart,
    last: LIMITS.studentNamePart,
    gender: 9,
    birth: 10,
    bi: LIMITS.identityDocument,
    biValid: 10,
    birthplace: LIMITS.centreCity,
    phone: LIMITS.studentPhone,
    email: LIMITS.studentEmail,
    address: LIMITS.studentAddress,
    gName: LIMITS.userName,
    gRel: 40,
    gPhone: LIMITS.studentPhone,
  };
  const FORM_TYPE = { phone: "tel", gPhone: "tel", email: "email" };
  // Contact fields show where the centre will reach the student.
  const FORM_ICON = { phone: "whatsapp", gPhone: "whatsapp", email: "mail" };
  const mkF = (key, label, ph) => {
    const o = S.ocr === 2 && ocrKeys.includes(key);
    return {
      label,
      ph,
      max: FORM_MAX[key],
      type: FORM_TYPE[key] || "text",
      icon: FORM_ICON[key] || "",
      value: F[key] || "",
      ocr: o,
      bg: o ? "#FFF8E8" : "#F7F4F5",
      bd: o ? "#F5D27A" : "#ECE7E8",
      onChange: (e) => {
        const v = e.target.value;
        this.setState((st) => ({ form: { ...st.form, [key]: v } }));
      },
    };
  };
  const fPersonal = [
    ["first", "Nomes", "Ex.: Ana Maria"],
    ["last", "Apelido", "Ex.: Macamo"],
    ["gender", "Género", "Feminino / Masculino"],
    ["birth", "Data de nascimento", "dd/mm/aaaa"],
    ["bi", "Nº do BI", "000000000000A"],
    ["biValid", "Validade do BI", "dd/mm/aaaa"],
    ["birthplace", "Naturalidade", "Cidade, Província"],
  ].map(([key, label, placeholder]) => mkF(key, label, placeholder));
  const fContact = [
      ["phone", "Telefone", "84 000 0000"],
      ["email", "Email", "nome@email.com"],
    ].map(([key, label, placeholder]) => mkF(key, label, placeholder)),
    fAddr = mkF("address", "Morada", "");
  const fp = {};
  fPersonal.forEach((f, i) => {
    fp[["first", "last", "gender", "birth", "bi", "biValid", "birthplace"][i]] =
      f;
  });
  const NAT: Array<[string, string[]]> = [
    ["Maputo Cidade", ["Maputo"]],
    [
      "Maputo Província",
      ["Matola", "Boane", "Marracuene", "Namaacha", "Manhiça"],
    ],
    ["Gaza", ["Xai-Xai", "Chókwè", "Chibuto"]],
    ["Inhambane", ["Inhambane", "Maxixe", "Vilankulo"]],
    ["Sofala", ["Beira", "Dondo", "Nhamatanda"]],
    ["Manica", ["Chimoio", "Manica", "Gondola"]],
    ["Tete", ["Tete", "Moatize"]],
    ["Zambézia", ["Quelimane", "Mocuba", "Gurúè"]],
    ["Nampula", ["Nampula", "Nacala", "Angoche", "Ilha de Moçambique"]],
    ["Niassa", ["Lichinga", "Cuamba"]],
    ["Cabo Delgado", ["Pemba", "Montepuez"]],
  ];
  const natGroups = NAT.map(([prov, cs]) => ({
    prov,
    cities: cs.map((c) => ({
      v: c + ", " + prov.replace(" Cidade", "").replace(" Província", ""),
      label: c,
    })),
  }));
  // Age from the date of birth: the guardian is asked only for minors.
  const bAge = ageOn(F.birth, localTodayIso());
  const fGuard = [
    ["gName", "Nome do encarregado", "Nome completo"],
    ["gRel", "Parentesco", "Mãe, pai, tio…"],
    ["gPhone", "Telefone do encarregado", "84 000 0000"],
  ].map(([key, label, placeholder]) => mkF(key, label, placeholder));
  const minor = bAge !== null && bAge < ADULT_AGE;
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
  const existing = S.wzMode === "existing";
  const renewStudent = existing
    ? D.students.find((x) => x.id === S.renewSid)
    : null;
  const year = this.enrolYear();
  // Only classes that run in the enrolment year (see Logic.wizardTurmas).
  const newTurmas = this.wizardTurmas().map(mkT(S.newTurma, "newTurma"));
  const nt = this.wizardTurma();
  // The first month of tuition of the chosen class is paid with a new
  // student's enrolment; renewals pay only the enrolment fee today.
  const firstTuition =
    !existing && nt
      ? this.firstTuition({ id: "new", turmas: [], years: [year] }, nt)
      : null;
  const withTuition = !!firstTuition;
  // Renewing a year whose fee was kept when it was cancelled: nothing to pay.
  const feeKept = !!renewStudent && this.enrolmentFeeKept(renewStudent, year);
  const feeDue = feeKept ? 0 : this.enrolmentFee();
  // A new student who is already registered (same BI, or name and birth).
  const dup = existing ? null : this.duplicateStudent(F);
  const dupEnrolled = !!dup && isEnrolledFor(dup, year);
  const ntFee = firstTuition ? (firstTuition.gross ?? firstTuition.amt) : 0;
  const newScope = withTuition ? S.ed?.scope || "both" : "fee";
  const newScopeGross =
    (newScope !== "tuition" ? feeDue : 0) + (newScope !== "fee" ? ntFee : 0);
  const newDiscount = this.readDiscount("ed", newScopeGross);
  const enrollTurmas = D.turmas
    .filter((t) => !s.turmas.includes(t.id) && !S.cancelledT[t.id])
    .map(mkT(S.enrollSel, "enrollSel"));
  return {
    fp,
    fAddr,
    natGroups,
    ageHas: bAge !== null && bAge >= 0,
    ageL:
      bAge === null
        ? ""
        : bAge + " anos" + (bAge < 18 ? " · menor, exige encarregado" : ""),
    ageFg: bAge !== null && bAge < 18 ? "#8A4B00" : "#6E6668",
    enrollTurmas,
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
    guardNote: minor
      ? "· obrigatório — estudante menor de idade (" + bAge + " anos)"
      : "· obrigatório para menores de 18 anos",
    newTurmas,
    newTurmasEmpty: newTurmas.length === 0,
    newTurmasEmptyL:
      "Não há turmas em funcionamento em " +
      year +
      ". Pode matricular o estudante sem turma e inscrevê-lo mais tarde a partir do perfil.",
    newTurmasYearL: "Turmas em funcionamento em " + year,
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
    newFirstFee: withTuition ? fmt(ntFee) : "—",
    newTotal: fmt(feeDue + ntFee - newDiscount.amt),
    newTotalHint: [
      "Taxa de matrícula " + year + (feeKept ? " (já paga)" : ""),
      withTuition
        ? "1ª propina (" +
          firstTuition.item.replace(/^Propina de /, "") +
          ") " +
          fmt(ntFee)
        : "",
      newDiscount.amt > 0 ? "desconto −" + fmt(newDiscount.amt) : "",
    ]
      .filter(Boolean)
      .join(" · "),
    newGrossTotal: fmt(feeDue + ntFee),
    newHasDiscount: newDiscount.amt > 0,
    newDiscountL: "−" + fmt(newDiscount.amt),
    newDisc: this.discountEditor("ed", newScopeGross),
    newDiscScopesShow: withTuition,
    newDiscScopes: [
      ["both", "Taxa e 1ª propina"],
      ["fee", "Só a taxa de inscrição"],
      ["tuition", "Só a 1ª propina"],
    ].map(([id, label]) => ({
      id,
      label,
      on: newScope === id,
      pick: () =>
        this.setState((st) => ({ ed: { ...(st.ed || {}), scope: id } })),
    })),
  };
}
