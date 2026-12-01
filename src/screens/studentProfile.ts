import { BLANK_TURMA, TODAY_ISO } from "./shared.ts";
import {
  ADULT_AGE,
  ageOn,
  dmyToIso,
  localTodayIso,
  INPUT_RULES as IR,
  LIMITS,
  dateError,
  firstError,
  numberError,
  parseNumber,
  sanitizeGrade,
  studentInfoError,
  textError,
} from "../data/inputRules.ts";
import {
  academicHistoryRows,
  assessmentValues,
  attendanceSessions,
  attendanceSummary,
} from "../data/studentProfileViews.ts";
import { appliedDiscount, discountLabel } from "../data/discounts.ts";
import { dataUrlPayload } from "../data/imageCapture.ts";
import { isoLabel } from "../data/tuition.ts";
import {
  cancelledEnrolmentYears,
  cancelledEnrolments,
  enrolmentFeeKey,
  enrolmentYearOptions,
  studentEnrolmentYears,
} from "../data/enrolmentYears.ts";
import * as studentProfile from "../data/studentProfile.ts";
import type { Logic } from "../logic.ts";

/**
 * Student profile sheet (summary, payments, attendance, grades, documents),
 * its dialogs (actions, photo, edit, document, certificate) and the receipt of
 * one of the student's charges (`rcProfile`).
 *
 * Called by Logic.renderVals only while this part of the app is visible;
 * `ctx` carries the shared values it reads from the base view model.
 */
