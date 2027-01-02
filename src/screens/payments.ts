import { chargeReceipt } from "../data/listViews.ts";
import { daysBetween, isoLabel, tuitionRules } from "../data/tuition.ts";
import {
  currentMonth,
  currentYear,
  receiptNumber,
  todayIso,
  todayLabel,
} from "../data/today.ts";
import { isEnrolmentFeeKey } from "../data/enrolmentYears.ts";
import { comparePt, instantLabel } from "../data/intl.ts";
import { discountLabel } from "../data/discounts.ts";
import { safeFileName } from "../data/reportExport.ts";
import type { Logic } from "../logic.ts";

/**
 * Payments screen and the charge dialogs (charge detail, register payment),
 * plus the receipt of a tuition charge (`rcPay`).
 *
 * Called by Logic.renderVals only while this part of the app is visible;
 * `ctx` carries the shared values it reads from the base view model.
 */
export function paymentsView(this: Logic, ctx: Record<string, any>) {
  const { D, MN, S, fmt, meUser, tn } = ctx;

  const payInfo = (c) => chargeReceipt(c.k, c.due, S);
  const stuOf = {};
  D.students.forEach((x) => {
    stuOf[x.name] = x;
  });
  const allCh = D.students
    .flatMap((x) =>
      this.charges(x).map((c) => ({
        ...c,
        sid: x.id,
        code: x.code,
        course: c.courseId,
      })),
    )
    .filter((c) => !isEnrolmentFeeKey(c.k));
  const pFrom = String(S.pFrom),
    pTo = String(S.pTo);
  // Any date range (ISO, inclusive) of the due dates.
  const perCh = allCh.filter(
    (c) =>
      (c.dueIso || "") >= pFrom &&
      (c.dueIso || "") <= pTo &&
      (S.pCourse === "all" || c.course === S.pCourse),
  );
  const sumOf = (l, st) =>
      l.filter((c) => c.st === st).reduce((a, c) => a + c.amt, 0),
    cntOf = (l, st) => l.filter((c) => c.st === st).length;
  const pPaid = sumOf(perCh, "paid"),
    pLate = sumOf(perCh, "late"),
    pPend = sumOf(perCh, "pending"),
    pRate =
      pPaid + pLate + pPend
        ? Math.round((pPaid / (pPaid + pLate + pPend)) * 100)
        : 0;
  const perLabel = rangeLabel(pFrom, pTo, MN);
  const lateFines = perCh
    .filter((c) => c.st === "late")
    .reduce((a, c) => a + (c.fine || 0), 0);
  const payKpis = [
    [
      "Recebido",
      fmt(pPaid),
      "#1E6B43",
      cntOf(perCh, "paid") + " mensalidades pagas",
    ],
    [
      "Em atraso",
      fmt(pLate),
      "#8A4B00",
      cntOf(perCh, "late") +
        " mensalidades · " +
        new Set(perCh.filter((c) => c.st === "late").map((c) => c.sid)).size +
        " estudantes" +
        (lateFines ? " · " + fmt(lateFines) + " em multas" : ""),
    ],
    [
      "A vencer",
      fmt(pPend),
      "#1F1A1C",
      cntOf(perCh, "pending") + " mensalidades",
    ],
    [
      "Taxa de cobrança",
      pRate + "%",
      pRate >= 90 ? "#1E6B43" : "#1F1A1C",
      "Do valor das mensalidades do período",
    ],
    [
      "Descontos",
      fmt(perCh.reduce((sum, c) => sum + (c.disc || 0), 0)),
      "#1E6B43",
      (() => {
        const n = perCh.filter((c) => c.disc > 0).length;
        return n
          ? n +
              (n === 1
                ? " mensalidade com desconto"
                : " mensalidades com desconto")
          : "Nenhum desconto no período";
      })(),
    ],
  ].map(([label, val, fg, sub]) => ({ label, val, fg, sub }));
  // Today's month, the last three, the coming months and today's year; also
  // the year before when it has tuition, so what it left unpaid stays at hand.
  const month = currentMonth(),
    year = currentYear(),
    lastYear = String(+year - 1);
  const yearPreset = (y) => ["Ano " + y, y + "-01-01", y + "-12-31"];
  const payPresets = [
    ["Este mês", monthStart(month, 0), monthEnd(month, 0)],
    ["Últimos 3 meses", monthStart(month, -2), monthEnd(month, 0)],
    ["Próximos meses", monthStart(month, 1), monthEnd(month, 12)],
    yearPreset(year),
    ...(allCh.some((c) => (c.dueIso || "").startsWith(lastYear))
      ? [yearPreset(lastYear)]
      : []),
  ].map(([label, a, b]) => {
    const on = pFrom === a && pTo === b;
    return {
      label,
      on,
      onClick: () => this.setState({ pFrom: a, pTo: b, pPage: 0 }),
      bg: on ? "#1F1A1C" : "#fff",
      fg: on ? "#fff" : "#3D3538",
      bd: on ? "#1F1A1C" : "#E3DCDE",
    };
  });
  const pq = (S.pq || "").trim().toLowerCase();
  const qCh = perCh.filter(
    (c) =>
      !pq ||
      c.student.toLowerCase().includes(pq) ||
      c.code.toLowerCase().includes(pq) ||
      c.item.toLowerCase().includes(pq),
  );
  const payTabs = [
    ["all", "Todas"],
    ["late", "Em atraso"],
    ["pending", "A vencer"],
    ["paid", "Pagas"],
    ["cancel", "Anuladas"],
  ].map(([id, label]) => ({
    label,
    n: id === "all" ? qCh.length : cntOf(qCh, id),
    onClick: () => this.setState({ payTab: id, pPage: 0 }),
    on: S.payTab === id,
    bg: S.payTab === id ? "#FDECEF" : "transparent",
    fg: S.payTab === id ? "#B50F35" : "#6E6668",
  }));
  const SRANK = { late: 0, pending: 1, paid: 2, cancel: 3 },
    dir = S.pDir === "desc" ? -1 : 1;
  const cmp = {
    due: (a, b) => (a.dueIso || "").localeCompare(b.dueIso || ""),
    student: (a, b) => comparePt(a.student, b.student),
    amt: (a, b) => a.amt - b.amt,
    st: (a, b) => SRANK[a.st] - SRANK[b.st],
  }[S.pSort];
  const tabCh = qCh
    .filter((c) => S.payTab === "all" || c.st === S.payTab)
    .sort(
      (a, b) =>
        dir * cmp(a, b) ||
        (a.dueIso || "").localeCompare(b.dueIso || "") ||
        comparePt(a.student, b.student),
    );
  const pSize = +S.pSize;
  const chByK = new Map(allCh.map((c) => [c.k, c]));
  const payRemote = this.remotePage(
    "pay",
    "/tuition-charges",
    {
      due_date_from: pFrom,
      due_date_to: pTo,
      course_id: S.pCourse === "all" ? undefined : S.pCourse,
      status: S.payTab === "all" ? undefined : S.payTab,
      q: (S.pq || "").trim() || undefined,
      sort:
        (S.pDir === "desc" ? "-" : "+") +
        {
          due: "due_date",
          student: "student_name",
          amt: "amount",
          st: "status",
        }[S.pSort],
    },
    S.pPage * pSize,
    pSize,
  );
  const pTotal = payRemote.result ? payRemote.result.total : tabCh.length,
    pPages = Math.max(1, Math.ceil(pTotal / pSize)),
    pPage = Math.min(S.pPage, pPages - 1);
  if (payRemote.result && !payRemote.loading && S.pPage > pPage)
    queueMicrotask(() => this.setState({ pPage }));
  const pageCh = payRemote.result
    ? payRemote.result.items.map((item) => chByK.get(item.id)).filter(Boolean)
    : [];
  const sortH = (k, label) => ({
    label,
    onClick: () =>
      this.setState((st) => ({
        pSort: k,
        pDir: st.pSort === k && st.pDir === "asc" ? "desc" : "asc",
        pPage: 0,
      })),
    icon:
      S.pSort === k
        ? S.pDir === "asc"
          ? "arrow_upward"
          : "arrow_downward"
        : "unfold_more",
    fg: S.pSort === k ? "#1F1A1C" : "#6E6668",
  });
  const payHead = {
    student: sortH("student", "Estudante"),
    amt: sortH("amt", "Valor"),
    due: sortH("due", "Vencimento"),
    st: sortH("st", "Estado"),
  };
  const openRc = (k) => this.setState({ rcCh: k });
  const payRows = pageCh.map((c) => {
    const x = D.students.find((y) => y.id === c.sid),
      a = this.av(c.student),
      pi = c.st === "paid" ? payInfo(c) : null;
    return {
      ...c,
      centre: this.props.centre,
      studentId: c.sid,
      name: c.student,
      ini: this.ini(c.student),
      avBg: a[0],
      avFg: a[1],
      stSub: pi
        ? pi.date + " · Recibo Nº " + pi.no
        : c.st === "late"
          ? "Há " +
            Math.max(1, daysBetween(c.dueIso || todayIso(), todayIso())) +
            " dias" +
            (c.fine ? " · multa " + fmt(c.fine) : "")
          : c.st === "pending"
            ? "Vence a " +
              c.due +
              (c.fineFrom ? " · multa a partir de " + isoLabel(c.fineFrom) : "")
            : c.st === "cancel"
              ? S.cancelled[c.k] || "Desistência do estudante"
              : "",
      isLate: c.st === "late",
      canCancelCh: c.canPay,
      isCancel: c.st === "cancel",
      noRestore: false,
      onWhy: () => this.setState({ cView: c.k }),
      onStudent: () =>
        this.setState({ sel: x.id, tab: "pagamentos", sheet: "student" }),
      onRc: () => openRc(c.k),
    };
  });
  const pgNums = [];
  for (
    let i = Math.max(0, Math.min(pPage - 2, pPages - 5));
    i < Math.min(pPages, Math.max(0, Math.min(pPage - 2, pPages - 5)) + 5);
    i++
  )
    pgNums.push(i);
  const payPages = pgNums.map((i) => ({
    label: String(i + 1),
    onClick: () => this.setState({ pPage: i }),
    bg: i === pPage ? "#1F1A1C" : "transparent",
    fg: i === pPage ? "#fff" : "#3D3538",
  }));
  let cv: Record<string, any> = {};
  if (S.cView) {
    const c = allCh.find((y) => y.k === S.cView);
    if (c) {
      const meta = (S.cancelMeta || {})[c.k],
        manual = !!S.cancelled[c.k],
        x = D.students.find((y) => y.id === c.sid),
        av = this.av(x.name);
      cv = {
        item: c.item,
        amt: fmt(c.amt),
        name: x.name,
        code: x.code,
        ini: this.ini(x.name),
        avBg: av[0],
        avFg: av[1],
        turma: c.turma,
        reason: manual ? S.cancelled[c.k] : "Desistência do estudante",
        note:
          meta && meta.note
            ? meta.note
            : manual
              ? ""
              : "Anulada automaticamente ao registar a desistência. As mensalidades posteriores à data de saída deixam de ser cobradas.",
        hasNote: !!(meta && meta.note) || !manual,
        // Only what was recorded: older cancellations do not say by whom.
        rows: [
          ["Anulada em", manual ? instantLabel(meta?.at) : ""],
          ["Anulada por", manual ? meta?.by : "Sistema · desistência"],
          ["Vencimento original", c.due],
          ["Turma", c.turma],
        ]
          .filter(([, v]) => v)
          .map(([k, v]) => ({ k, v })),
        canRestore: c.canRestore,
        onRestore: () => {
          c.onRestoreCharge();
          this.setState({ cView: null });
        },
        onStudent: () =>
          this.setState({
            cView: null,
            sel: x.id,
            tab: "pagamentos",
            sheet: "student",
          }),
      };
    }
  }
  // Receipt of a tuition charge opened outside the student list.
  let rcPay: Record<string, any> | null = null;
  if (S.rcCh && S.screen !== "students") {
    const c = allCh.find((y) => y.k === S.rcCh);
    if (c) {
      const x = D.students.find((y) => y.id === c.sid),
        pi = payInfo(c),
        av = this.av(x.name);
      rcPay = {
        keys: [c.k],
        sid: x.id,
        info: pi,
        no: pi.no,
        amt: fmt(c.amt),
        item: c.item,
        name: x.name,
        code: x.code,
        phone: x.phone,
        ini: this.ini(x.name),
        avBg: av[0],
        avFg: av[1],
        turma: c.turma,
        rows: [
          ["Data do pagamento", pi.date],
          ...(c.amt === 0 && c.hasDisc ? [["Situação", "Isento"]] : []),
          ["Referência", pi.ref],
          ["Vencimento", c.due],
          ["Turma", c.turma],
          ...(c.fine ? [["Multa por atraso", fmt(c.fine)]] : []),
          ...(c.hasDisc
            ? [
                ["Valor original", c.grossL],
                [
                  "Desconto",
                  "−" + fmt(c.disc) + " · " + discountLabel(c.discount, fmt),
                ],
                ["Concedido por", c.discount?.by || "—"],
              ]
            : []),
          ["Registado por", pi.by],
        ].map(([k, v]) => ({ k, v })),
        onStudent: () =>
          this.setState({
            rcCh: null,
            sel: x.id,
            tab: "pagamentos",
            sheet: "student",
          }),
      };
    }
  }
  const pmGross = S.payModal ? (S.payModal.gross ?? S.payModal.amt) : 0;
  // A late tuition past the centre's grace days carries a fine, a percentage
  // of the tuition after any discount granted now.
  const rules = tuitionRules(S.cs);
  const pmFineOf = (discountAmt: number) =>
    S.payModal?.fine
      ? Math.round(((pmGross - discountAmt) * rules.finePercent) / 100)
      : 0;
  const pmDiscount = S.payModal ? this.readDiscount("pd", pmGross) : null;
  const pmFine = pmFineOf(pmDiscount?.amt || 0);
  const pm = S.payModal
    ? {
        ...S.payModal,
        amtL: fmt(pmGross),
        disc: this.discountEditor("pd", pmGross),
        hasFine: pmFine > 0,
        fineL:
          "Multa por atraso (" +
          String(rules.finePercent).replace(".", ",") +
          "%)",
        fineAmtL: "+" + fmt(pmFine),
        totalL: fmt(pmGross - (pmDiscount?.amt || 0) + pmFine),
      }
    : {};

  // expenses
  const CAT = {
    pag: ["Pagamentos", "account_balance", "#E8EFFB", "#1D4489"],
    comp: ["Compras", "shopping_bag", "#FFF0D9", "#8A4B00"],
    sal: ["Salários", "badge", "#F1ECFA", "#5B3BA0"],
    serv: ["Serviços", "bolt", "#E6F4EC", "#1E6B43"],
  };
  return {
    rcPay,
    payKpis,
    payTabs,
    payRows,
    payHead,
    payPresets,
    payPages,
    perLabel,
    pFromV: String(pFrom),
    pToV: String(pTo),
    pSizeV: String(pSize),
    payEmpty: !pTotal,
    payHasRows: !!pTotal,
    payRange: pTotal
      ? pPage * pSize +
        1 +
        "–" +
        Math.min(pTotal, (pPage + 1) * pSize) +
        " de " +
        pTotal
      : "0 resultados",
    pPrev: () => this.setState({ pPage: Math.max(0, pPage - 1) }),
    pNext: () => this.setState({ pPage: Math.min(pPages - 1, pPage + 1) }),
    pPrevOp: pPage === 0 ? ".35" : "1",
    pNextOp: pPage >= pPages - 1 ? ".35" : "1",
    exportPay: () => {
      const ST_L = {
        late: "Em atraso",
        pending: "A vencer",
        paid: "Paga",
        cancel: "Anulada",
      };
      const tabName =
        {
          late: "Em atraso",
          pending: "A vencer",
          paid: "Pagas",
          cancel: "Anuladas",
          all: "Todas",
        }[S.payTab] || "Mensalidades";
      this.exportDocument("xlsx", {
        title: "Mensalidades · " + tabName,
        subtitle: tn.name + " · " + tn.city + " · " + perLabel,
        fileName: safeFileName("mensalidades-" + tabName + "-" + perLabel),
        sections: [
          {
            kind: "table",
            title: "Mensalidades " + tabName,
            columns: [
              "Estudante",
              "Código",
              "Referente a",
              "Turma",
              "Vencimento",
              "Valor",
              "Estado",
            ],
            rows: tabCh.map((c) => [
              c.student,
              D.students.find((x) => x.id === c.sid)?.code || "",
              c.item,
              c.turma,
              c.due,
              fmt(c.amt),
              ST_L[c.st] || c.st,
            ]),
          },
        ],
      });
    },
    cvOpen: !!cv.rows,
    cv,
    pm,
    confirmPay: () => {
      const discount = this.readDiscount("pd", pmGross);
      if (discount.error) {
        this.say(discount.error);
        return;
      }
      const k = S.payModal.k;
      const byName = meUser?.name || "";
      const fine = pmFineOf(discount.amt);
      this.setState(
        (st) => ({
          paid: { ...st.paid, [k]: true },
          disc: discount.amt
            ? {
                ...(st.disc || {}),
                [k]: {
                  pct: discount.pct,
                  amt: discount.amt,
                  reason: discount.reason,
                  by: byName,
                  date: todayLabel(),
                },
              }
            : st.disc,
          pd: null,
          payInfo: {
            ...st.payInfo,
            [k]: {
              ref: "—",
              date: todayLabel(),
              no: receiptNumber(st.rc),
              by: byName || "—",
              gross: pmGross,
              ...(fine ? { fine } : {}),
            },
          },
          payModal: null,
          rc: (st.rc ?? 1) + 1,
          rcCh: k,
        }),
        () => this.autoDeliverReceipt(),
      );
      this.say(
        (discount.amt >= pmGross
          ? "Mensalidade isenta (desconto de 100%)"
          : "Pagamento registado") +
          " · Recibo Nº " +
          receiptNumber(S.rc) +
          (discount.amt && discount.amt < pmGross
            ? " · desconto de " + fmt(discount.amt)
            : "") +
          (fine ? " · multa de " + fmt(fine) : ""),
      );
    },
  };
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/** First day of the month `shift` months after "YYYY-MM". */
function monthStart(month: string, shift: number): string {
  const i = +month.slice(0, 4) * 12 + +month.slice(5, 7) - 1 + shift;
  return Math.floor(i / 12) + "-" + pad2((i % 12) + 1) + "-01";
}

/** Last day of the month `shift` months after "YYYY-MM". */
function monthEnd(month: string, shift: number): string {
  const start = monthStart(month, shift);
  const y = +start.slice(0, 4),
    m = +start.slice(5, 7);
  return start.slice(0, 8) + pad2(new Date(Date.UTC(y, m, 0)).getUTCDate());
}

/**
 * "Out 2026", "Jan – Dez 2026" or "15 Set – 10 Out 2026": whole months are
 * named by month, any other range by its days.
 */
export function rangeLabel(from: string, to: string, MN: string[]): string {
  const y1 = from.slice(0, 4),
    y2 = to.slice(0, 4);
  const m1 = MN[+from.slice(5, 7) - 1],
    m2 = MN[+to.slice(5, 7) - 1];
  const wholeMonths =
    from.slice(8) === "01" && to === monthEnd(to.slice(0, 7), 0);
  if (wholeMonths) {
    if (from.slice(0, 7) === to.slice(0, 7)) return m1 + " " + y1;
    return y1 === y2
      ? m1 + " – " + m2 + " " + y2
      : m1 + " " + y1 + " – " + m2 + " " + y2;
  }
  const d1 = from.slice(8) + " " + m1,
    d2 = to.slice(8) + " " + m2;
  if (from === to) return d1 + " " + y1;
  return y1 === y2
    ? d1 + " – " + d2 + " " + y2
    : d1 + " " + y1 + " – " + d2 + " " + y2;
}