export function studentProfileView(this: Logic, ctx: Record<string, any>) {
  const { D, S, curTurmaIds, fmt, isProf, s } = ctx;

  const enr = this.enrOf(s);
  // Never enrolled in a class (or only by mistake): "Não matriculado", not a
  // dropout.
  const effSt = enr.every((e) => e.st === "cancelled")
    ? "none"
    : enr.every((e) => e.st !== "active" || !curTurmaIds.has(e.id))
      ? "drop"
      : s.status === "drop"
        ? "ok"
        : s.status;
  const profile =
    S.profileData?.key === `${this.props.centre}:${s.id}` ? S.profileData : {};
  // Minors (by date of birth) have a guardian; adults do not.
  const isMinor = (birth) => {
    const age = ageOn(dmyToIso(birth), localTodayIso());
    return age !== null && age < ADULT_AGE;
  };
  const inf = {
    name: s.name,
    g: s.g === "M" ? "Masculino" : s.g === "F" ? "Feminino" : "",
    bi: s.bi || "",
    birth: s.birth,
    phone: s.phone,
    email: s.email || "",
    addr: s.addr || "",
    gName: s.gName || "",
    gPhone: s.gPhone || "",
    ...((S.info || {})[s.id] || {}),
  };
  const sc = this.chip(effSt),
    sa = this.av(inf.name);
  const by = +String(inf.birth).slice(6);
  const imageUrl = profile.photo
    ? studentProfile.imageDataUrl(profile.photo)
    : "";
  const hasPhoto = !!imageUrl;
  const p = {
    name: inf.name,
    code: s.code,
    ini: this.ini(inf.name),
    avBg: sa[0],
    avFg: sa[1],
    st: sc[0],
    stBg: sc[1],
    stFg: sc[2],
    age: by ? new Date().getFullYear() - by + " anos" : "—",
    imageUrl,
    hasPhoto,
    noPhoto: !hasPhoto,
  };
  const tabDef = [
    ["resumo", "Resumo"],
    ["pagamentos", "Pagamentos"],
    ["presencas", "Presenças"],
    ["avaliacoes", "Avaliações"],
    ["documentos", "Documentos"],
  ].filter((t) => !isProf || t[0] !== "pagamentos");
  const pTabs = tabDef.map(([id, label]) => ({
    label,
    onClick: () => this.setState({ tab: id }),
    fg: S.tab === id ? "#B50F35" : "#6E6668",
    bd: S.tab === id ? "#D9123F" : "transparent",
  }));
  const pInfo = [
    ["Género", inf.g],
    ["Nº do BI", inf.bi],
    ["Data de nascimento", inf.birth],
    ["Telefone", inf.phone],
    ["Email", inf.email || "—"],
    ["Endereço", inf.addr || "—"],
    ...(isMinor(inf.birth)
      ? [
          [
            "Encarregado",
            inf.gName
              ? inf.gName + (inf.gPhone ? " · " + inf.gPhone : "")
              : "Não indicado",
          ],
        ]
      : []),
  ].map(([k, v]) => ({ k, v }));
  const openAct = (type, extra) =>
    this.setState({
      act: { type, sid: s.id, ...extra },
      actReason: "",
      actNote: "",
      actTo: "",
      actRefund: true,
    });
  const ESt = {
    active: ["Activa", "#E6F4EC", "#1E6B43"],
    dropped: ["Desistente", "#FFF0D9", "#8A4B00"],
    cancelled: ["Anulada", "#F3EEEF", "#6E6668"],
  };
  const pEnrol = [...enr]
    .sort((a, b) => (a.st === "active" ? 0 : 1) - (b.st === "active" ? 0 : 1))
    .map((e) => {
      const t = this.turma(e.id),
        c = this.course(t.course),
        on = e.st === "active",
        m = ESt[e.st];
      return {
        name: t.name,
        start5: t.time.slice(0, 5),
        course: c.name,
        time: t.days + " · " + t.time,
        period: [t.sd, t.ed].filter(Boolean).join(" – ") || "—",
        prof: t.prof,
        room: t.room,
        price: fmt(c.price) + c.unit,
        stL: m[0],
        stBg: m[1],
        stFg: m[2],
        fg: on ? "#1F1A1C" : "#8A8083",
        classId: e.id,
        current: curTurmaIds.has(e.id),
        dropped: e.st === "dropped",
        cancelled: e.st === "cancelled",
        date: e.date,
        reason: e.reason || "Sem motivo indicado",
        transferred: !!e.from,
        from: e.from,
        tdate: e.tdate,
        canAct: on && !isProf,
        canRestore: !isProf,
        onTransfer: () => openAct("transfer", { tid: e.id }),
        onDrop: () => openAct("drop", { tid: e.id }),
        onCancel: () => openAct("cancelEnr", { tid: e.id }),
        onRestore: () => {
          this.setState((st) => ({
            enr: {
              ...(st.enr || {}),
              [s.id]: enr.map((x) =>
                x.id === e.id
                  ? { ...x, st: "active", date: "", reason: "" }
                  : x,
              ),
            },
          }));
          this.say("Inscrição reactivada");
        },
      };
    });
  const academic: studentProfile.AcademicHistoryEntry[] =
    profile.academic || [];
  const pHistory = academicHistoryRows(academic);
  // Inscrições: the active enrolments (current classes) first, then the
  // history (finished, transferred, dropped or annulled enrolments and the
  // classes of the academic history) in a muted colour.
  const resultOf = (classId) => {
    const index = academic.findIndex((entry) => entry.class_id === classId);
    return index >= 0 ? pHistory[index].result : "";
  };
  const pEnrolActive = pEnrol.filter(
    (e) => !e.dropped && !e.cancelled && e.current,
  );
  const HSt = {
    dropped: ["Desistente", "#FFF0D9", "#8A4B00"],
    cancelled: ["Anulada", "#ECE7E8", "#6E6668"],
    done: ["Concluída", "#E8EAF0", "#4A5160"],
    transferred: ["Transferida", "#E8EAF0", "#4A5160"],
  };
  const historyRow = (key, name, sub, kind, extra = {}) => ({
    key,
    name,
    sub,
    stL: HSt[kind][0],
    stBg: HSt[kind][1],
    stFg: HSt[kind][2],
    note: "",
    result: "",
    canRestore: false,
    restoreL: "",
    onRestore: () => {},
    ...extra,
  });
  const pEnrolHistory = [
    ...pEnrol
      .filter((e) => !pEnrolActive.includes(e))
      .map((e) =>
        historyRow(
          "enr-" + e.classId,
          e.name + " · " + e.start5,
          e.course + " · " + e.period,
          e.dropped ? "dropped" : e.cancelled ? "cancelled" : "done",
          {
            note: e.dropped
              ? "Desistiu a " + e.date + " · " + e.reason
              : e.cancelled
                ? "Anulada a " + e.date + " · " + e.reason
                : "",
            result: e.dropped || e.cancelled ? "" : resultOf(e.classId),
            canRestore: e.canRestore && (e.dropped || e.cancelled),
            restoreL: e.dropped ? "Reactivar" : "Repor",
            onRestore: e.onRestore,
          },
        ),
      ),
    ...academic
      .filter((entry) => !enr.some((e) => e.id === entry.class_id))
      .map((entry, index) =>
        historyRow(
          "hist-" + entry.class_id + "-" + index,
          entry.class_name || this.turma(entry.class_id).name,
          [
            entry.course_name,
            [entry.start_date, entry.end_date].filter(Boolean).join(" – "),
          ]
            .filter(Boolean)
            .join(" · ") || "—",
          enr.some((e) => e.fromId === entry.class_id)
            ? "transferred"
            : entry.enrollment?.status === "dropped"
              ? "dropped"
              : entry.enrollment?.status === "cancelled"
                ? "cancelled"
                : "done",
          { result: resultOf(entry.class_id) },
        ),
      ),
  ];
  const pEnrolCount =
    pEnrolActive.length +
    (pEnrolActive.length === 1 ? " activa" : " activas") +
    " · " +
    pEnrolHistory.length +
    " no histórico";
  const pCharges = (profile.charges || []).map(
    (charge: studentProfile.TuitionCharge) => {
      const status = S.paid[charge.id]
        ? "paid"
        : S.cancelled[charge.id]
          ? "cancel"
          : charge.status;
      const chip = this.chip(status);
      const receipt = S.payInfo?.[charge.id];
      // The discount is read from local state (it may have just been granted).
      const gross = charge.gross_amount?.amount ?? charge.amount.amount;
      const discount = S.disc?.[charge.id] || null;
      const disc = appliedDiscount(gross, discount);
      // The fine of a late tuition; a paid one keeps the fine paid with it.
      const fine =
        status === "paid"
          ? Number(receipt?.fine) || 0
          : status === "late"
            ? charge.fine_amount?.amount || 0
            : 0;
      const item = {
        k: charge.id,
        item: charge.description,
        amt: gross,
        gross,
        fine,
        due: charge.due_label,
        turma: charge.class_label,
        student: s.name,
      };
      return {
        ...item,
        st: status,
        amtL: fmt(gross - disc + fine),
        hasDisc: disc > 0,
        grossL: fmt(gross),
        discL: disc ? "Desconto " + discountLabel(discount, fmt) : "",
        hasFine: fine > 0,
        fineL: fine ? "Inclui multa de " + fmt(fine) : "",
        fineFromL:
          !fine && charge.fine_from && status !== "paid" && status !== "cancel"
            ? "Multa a partir de " + isoLabel(charge.fine_from)
            : "",
        stL: chip[0],
        stBg: chip[1],
        stFg: chip[2],
        canPay: !isProf && (status === "late" || status === "pending"),
        isPaid: status === "paid" && !!receipt,
        note: S.cancelled[charge.id] || S.unpaid?.[charge.id] || "",
        hasNote: !!(S.cancelled[charge.id] || S.unpaid?.[charge.id]),
        canRestore: !isProf && !!S.cancelled[charge.id],
        onPay: () => this.setState({ payModal: item, pd: null }),
        onWaive: () => openAct("waive", item),
        onCancelPay: () => openAct("cancelPay", item),
        onRestoreCharge: () =>
          this.setState((st) => {
            const cancelled = { ...st.cancelled };
            delete cancelled[charge.id];
            return { cancelled };
          }),
        onReceipt: () =>
          this.setState({
            profileReceipt: {
              ...item,
              ...receipt,
              amt: gross - disc + fine,
              gross,
              disc,
              fine,
              discount: disc ? discount : null,
            },
          }),
      };
    },
  );
  const profileReceipt =
    S.profileReceipt ||
    (S.screen === "students" && S.rcCh && S.payInfo?.[S.rcCh]
      ? {
          ...pCharges.find((charge) => charge.k === S.rcCh),
          ...S.payInfo[S.rcCh],
        }
      : null);
  // Receipt of one of the open student's charges.
  let rcProfile: Record<string, any> | null = null;
  if (profileReceipt) {
    rcProfile = {
      keys: [profileReceipt.k].filter(Boolean),
      sid: s.id,
      info: {
        ref: profileReceipt.ref,
        date: profileReceipt.date,
        no: profileReceipt.no,
        by: profileReceipt.by,
      },
      no: profileReceipt.no || "—",
      amt: fmt(profileReceipt.amt || 0),
      item: profileReceipt.item,
      name: s.name,
      code: s.code,
      phone: s.phone,
      ini: this.ini(s.name),
      avBg: sa[0],
      avFg: sa[1],
      turma: profileReceipt.turma,
      rows: [
        ["Data do pagamento", profileReceipt.date || "—"],
        ["Referência", profileReceipt.ref || "—"],
        ["Vencimento", profileReceipt.due || "—"],
        ["Turma", profileReceipt.turma || "—"],
        ...(profileReceipt.fine
          ? [["Multa por atraso", fmt(profileReceipt.fine)]]
          : []),
        ...(profileReceipt.disc
          ? [
              ["Valor original", fmt(profileReceipt.gross)],
              [
                "Desconto",
                "−" +
                  fmt(profileReceipt.disc) +
                  " · " +
                  discountLabel(profileReceipt.discount, fmt),
              ],
            ]
          : []),
        ["Registado por", profileReceipt.by || "—"],
      ].map(([k, v]) => ({ k, v })),
      onStudent: () =>
        this.setState({
          profileReceipt: null,
          rcCh: null,
          sheet: "student",
          tab: "pagamentos",
        }),
    };
  }
  const avList = academic.map((entry) => ({
    ...entry,
    id: entry.class_id,
    t: {
      ...this.turma(entry.class_id),
      name: entry.class_name || this.turma(entry.class_id).name,
    },
    st:
      entry.enrollment?.status ||
      (entry.end_date && entry.end_date < new Date().toISOString().slice(0, 10)
        ? "done"
        : "active"),
    period:
      [entry.start_date, entry.end_date].filter(Boolean).join(" – ") || "—",
    examDate:
      entry.exam_grade === null ? "Sem exame registado" : "Exame registado",
  }));
  const blankAcademic = {
    id: "",
    t: BLANK_TURMA,
    st: "",
    period: "",
    examDate: "",
    continuous_assessment: {},
    scores: {},
    exam_grade: null,
    average: null,
    final_average: null,
    passed: null,
  };
  const avSelId =
    S.avSel?.sid === s.id && avList.some((entry) => entry.id === S.avSel.id)
      ? S.avSel.id
      : avList[0]?.id;
  const avI = avList.find((entry) => entry.id === avSelId) || blankAcademic;
  const subOf = (entry) =>
    (entry.st === "done" ? "Concluída" : ESt[entry.st]?.[0] || "") +
    " · " +
    entry.period;
  const attendance: studentProfile.AttendanceHistoryEntry[] =
    profile.attendance || [];
  const attendanceClasses = [
    ...new Set([
      ...avList.map((entry) => entry.id),
      ...attendance.map((entry) => entry.class_id),
    ]),
  ];
  const prSelId =
    S.prSel?.sid === s.id && attendanceClasses.includes(S.prSel.id)
      ? S.prSel.id
      : attendanceClasses[0];
  const prI = avList.find((entry) => entry.id === prSelId) || {
    t: this.turma(prSelId),
  };
  const prEnrols = attendanceClasses.map((id) => ({
    name: this.turma(id).name,
    sub: avList.find((entry) => entry.id === id)?.period || "",
    bd: id === prSelId ? "#1F1A1C" : "#EAE4E5",
    onClick: () => this.setState({ prSel: { sid: s.id, id }, prDot: null }),
  }));
  const sessions = attendanceSessions(attendance, prSelId);
  const PCL = {
    P: ["Presente", "#E6F4EC", "#1E6B43"],
    F: ["Falta", "#FDECEF", "#B50F35"],
    A: ["Atraso", "#FFF0D9", "#8A4B00"],
    J: ["Falta justificada", "#EEF0F4", "#4A5160"],
  };
  const prDot = S.prDot != null && S.prDot < sessions.length ? S.prDot : null;
  const prDots = sessions.map((entry) => ({
    s: entry.st,
    date: entry.date,
    title: entry.full + " · " + (PCL[entry.st]?.[0] || entry.st),
    bg: PCL[entry.st]?.[1] || "#F4F2F2",
    fg: PCL[entry.st]?.[2] || "#6E6668",
    ring: prDot === entry.i ? "0 0 0 2px #1F1A1C" : "none",
    edited: false,
    onClick: () => this.setState({ prDot: prDot === entry.i ? null : entry.i }),
  }));
  const attendanceStats = attendanceSummary(sessions);
  const pAttStats = [
    [
      "Taxa de presença",
      attendanceStats.rate === null ? "—" : attendanceStats.rate + "%",
    ],
    ["Presenças", attendanceStats.present],
    ["Faltas", attendanceStats.absent],
    [
      "Atrasos / justificadas",
      attendanceStats.late + " / " + attendanceStats.justified,
    ],
  ].map(([label, val]) => ({ label, val }));
  const prOpts = [];
  const avEnrols = avList.map((entry) => ({
    name: entry.t.name,
    sub: subOf(entry),
    bd: entry.id === avSelId ? "#1F1A1C" : "#EAE4E5",
    onClick: () =>
      this.setState({
        avSel: { sid: s.id, id: entry.id },
        examIn: "",
        exEdit: null,
      }),
  }));
  const cf = (number) => number.toFixed(1).replace(".", ",");
  const evKey = s.id + avI.id;
  const evDefS = avI.continuous_assessment || {};
  const evCur = (S.evals || {})[evKey] || evDefS;
  const numv = (value) => parseFloat(String(value).replace(",", "."));
  const setEv = (key, values) => {
    if (!avI.id) return;
    this.setState((st) => ({
      evals: { ...(st.evals || {}), [evKey]: { ...evCur, [key]: values } },
    }));
  };
  const avCats = [
    ["teste", "Testes escritos", "quiz", 2, "Teste", "t1"],
    ["oral", "Testes orais", "record_voice_over", 2, "Oral", "t2"],
    ["tpc", "Trabalhos de casa", "assignment", 3, "TPC", "tr"],
  ].map(([key, label, icon, max, one, scoreKey]) => {
    const arr = assessmentValues(evCur, String(key), avI.scores?.[scoreKey]);
    const values = arr.map(numv).filter((value) => Number.isFinite(value));
    const avg = values.length
      ? values.reduce((a, b) => a + b, 0) / values.length
      : null;
    return {
      k: key,
      label,
      icon,
      avgN: avg,
      count: arr.length + " de " + max,
      avg: avg === null ? "—" : cf(avg),
      canAdd: !!avI.id && arr.length < Number(max),
      onAdd: () => setEv(key, [...arr, ""]),
      items: arr.map((value, index) => ({
        name: one + " " + (index + 1),
        date: "",
        v: String(value),
        canRemove: arr.length > 0,
        onChange: (event) => {
          const changed = [...arr];
          changed[index] = sanitizeGrade(event.target.value);
          setEv(key, changed);
        },
        onRemove: () =>
          setEv(
            key,
            arr.filter((_, i) => i !== index),
          ),
      })),
    };
  });
  const localAssessments = (S.evals || {})[evKey];
  const averages = avCats.map((category) => category.avgN);
  const freq = localAssessments
    ? averages.every((value) => value !== null)
      ? averages.reduce((a, b) => a + b, 0) / averages.length
      : null
    : avI.average;
  const exKey = s.id + avI.id;
  const scores: studentProfile.AcademicScores = avI.scores;
  const storedExam = (S.exam || {})[exKey] ?? scores?.ex ?? avI.exam_grade;
  const parsedExam =
    storedExam === null || storedExam === undefined || storedExam === ""
      ? NaN
      : numv(storedExam);
  const exVal = Number.isFinite(parsedExam) ? parsedExam : null;
  const exDone = exVal !== null && S.exEdit !== exKey;
  const fin =
    localAssessments || (S.exam || {})[exKey] !== undefined
      ? freq !== null && exVal !== null
        ? freq * 0.4 + exVal * 0.6
        : null
      : avI.final_average;
  const cert: Record<string, any> = {};
  const docsCur = (S.docsL || {})[s.id] || [];
  const pDocs = docsCur.map((d) => {
    const image = profile.documentImages?.[d.id];
    return {
      ...d,
      meta: d.meta || d.size || "",
      imageUrl: image ? studentProfile.imageDataUrl(image) : "",
      present: !!image,
      missing: !image,
      stL: image ? "Disponível" : "Sem imagem",
      stBg: image ? "#E6F4EC" : "#FFF0D9",
      stFg: image ? "#1E6B43" : "#8A4B00",
      onUpdate: () =>
        this.setState({
          docOpen: { mode: image ? "update" : "upload", id: d.id },
          dm: {
            type: d.name,
            desc: "",
            cap: false,
            valid: d.validUntil || "",
          },
        }),
      onRemove: () =>
        this.setState({
          act: { type: "removeDoc", sid: s.id, did: d.id, dname: d.name },
          actReason: "",
          actNote: "",
        }),
    };
  });
  const A = S.act || {};
  const actCfg = {
    transfer: [
      "Transferir de turma",
      "As propinas seguintes passam a ser cobradas na nova turma.",
      "Transferir",
    ],
    drop: [
      "Registar desistência",
      "A inscrição fica como desistente. Propinas já vencidas continuam em dívida.",
      "Registar desistência",
    ],
    cancelEnr: [
      "Anular inscrição",
      "Use apenas para inscrições feitas por engano.",
      "Anular inscrição",
    ],
    cancelPay: ["Anular pagamento", "", "Anular pagamento"],
    waive: [
      "Anular cobrança",
      "O valor deixa de ser cobrado ao estudante e sai das propinas em dívida. O motivo fica registado no histórico.",
      "Anular cobrança",
    ],
    removeDoc: ["Remover documento", "", "Remover documento"],
    cancelYear: [
      "Anular matrícula " + (A.year || ""),
      "O estudante deixa de estar matriculado neste ano lectivo. A anulação fica registada no histórico e pode voltar a matriculá-lo mais tarde.",
      "Anular matrícula",
    ],
  }[A.type] || ["", "", ""];
  const actReasons =
    {
      drop: [
        "Dificuldades financeiras",
        "Mudança de residência",
        "Conflito de horário",
        "Concluiu o objectivo",
        "Insatisfação com o curso",
        "Outro",
      ],
      cancelEnr: [
        "Inscrição feita por engano",
        "Turma errada",
        "Inscrição duplicada",
        "Outro",
      ],
      cancelPay: [
        "Erro de registo",
        "Pagamento duplicado",
        "Valor incorrecto",
        "Reembolso ao estudante",
        "Outro",
      ],
      waive: [
        "Bolsa ou isenção",
        "Desconto acordado",
        "Cobrança indevida",
        "Aulas não leccionadas",
        "Desistência do estudante",
        "Outro",
      ],
      cancelYear: [
        "Pedido do estudante",
        "Matrícula feita por engano",
        "Matrícula duplicada",
        "Mudança de residência",
        "Dificuldades financeiras",
        "Outro",
      ],
      transfer: [
        "Pedido do estudante",
        "Conflito de horário",
        "Mudança de nível",
        "Turma cheia ou encerrada",
      ],
    }[A.type] || [];
  const actStu = A.sid ? D.students.find((x) => x.id === A.sid) : null,
    actEnr = actStu ? this.enrOf(actStu) : [];
  const fromT = A.tid ? this.turma(A.tid) : null;
  const actTurmas =
    A.type === "transfer" && fromT
      ? D.turmas
          .filter(
            (t) =>
              t.course === fromT.course &&
              t.id !== fromT.id &&
              !actEnr.some((e) => e.id === t.id && e.st === "active"),
          )
          .map((t) => {
            const on = S.actTo === t.id;
            return {
              name: t.name + " · " + t.time.slice(0, 5),
              sub:
                t.days +
                " · " +
                t.prof +
                " · " +
                (t.cap - t.n > 0 ? t.cap - t.n + " vagas" : "turma cheia"),
              bd: on ? "#1F1A1C" : "#EAE4E5",
              rad: on ? "#1F1A1C" : "#D6CCCF",
              dot: on ? "#1F1A1C" : "transparent",
              onClick: () => this.setState({ actTo: t.id }),
            };
          })
      : [];
  const yearCheck =
    A.type === "cancelYear" && actStu
      ? this.enrolmentCancellation(actStu, A.year)
      : null;
  const actWarn =
    yearCheck && yearCheck.classes.length
      ? "A inscrição em " +
        yearCheck.classes.map((e) => this.turma(e.id).name).join(", ") +
        " também é anulada e as propinas por pagar deixam de ser cobradas."
      : {
          cancelEnr:
            "As propinas não pagas desta inscrição serão anuladas. A acção fica registada no histórico.",
          cancelPay: "O recibo é invalidado e o valor volta a ficar em dívida.",
          removeDoc: "O ficheiro é removido do processo do estudante.",
        }[A.type] || "";
  const confirmAct = () => {
    const r = S.actReason || actReasons[0] || "",
      today = "01 Out 2026";
    const setE = (arr) => ({ ...(S.enr || {}), [A.sid]: arr });
    const noteError = textError("Observações", S.actNote, IR.reason, false);
    if (noteError) {
      this.say(noteError);
      return;
    }
    if (A.type === "cancelYear") {
      if (yearCheck?.feePaid && !S.actRefundSel) {
        this.say("Indique se a taxa de matrícula é devolvida ao estudante");
        return;
      }
      this.cancelEnrolmentYear(
        A.sid,
        A.year,
        r,
        (S.actNote || "").trim(),
        S.actRefundSel === "yes",
      );
      return;
    }
    if (A.type === "transfer") {
      if (!S.actTo) {
        this.say("Escolha a nova turma");
        return;
      }
      const to = this.turma(S.actTo);
      this.setState({
        act: null,
        enr: setE(
          actEnr.map((e) =>
            e.id === A.tid
              ? {
                  ...e,
                  id: S.actTo,
                  from: fromT.name + " · " + fromT.time.slice(0, 5),
                  // The months before the transfer stay charged in the
                  // former class (see listViews.studentCharges).
                  fromId: fromT.id,
                  tdate: today,
                }
              : e,
          ),
        ),
      });
      this.say("Transferido para " + to.name + " · " + to.time.slice(0, 5));
      return;
    }
    if (A.type === "drop" || A.type === "cancelEnr") {
      this.setState({
        act: null,
        enr: setE(
          actEnr.map((e) =>
            e.id === A.tid
              ? {
                  ...e,
                  st: A.type === "drop" ? "dropped" : "cancelled",
                  date: today,
                  reason: r,
                }
              : e,
          ),
        ),
      });
      this.say(
        A.type === "drop" ? "Desistência registada" : "Inscrição anulada",
      );
      return;
    }
    if (A.type === "cancelPay") {
      const pd = { ...S.paid };
      delete pd[A.k];
      const discounts = { ...(S.disc || {}) };
      delete discounts[A.k];
      this.setState({
        act: null,
        paid: pd,
        disc: discounts,
        unpaid: { ...(S.unpaid || {}), [A.k]: r },
      });
      this.say("Pagamento anulado · recibo invalidado");
      return;
    }
    if (A.type === "waive") {
      this.setState({
        act: null,
        cancelled: { ...S.cancelled, [A.k]: r },
        cancelMeta: {
          ...(S.cancelMeta || {}),
          [A.k]: {
            reason: r,
            note: (S.actNote || "").trim(),
            date: today + " · " + new Date().toTimeString().slice(0, 5),
            by: "Yolanda Mabunda",
          },
        },
      });
      this.say("Cobrança anulada · " + A.item);
      return;
    }
    if (A.type === "removeDoc") {
      if (isProf) return;
      this.props.onStudentImagesChange?.([
        { studentId: A.sid, documentId: A.did, image: null },
      ]);
      const cur = (S.docsL || {})[A.sid] || [];
      this.setState({
        act: null,
        docsL: {
          ...(S.docsL || {}),
          [A.sid]: cur.filter((d) => d.id !== A.did),
        },
      });
      this.say("Documento removido");
    }
  };
  const EI = S.ei || {};
  const eiMinor = isMinor(EI.birth);
  const eiFields = [
    ["name", "Nome completo", "", LIMITS.studentName, "text"],
    ["birth", "Data de nascimento", "dd/mm/aaaa", 10, "text"],
    ["bi", "Nº do BI", "", LIMITS.identityDocument, "text"],
    ["phone", "Telefone", "84 000 0000", LIMITS.studentPhone, "tel"],
    ["email", "Email", "nome@email.com", LIMITS.studentEmail, "email"],
    ["addr", "Endereço", "Bairro, rua, nº", LIMITS.studentAddress, "text"],
    [
      "gName",
      "Encarregado de educação",
      "Nome completo",
      LIMITS.userName,
      "text",
    ],
    [
      "gPhone",
      "Telefone do encarregado",
      "84 000 0000",
      LIMITS.studentPhone,
      "tel",
    ],
  ]
    // The guardian is asked only while the date of birth shows a minor.
    .filter(([k]) => (k !== "gName" && k !== "gPhone") || eiMinor)
    .map(([k, label, ph, max, type]) => ({
      label: k === "gName" || k === "gPhone" ? label + " *" : label,
      ph,
      max,
      type,
      value: EI[k] == null ? "" : EI[k],
      onChange: (e) => {
        const v = e.target.value;
        this.setState((st) => ({ ei: { ...st.ei, [k]: v } }));
      },
    }));
  const DM = S.dm || {};
  const flashP = () => {
    clearTimeout(this._pf);
    this.setState({ pflash: true });
    this._pf = setTimeout(() => this.setState({ pflash: false }), 420);
  };
  // Annual enrolments: the years the student is enrolled for and, when the
  // current (or, from November, the next) year is missing, a renewal.
  const yearOpts = enrolmentYearOptions();
  const sYears = studentEnrolmentYears(s);
  // A student already enrolled for a later year cannot be enrolled for an
  // earlier one.
  const latestYear = sYears.length ? Math.max(...sYears) : 0;
  const missingYears = yearOpts.years.filter(
    (y) => !sYears.includes(y) && y > latestYear,
  );
  const renewYear = missingYears.includes(yearOpts.preferred)
    ? yearOpts.preferred
    : missingYears[missingYears.length - 1];
  const pYears = sYears.map((y) => ({
    label: String(y),
    current: yearOpts.years.includes(y),
  }));
  const cancelledYears = cancelledEnrolments(s);
  const feeOf = (y) => {
    const k = enrolmentFeeKey(s.id, y);
    return this.charges(s).find((c) => c.k === k);
  };
  const openCancelYear = (y, check) => {
    if (!check?.allowed) {
      this.say(check?.reason || "");
      return;
    }
    this.setState({
      act: { type: "cancelYear", sid: s.id, year: y },
      actReason: "",
      actNote: "",
      actRefundSel: null,
    });
  };
  const pEnrolYears = [...new Set([...sYears, ...cancelledEnrolmentYears(s)])]
    .sort((a, b) => b - a)
    .map((y) => {
      const active = sYears.includes(y),
        record = cancelledYears[y],
        fee = feeOf(y),
        check = active ? this.enrolmentCancellation(s, y) : null;
      return {
        year: String(y),
        active,
        stL: active ? "Activa" : "Anulada",
        stBg: active ? "#E6F4EC" : "#F3EEEF",
        stFg: active ? "#1E6B43" : "#6E6668",
        sub: active
          ? fee
            ? fee.st === "paid"
              ? "Taxa paga · " + fmt(fee.amt)
              : "Taxa por pagar · " + fmt(fee.amt)
            : "Taxa de matrícula"
          : record
            ? "Anulada a " +
              record.date +
              " · " +
              record.reason +
              (record.refunded
                ? " · " + fmt(record.amount) + " devolvidos"
                : fee?.st === "paid"
                  ? " · taxa retida"
                  : "")
            : "",
        canCancel: active && !isProf,
        cancelOk: !!check?.allowed,
        cancelWhy: check?.reason || "",
        menu:
          active && !isProf
            ? [
                {
                  id: "cancel-enrolment-" + y,
                  label: "Anular matrícula",
                  icon: "block",
                  danger: true,
                  disabled: !check?.allowed,
                  title: check?.allowed ? undefined : check?.reason || "",
                  onClick: () => openCancelYear(y, check),
                },
              ]
            : [],
        onCancel: () => {
          if (!check?.allowed) {
            this.say(check?.reason || "");
            return;
          }
          this.setState({
            act: { type: "cancelYear", sid: s.id, year: y },
            actReason: "",
            actNote: "",
            actRefundSel: null,
          });
        },
      };
    });
  const renewLabel = renewYear
    ? sYears.some((y) => y < renewYear)
      ? "Renovar matrícula " + renewYear
      : "Matricular em " + renewYear
    : "";
  const openEditInfo = () => this.setState({ editOpen: true, ei: { ...inf } });
  // The profile's "Acções" menu.
  const pActions = isProf
    ? []
    : [
        {
          id: "enroll",
          label: "Nova inscrição",
          icon: "school",
          onClick: () => this.setState({ enrollOpen: true, enrollSel: "" }),
        },
        ...(renewYear
          ? [
              {
                id: "renew",
                label: renewLabel,
                icon: "autorenew",
                onClick: () =>
                  this.openEnrolment({ sid: s.id, year: renewYear }),
              },
            ]
          : []),
        {
          id: "edit-info",
          label: "Editar dados pessoais",
          icon: "edit",
          onClick: openEditInfo,
        },
        ...pEnrolYears
          .filter((y) => y.canCancel)
          .map((y, index) => ({
            id: "cancel-year-" + y.year,
            label: "Anular matrícula " + y.year,
            icon: "block",
            danger: true,
            divider: index === 0,
            disabled: !y.cancelOk,
            title: y.cancelOk ? undefined : y.cancelWhy,
            onClick: y.onCancel,
          })),
      ];
  return {
    rcProfile,
    p,
    pActions,
    pEnrolActive,
    pEnrolHistory,
    pYears,
    pYearsNone: pYears.length === 0,
    pEnrolYears,
    pCanRenew: !isProf && !!renewYear,
    pRenewL: renewLabel,
    pRenew: () => this.openEnrolment({ sid: s.id, year: renewYear }),
    pTabs,
    pInfo,
    pEnrol,
    pHistory,
    pCharges,
    pAttStats,
    pDocs,
    prEnrols,
    prDots,
    prOpts,
    avCats,
    prTitle: prSelId
      ? prI.t.name + " · " + sessions.length + " aulas registadas"
      : "Sem presenças registadas",
    prEdit: prDot != null,
    prEditDate: prDot != null ? sessions[prDot].full : "",
    prEditSub: prDot != null ? prI.t.prof : "",
    pEnrolCount,
    avEnrols,
    cert,
    avHasEnrollment: avList.length > 0,
    avHasGrades:
      avCats.some((category) => category.items.length) || exVal !== null,
    avExamDate: avI.examDate,
    avExamDone: exDone,
    avExamTodo: !exDone,
    avExamVal: exVal != null ? cf(exVal) : "",
    saveExam: () => {
      const v = parseNumber(S.examIn);
      if (numberError("Nota", S.examIn, IR.examGrade)) {
        this.say("Indique uma nota entre 0 e 20");
        return;
      }
      this.setState((st) => ({
        exam: { ...(st.exam || {}), [exKey]: v },
        examIn: "",
        exEdit: null,
      }));
      this.say("Nota do exame registada");
    },
    avEditExam: () => this.setState({ exEdit: exKey, examIn: cf(exVal) }),
    avFreq: freq === null ? "—" : cf(freq) + " valores",
    avFinal: fin != null ? cf(fin) : "—",
    avRes:
      fin === null ? "Sem resultado" : fin >= 10 ? "Aprovado" : "Reprovado",
    avResBg: fin >= 10 ? "#E6F4EC" : "#FDECEF",
    avResFg: fin >= 10 ? "#1E6B43" : "#B50F35",
    avFailed: fin !== null && fin < 10,
    avNoExam: !exDone,
    avCertSub:
      fin != null
        ? p.name.split(" ")[0] +
          " concluiu " +
          avI.t.name +
          " com " +
          cf(fin) +
          " valores."
        : "",
    downloadCert: () =>
      this.say("Certificado " + cert.no + " descarregado em PDF"),
    actTitle: actCfg[0],
    actSub:
      A.type === "cancelYear"
        ? (actStu?.name || "") + " · " + (actStu?.code || "")
        : A.type === "cancelPay" || A.type === "waive"
          ? A.item + " · " + fmt(A.amt || 0)
          : A.type === "removeDoc"
            ? A.dname
            : fromT
              ? fromT.name + " · " + fromT.time
              : "",
    actIntro: !!actCfg[1],
    actIntroText: actCfg[1],
    actCta: actCfg[2],
    actIsTransfer: A.type === "transfer",
    actTurmas,
    actNoTurmas: A.type === "transfer" && !actTurmas.length,
    actHasReason: actReasons.length > 0,
    actReasons,
    actReason: S.actReason || actReasons[0] || "",
    actHasNote: A.type !== "removeDoc" && !!A.type,
    actIsDrop: A.type === "drop",
    // Cancelling an annual enrolment: whether the paid fee is returned must
    // be answered explicitly.
    actAskRefund: !!yearCheck?.feePaid,
    actRefundAmount: yearCheck ? fmt(yearCheck.feeAmount) : "",
    actRefundOptions: [
      [
        "yes",
        "Devolver " + (yearCheck ? fmt(yearCheck.feeAmount) : ""),
        "O recibo da taxa é anulado e o valor sai das receitas.",
      ],
      [
        "no",
        "Não devolver",
        "O centro retém a taxa; conta se o estudante voltar a matricular-se neste ano.",
      ],
    ].map(([id, label, sub]) => ({
      id,
      label,
      sub,
      on: S.actRefundSel === id,
      pick: () => this.setState({ actRefundSel: id }),
    })),
    actHasWarn: !!actWarn,
    actWarn,
    confirmAct,
    photoMeta: S.profileLoading
      ? "A carregar fotografia…"
      : hasPhoto
        ? "Fotografia do estudante"
        : "Sem fotografia — o perfil mostra as iniciais",
    openEditInfo,
    eiFields,
    eiMinor,
    eiGender: EI.g || inf.g,
    saveInfo: () => {
      if (!String(EI.name || "").trim()) {
        this.say("O nome é obrigatório");
        return;
      }
      const infoError = studentInfoError(EI, TODAY_ISO);
      if (infoError) {
        this.say(infoError);
        return;
      }
      if (isProf) return;
      Object.assign(s, {
        name: EI.name.trim(),
        g: EI.g === "Feminino" ? "F" : EI.g === "Masculino" ? "M" : "",
        birth: EI.birth || "",
        bi: EI.bi || "",
        phone: EI.phone || "",
        email: EI.email || "",
        addr: EI.addr || "",
        // Adults have no guardian: earlier values are cleared.
        gName: eiMinor ? (EI.gName || "").trim() : "",
        gPhone: eiMinor ? (EI.gPhone || "").trim() : "",
      });
      this.setState({ editOpen: false });
      this.say("Dados pessoais actualizados");
    },
    dmType: DM.type || "",
    dmDesc: DM.desc || "",
    dmValid: DM.valid || "",
    dmImage: DM.image || "",
    dmCap: !!DM.image,
    dmNoCap: !DM.image,
    dmCapLabel:
      DM.cap === "file" ? "ficheiro carregado" : "documento fotografado",
    saveDoc: () => {
      if (isProf || !this.props.onStudentImagesChange) return;
      if (!DM.image) {
        this.say("Fotografe ou carregue o documento");
        return;
      }
      const docError = firstError(
        textError("Descrição", DM.desc, IR.documentDescription),
        dateError("Validade", DM.valid),
      );
      if (docError) {
        this.say(docError);
        return;
      }
      const capturedAt = new Date().toISOString();
      const meta =
        "Imagem carregada" +
        (DM.valid
          ? " · válido até " + DM.valid.split("-").reverse().join("/")
          : "");
      const nm = DM.desc ? DM.type + " · " + DM.desc : DM.type;
      const documentId =
        S.docOpen.mode === "add"
          ? "d" + crypto.randomUUID().replaceAll("-", "")
          : S.docOpen.id;
      const metadata = {
        meta,
        st: "ok",
        capturedAt,
        validUntil: DM.valid || "",
      };
      const arr =
        S.docOpen.mode === "add"
          ? [...docsCur, { id: documentId, name: nm, ...metadata }]
          : docsCur.map((d) =>
              d.id === documentId ? { ...d, ...metadata } : d,
            );
      this.setState(
        (st) => ({
          docOpen: null,
          docsL: { ...(st.docsL || {}), [s.id]: arr },
        }),
        () => {
          this.persistChanges();
          this.props.onStudentImagesChange?.([
            { studentId: s.id, documentId, image: dataUrlPayload(DM.image) },
          ]);
          this.loadStudentProfile(true);
        },
      );
      this.say("Documento enviado para gravação");
    },
    payFirst: () => {
      const c = pCharges.find((x) => x.canPay);
      if (c) c.onPay();
      else this.say("Sem pagamentos pendentes");
    },
  };
}
