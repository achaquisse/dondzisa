import {
  INPUT_RULES as IR,
  dateError,
  firstError,
  numberError,
  parseNumber,
  textError,
} from "../data/inputRules.ts";
import { safeFileName } from "../data/reportExport.ts";
import type { Logic } from "../logic.ts";

/**
 * Expenses screen (month, list, recurring) and the expense dialogs
 * (new, history, detail, pay, cancel).
 *
 * Called by Logic.renderVals only while this part of the app is visible;
 * `ctx` carries the shared values it reads from the base view model.
 */
export function expensesView(this: Logic, ctx: Record<string, any>) {
  const {
    S,
    XC,
    XCATS,
    XL,
    XMN,
    XMS,
    XN0,
    XR,
    XST,
    XT,
    catAgg,
    fmt,
    live,
    tn,
    xActs,
    xBump,
    xRef,
    xRow,
    xSum,
    xUpd,
    xfd,
    xk,
    xm,
    xst,
  } = ctx;

  const xTab = S.xTab || "month";
  const xTabs = [
    ["month", "Este mês", "calendar_month"],
    ["list", "Todas as despesas", "list_alt"],
    ["rec", "Recorrentes", "autorenew"],
  ].map(([id, label, icon]) => ({
    label,
    icon,
    onClick: () => this.setState({ xTab: id }),
    bg: xTab === id ? "#fff" : "transparent",
    fg: xTab === id ? "#1F1A1C" : "#6E6668",
    sh: xTab === id ? "0 1px 3px rgba(31,26,28,.12)" : "none",
  }));
  // month
  const xMo = S.xMonth || 10;
  const inMoLive = XL.filter((e) => xm(e) === xMo && e.status !== "cancel"),
    mPaid = inMoLive.filter((e) => e.status === "paid"),
    mOpen = inMoLive.filter((e) => e.status !== "paid");
  const overAll = XL.filter((e) => xst(e) === "overdue");
  const mTot = xSum(inMoLive),
    pTot = xSum(live.filter((e) => xm(e) === xMo - 1)),
    dPct = pTot ? Math.round(((mTot - pTot) / pTot) * 100) : 0;
  const xKpis = [
    [
      "Pago",
      fmt(xSum(mPaid)),
      mPaid.length + " despesas pagas",
      "#1E6B43",
      "check_circle",
      "#E6F4EC",
    ],
    [
      "Por pagar",
      fmt(xSum(mOpen)),
      mOpen.filter((e) => e.status === "expected").length +
        " previstas · " +
        mOpen.filter((e) => e.status === "due").length +
        " dívidas",
      "#8A4B00",
      "schedule",
      "#FFF0D9",
    ],
    [
      "Em atraso",
      fmt(xSum(overAll)),
      overAll.length
        ? overAll.length + " vencidas · todos os meses"
        : "Nada em atraso",
      overAll.length ? "#B50F35" : "#1E6B43",
      "warning",
      overAll.length ? "#FDECEF" : "#E6F4EC",
    ],
    [
      "Total do mês",
      fmt(mTot),
      xMo > 1
        ? (dPct >= 0 ? "+" : "−") + Math.abs(dPct) + "% face a " + XMN[xMo - 2]
        : "—",
      "#1F1A1C",
      "functions",
      "#F4F0F1",
    ],
  ].map(([label, val, sub, fg, icon, bg]) => ({
    label,
    val,
    sub,
    fg,
    icon,
    bg,
  }));
  const xPaidPct = mTot ? Math.round((xSum(mPaid) / mTot) * 100) : 0;
  const openAll = XL.filter(
    (e) => e.status === "due" || e.status === "expected",
  ).sort((a, b) => a.due.localeCompare(b.due));
  const xGroups = [
    ["Em atraso", openAll.filter((e) => e.due < XT), "#B50F35"],
    [
      "Hoje e esta semana",
      openAll.filter((e) => e.due >= XT && e.due <= "2026-10-07"),
      "#1F1A1C",
    ],
    [
      "Resto de Outubro",
      openAll.filter((e) => e.due > "2026-10-07" && e.due <= "2026-10-31"),
      "#1F1A1C",
    ],
  ]
    .filter((g) => g[1].length)
    .map(([label, l, fg]) => ({
      label,
      fg,
      sum: fmt(xSum(l)),
      n: l.length + (l.length === 1 ? " despesa" : " despesas"),
      items: l.map(xRow),
    }));
  const novRec = XR.filter((r) => r.active);
  const xById = new Map(XL.map((e) => [e.id, e]));
  const xMoKey = "2026-" + String(xMo).padStart(2, "0");
  const xmpP = this.remotePager(
    "xmp",
    "/expenses",
    {
      status: "paid",
      due_date_from: xMoKey + "-01",
      due_date_to: xMoKey + "-31",
      sort: "-paid_date,-amount",
    },
    (item) => xById.get(item.id),
    8,
  );
  const mCats = catAgg(inMoLive),
    mMax = mCats.length ? mCats[0].sum : 1;
  const mCatRows = (S.xAllCats ? mCats : mCats.slice(0, 7)).map((c) => ({
    label: c.label,
    icon: c.icon,
    bg: c.bg,
    fg: c.fg,
    sumL: fmt(c.sum),
    pct: (c.sum / mMax) * 100 + "%",
    share: Math.round((c.sum / (mTot || 1)) * 100) + "%",
    n: c.n + (c.n === 1 ? " despesa" : " despesas"),
    onClick: () => this.setState({ xH: { type: "cat", id: c.id } }),
  }));
  // list
  const xq = (S.xq || "").trim().toLowerCase(),
    xF = S.xF || {},
    xFst = S.xSt || "all";
  const xBase = XL.filter(
    (e) =>
      (!xq ||
        (
          e.title +
          " " +
          (e.supplier || "") +
          " " +
          (e.notes || "") +
          " " +
          (e.ref || "") +
          " " +
          XC[e.cat].label
        )
          .toLowerCase()
          .includes(xq)) &&
      (!xF.cat || xF.cat === "all" || e.cat === xF.cat) &&
      (!xF.from || xRef(e) >= xF.from) &&
      (!xF.to || xRef(e) <= xF.to) &&
      (!xF.min || e.amt >= +xF.min) &&
      (!xF.max || e.amt <= +xF.max) &&
      (!xF.meth || xF.meth === "all" || e.method === xF.meth) &&
      (!xF.docs || e.docs.length) &&
      (!xF.rec ||
        xF.rec === "all" ||
        (xF.rec === "rec" ? !!e.recId : !e.recId)),
  );
  const xStIn = (e, id) =>
    id === "all" || (id === "due" ? e.status === "due" : xst(e) === id);
  const xStTabs = [
    ["all", "Todas"],
    ["paid", "Pagas"],
    ["due", "Por pagar"],
    ["overdue", "Em atraso"],
    ["expected", "Previstas"],
    ["cancel", "Canceladas"],
  ].map(([id, label]) => ({
    label,
    n: xBase.filter((e) => xStIn(e, id)).length,
    onClick: () =>
      this.setState((s) => ({
        xSt: id,
        pgs: { ...s.pgs, xl: { ...((s.pgs || {}).xl || {}), p: 0 } },
      })),
    bg: xFst === id ? "#FDECEF" : "transparent",
    fg: xFst === id ? "#B50F35" : "#6E6668",
  }));
  const xFilt = xBase.filter((e) => xStIn(e, xFst));
  const xSel = (v) => (!v || v === "all" ? undefined : v);
  const xLP = this.remotePager(
    "xl",
    "/expenses",
    {
      q: (S.xq || "").trim() || undefined,
      category: xSel(xF.cat),
      reference_date_from: xF.from || undefined,
      reference_date_to: xF.to || undefined,
      amount_min: xF.min || undefined,
      amount_max: xF.max || undefined,
      payment_method: xSel(xF.meth),
      has_documents: xF.docs ? true : undefined,
      recurring: xSel(xF.rec) && (xF.rec === "rec" ? true : false),
      status: xSel(xFst),
      sort: this.sortParam(
        "xl",
        {
          date: "reference_date",
          title: "title",
          cat: "category",
          amt: "amount",
          st: "status",
        },
        "date",
        "desc",
      ),
    },
    (item) => xById.get(item.id),
  );
  const xLHd = {
    date: this.hd("xl", "date", "Data", "date", "desc"),
    title: this.hd("xl", "title", "Descrição", "date", "desc"),
    cat: this.hd("xl", "cat", "Categoria", "date", "desc"),
    amt: this.hd("xl", "amt", "Valor", "date", "desc"),
    st: this.hd("xl", "st", "Estado", "date", "desc"),
  };
  const xFSet = (k) => (e) => {
    const v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    this.setState((s) => ({
      xF: { ...(s.xF || {}), [k]: v },
      pgs: { ...s.pgs, xl: { ...((s.pgs || {}).xl || {}), p: 0 } },
    }));
  };
  const xFCount = [
    "cat",
    "from",
    "to",
    "min",
    "max",
    "meth",
    "docs",
    "rec",
  ].filter((k) => xF[k] && xF[k] !== "all").length;
  const XMETH = [
    "Transferência",
    "Numerário",
    "M-Pesa",
    "e-Mola",
    "Cartão",
    "Cheque",
    "Débito directo",
  ];
  // history modal
  let xh = {};
  if (S.xH) {
    const isC = S.xH.type === "cat",
      r = isC ? null : XR.find((y) => y.id === S.xH.id),
      c = XC[isC ? S.xH.id : r.cat];
    const l = XL.filter((e) => (isC ? e.cat === S.xH.id : e.recId === S.xH.id)),
      ll = l.filter((e) => e.status !== "cancel");
    const ms = XMN.slice(0, 10).map((_, i) =>
        xSum(ll.filter((e) => xm(e) === i + 1)),
      ),
      mx = Math.max(1, ...ms),
      lastP = ll
        .filter((e) => e.status === "paid")
        .sort((a, b) => b.paid.localeCompare(a.paid))[0];
    const hp = this.remotePager(
      "xh",
      "/expenses",
      {
        category: isC ? S.xH.id : undefined,
        recurring_expense_id: isC ? undefined : S.xH.id,
        sort: this.sortParam(
          "xh",
          { date: "reference_date", amt: "amount", title: "title" },
          "date",
          "desc",
        ),
      },
      (item) => xById.get(item.id),
      8,
    );
    xh = {
      title: isC ? c.label : r.title,
      sub: isC
        ? "Histórico da categoria · 2026"
        : "Recorrente · mensal, dia " + r.day + " · " + r.supplier,
      icon: c.icon,
      bg: c.bg,
      fg: c.fg,
      kpis: [
        ["Total 2026", fmt(xSum(ll))],
        ["Média mensal", fmt(xSum(ll) / 10)],
        ["Nº de despesas", String(ll.length)],
        ["Último pagamento", lastP ? xfd(lastP.paid, true) : "—"],
      ].map(([k, v]) => ({ k, v })),
      bars: ms.map((v, i) => ({
        label: XMS[i],
        h: Math.max(v ? 3 : 0, (v / mx) * 100) + "%",
        v: v ? xk(v) : "",
        title: XMN[i] + ": " + fmt(v),
      })),
      rows: hp.rows.map(xRow),
      pg: hp.pg,
      hd: {
        date: this.hd("xh", "date", "Data", "date", "desc"),
        title: this.hd("xh", "title", "Descrição", "date", "desc"),
        amt: this.hd("xh", "amt", "Valor", "date", "desc"),
      },
      empty: !l.length,
      isRec: !isC,
      toggleL: r
        ? r.active
          ? "Pausar recorrência"
          : "Retomar recorrência"
        : "",
      onToggle: () => {
        if (r) {
          r.active = !r.active;
          xBump(r.active ? "Recorrência retomada" : "Recorrência pausada");
        }
      },
    };
  }
  // detail modal
  let xd = {};
  const xdE = S.xDet && XL.find((e) => e.id === S.xDet);
  if (xdE) {
    const e = xdE,
      c = XC[e.cat],
      st = xst(e),
      s = XST[st],
      r = e.recId && XR.find((y) => y.id === e.recId);
    const log = [
      {
        t: r
          ? "Gerada automaticamente pela recorrência"
          : "Registada por Yolanda Mabunda",
        d: xfd(e.due < XT ? e.due : XT, true),
        icon: r ? "autorenew" : "add_circle",
      },
    ];
    if (st === "due" || st === "overdue")
      log.push({
        t: "Marcada como dívida · por pagar",
        d: xfd(e.due < XT ? e.due : XT, true),
        icon: "pending_actions",
      });
    if (st === "paid")
      log.push({
        t: "Paga via " + e.method + (e.ref ? " · " + e.ref : ""),
        d: xfd(e.paid, true),
        icon: "check_circle",
      });
    if (st === "cancel")
      log.push({
        t: "Cancelada · " + (e.reason || "sem motivo"),
        d: xfd(XT, true),
        icon: "block",
      });
    xd = {
      ...xActs(e),
      title: e.title,
      amtL: fmt(e.amt),
      stL: s[0],
      stBg: s[1],
      stFg: s[2],
      icon: c.icon,
      bg: c.bg,
      fg: c.fg,
      catL: c.label,
      rows: [
        ["Fornecedor", e.supplier || "—"],
        ["Vencimento", xfd(e.due, true)],
        ["Data de pagamento", e.paid ? xfd(e.paid, true) : "—"],
        ["Método", e.method || "—"],
        ["Referência", e.ref || "—"],
        ["Tipo", r ? "Recorrente · mensal, dia " + r.day : "Pontual"],
      ].map(([k, v]) => ({ k, v })),
      docs: e.docs.map((d, i) => ({
        name: d.name,
        size: d.size,
        icon: /\.(png|jpe?g|heic|webp)$/i.test(d.name)
          ? "image"
          : "description",
        onView: () => this.say("A abrir " + d.name),
        onRemove: () =>
          xUpd(
            e.id,
            { docs: e.docs.filter((_, j) => j !== i) },
            "Documento removido",
          ),
      })),
      hasDocs: e.docs.length > 0,
      noDocs: !e.docs.length,
      nDocs: e.docs.length ? "(" + e.docs.length + ")" : "",
      onAttach: (ev) => {
        const fs = Array.from(ev.target.files || []) as File[];
        if (!fs.length) return;
        xUpd(
          e.id,
          {
            docs: [
              ...e.docs,
              ...fs.map((f) => ({
                name: f.name,
                size: Math.max(1, Math.round(f.size / 1024)) + " KB",
              })),
            ],
          },
          fs.length +
            (fs.length === 1 ? " documento anexado" : " documentos anexados"),
        );
        ev.target.value = "";
      },
      notes: e.notes || "",
      onNotes: (ev) => {
        e.notes = ev.target.value;
        xBump();
      },
      log,
      isCancelSt: st === "cancel",
      reason: e.reason || "—",
      reasonNote: e.note || "",
      hasReasonNote: !!e.note,
      onUnpay: () =>
        xUpd(
          e.id,
          { status: "due", paid: "" },
          "Pagamento anulado · despesa volta a estar por pagar",
        ),
      onRestore: () =>
        xUpd(
          e.id,
          {
            status: r && e.due > XT ? "expected" : "due",
            reason: "",
            note: "",
          },
          "Despesa reposta",
        ),
      onCatHist: () =>
        this.setState({ xDet: null, xH: { type: "cat", id: e.cat } }),
      isRec: !!r,
      onRecHist: () =>
        r && this.setState({ xDet: null, xH: { type: "rec", id: r.id } }),
      onDup: () => {
        this.setState({
          xDet: null,
          expOpen: true,
          xn: {
            cat: e.cat,
            title: e.title,
            supplier: e.supplier || "",
            amt: String(e.amt),
            state: "paid",
            date: XT,
            due: XT,
            method: e.method || "Transferência",
            ref: "",
            rec: false,
            day: "5",
            docs: [],
            notes: "",
          },
        });
      },
    };
  }
  // pay / cancel modals
  const xp = S.xPay || {},
    xpE = S.xPay && XL.find((e) => e.id === S.xPay.id);
  const xpSet = (k) => (ev) => {
    const v = ev.target.value;
    this.setState((s) => ({ xPay: { ...s.xPay, [k]: v } }));
  };
  const xc = S.xCan || {},
    xcE = S.xCan && XL.find((e) => e.id === S.xCan.id);
  const xn = S.xn || XN0,
    xnSet = (k) => (ev) => {
      const v =
        ev.target.type === "checkbox" ? ev.target.checked : ev.target.value;
      this.setState((s) => ({
        xn: {
          ...(s.xn || XN0),
          [k]: v,
          _ocr: k === "title" || k === "amt" ? false : (s.xn || {})._ocr,
        },
      }));
    };
  const xnStates = [
    ["paid", "Já paga", "check_circle"],
    ["due", "Por pagar (dívida)", "pending_actions"],
  ].map(([id, label, icon]) => ({
    label,
    icon,
    onClick: () =>
      this.setState((s) => ({ xn: { ...(s.xn || XN0), state: id } })),
    bg: xn.state === id ? "#1F1A1C" : "#fff",
    fg: xn.state === id ? "#fff" : "#3D3538",
    bd: xn.state === id ? "#1F1A1C" : "#E3DCDE",
  }));
  const xnC = XC[xn.cat] || XCATS[0];

  // recurring
  const recRows = XR.map((r) => {
    const c = XC[r.cat],
      inst = XL.filter((e) => e.recId === r.id),
      cur = inst.find((e) => xm(e) === 10),
      cs = cur ? xst(cur) : null,
      last = inst
        .filter((e) => e.status === "paid")
        .sort((a, b) => b.paid.localeCompare(a.paid))[0];
    return {
      title: r.title,
      supplier: r.supplier,
      icon: c.icon,
      bg: c.bg,
      fg: c.fg,
      catL: c.label,
      amtL: (r.vari ? "≈ " : "") + fmt(r.amt),
      freq: "Mensal · dia " + r.day + (r.vari ? " · valor variável" : ""),
      op: r.active ? "1" : ".55",
      hasCur: !!cur && r.active,
      curL: cur
        ? cs === "paid"
          ? "Outubro · paga a " + xfd(cur.paid)
          : cs === "cancel"
            ? "Outubro · cancelada"
            : "Outubro · vence a " + xfd(cur.due)
        : "",
      curSt: cs ? XST[cs][0] : "",
      curBg: cs ? XST[cs][1] : "",
      curFg: cs ? XST[cs][2] : "",
      paused: !r.active,
      last: last
        ? "Último: " + xfd(last.paid, true) + " · " + fmt(last.amt)
        : "Sem pagamentos",
      ytd: fmt(xSum(inst.filter((e) => e.status === "paid"))),
      cur: cur
        ? xActs(cur)
        : { canPay: false, canDebt: false, canCancel: false },
      onHist: () => this.setState({ xH: { type: "rec", id: r.id } }),
      onToggle: () => {
        r.active = !r.active;
        xBump(
          r.active
            ? "Recorrência retomada"
            : "Recorrência pausada · não serão geradas novas despesas",
        );
      },
      toggleL: r.active ? "Pausar" : "Retomar",
      toggleIcon: r.active ? "pause" : "play_arrow",
    };
  });
  return {
    recRows,
    xTab,
    xTabs,
    xIsMonth: xTab === "month",
    xIsList: xTab === "list",
    xIsRec: xTab === "rec",
    xIsRep: xTab === "rep",
    xMonthL: XMN[xMo - 1] + " 2026",
    xIsNow: xMo === 10,
    xIsPast: xMo !== 10,
    xPrevM: () => this.setState({ xMonth: Math.max(1, xMo - 1) }),
    xNextM: () => this.setState({ xMonth: Math.min(10, xMo + 1) }),
    xPrevOp: xMo <= 1 ? ".3" : "1",
    xNextOp: xMo >= 10 ? ".3" : "1",
    xKpis,
    xPaidPct: xPaidPct + "%",
    xOpenPct: 100 - xPaidPct + "%",
    xProgL: fmt(xSum(mPaid)) + " pagos de " + fmt(mTot),
    xProgN: xPaidPct + "% do mês liquidado",
    xGroups,
    xNoGroups: !xGroups.length,
    xmpRows: xmpP.rows.map((e) => ({ ...xRow(e), method: e.method || "—" })),
    xmpPg: xmpP.pg,
    xmpTot: fmt(xSum(mPaid)),
    xmpN:
      mPaid.length + (mPaid.length === 1 ? " despesa paga" : " despesas pagas"),
    xmpEmpty: !mPaid.length,
    xNovL: fmt(xSum(novRec)),
    xNovN: novRec.length + " despesas recorrentes previstas para Novembro",
    mCatRows,
    xNoCats: !mCats.length,
    xMoreCats: mCats.length > 7,
    xMoreCatsL: S.xAllCats
      ? "Mostrar menos"
      : "Ver todas as " + mCats.length + " categorias",
    xStTabs,
    xRows: xLP.rows.map(xRow),
    xLPg: xLP.pg,
    xLHd,
    xEmpty: !xFilt.length,
    xFiltTot: fmt(xSum(xFilt.filter((e) => e.status !== "cancel"))),
    xFiltN: xFilt.length + (xFilt.length === 1 ? " despesa" : " despesas"),
    xF: {
      cat: xF.cat || "all",
      from: xF.from || "",
      to: xF.to || "",
      min: xF.min || "",
      max: xF.max || "",
      meth: xF.meth || "all",
      docs: !!xF.docs,
      rec: xF.rec || "all",
    },
    onXCat: xFSet("cat"),
    onXFrom: xFSet("from"),
    onXTo: xFSet("to"),
    onXMin: xFSet("min"),
    onXMax: xFSet("max"),
    onXMeth: xFSet("meth"),
    onXDocs: xFSet("docs"),
    onXRec: xFSet("rec"),
    xMethOpts: XMETH,
    xFCount: xFCount ? String(xFCount) : "",
    xFHas: xFCount > 0 || !!S.xq,
    xFBd: xFCount ? "#1F1A1C" : "#E3DCDE",
    xCatBd: xF.cat && xF.cat !== "all" ? "#1F1A1C" : "#E3DCDE",
    xExport: () =>
      this.exportDocument("xlsx", {
        title: "Despesas",
        subtitle:
          tn.name +
          " · " +
          tn.city +
          " · " +
          xFilt.length +
          (xFilt.length === 1 ? " despesa" : " despesas") +
          (xFCount || S.xq ? " (lista filtrada)" : ""),
        fileName: safeFileName("despesas-" + tn.city),
        sections: [
          {
            kind: "table",
            title: "Despesas",
            columns: [
              "Despesa",
              "Fornecedor",
              "Categoria",
              "Valor",
              "Vencimento",
              "Pago em",
              "Estado",
              "Método",
              "Referência",
              "Recorrente",
            ],
            rows: xFilt.map((e) => [
              e.title,
              e.supplier || "",
              XC[e.cat]?.label || e.cat,
              fmt(e.amt),
              e.due || "",
              e.paid || "",
              XST[xst(e)]?.[0] || e.status,
              e.method || "",
              e.ref || "",
              e.recId ? "Sim" : "Não",
            ]),
          },
        ],
      }),
    xh,
    xdOpen: !!xdE,
    xd,
    xpOpen: !!xpE,
    xp: {
      amt: xp.amt,
      date: xp.date,
      method: xp.method,
      ref: xp.ref,
      title: xpE ? xpE.title : "",
      sub: xpE ? (xpE.supplier || "") + " · vence a " + xfd(xpE.due, true) : "",
      docs: (xp.docs || []).map((d) => ({ name: d.name })),
      hasDocs: !!(xp.docs || []).length,
    },
    onXpAmt: xpSet("amt"),
    onXpDate: xpSet("date"),
    onXpMeth: xpSet("method"),
    onXpRef: xpSet("ref"),
    confirmXP: () => {
      const a = parseNumber(xp.amt);
      if (!a) {
        this.say("Indique o valor pago");
        return;
      }
      const xpError = firstError(
        numberError("Valor pago", xp.amt, IR.expenseAmount),
        dateError("Data do pagamento", xp.date, { max: XT }),
        textError("Referência", xp.ref, IR.expenseReference),
      );
      if (xpError) {
        this.say(xpError);
        return;
      }
      const e = xpE;
      Object.assign(e, {
        status: "paid",
        paid: xp.date || XT,
        amt: a,
        method: xp.method,
        ref: (xp.ref || "").trim(),
        docs: [...e.docs, ...(xp.docs || [])],
      });
      this.setState((s) => ({ xPay: null, xv: (s.xv || 0) + 1 }));
      this.say("Pagamento confirmado · " + e.title + " · " + fmt(a));
    },
    xcOpen: !!xcE,
    xc: {
      reason: xc.reason,
      note: xc.note,
      title: xcE ? xcE.title : "",
      sub: xcE ? fmt(xcE.amt) + " · " + xfd(xcE.due, true) : "",
    },
    confirmXC: () => {
      const xcError = textError("Nota", xc.note, IR.expenseNote);
      if (xcError) {
        this.say(xcError);
        return;
      }
      Object.assign(xcE, {
        status: "cancel",
        reason: xc.reason,
        note: (xc.note || "").trim(),
      });
      this.setState((s) => ({ xCan: null, xv: (s.xv || 0) + 1 }));
      this.say("Despesa cancelada · " + xc.reason);
    },
    xn: {
      ...xn,
      recOn: !!xn.rec,
      isPaid: xn.state === "paid",
      isDue: xn.state === "due",
      docs: (xn.docs || []).map((d, i) => ({
        name: d.name,
        size: d.size,
        onRemove: () =>
          this.setState((s) => ({
            xn: { ...s.xn, docs: s.xn.docs.filter((_, j) => j !== i) },
          })),
      })),
      hasDocs: !!(xn.docs || []).length,
      titleBg: xn._ocr ? "#FFF8E8" : "#F5F2F3",
      icon: xnC.icon,
      cBg: xnC.bg,
      cFg: xnC.fg,
    },
    xnStates,
    xMethOpts2: XMETH,
    onXnCat: xnSet("cat"),
    onXnTitle: xnSet("title"),
    onXnSup: xnSet("supplier"),
    onXnAmt: xnSet("amt"),
    onXnDate: xnSet("date"),
    onXnDue: xnSet("due"),
    onXnMeth: xnSet("method"),
    onXnRef: xnSet("ref"),
    onXnRec: xnSet("rec"),
    onXnDay: xnSet("day"),
    onXnNotes: xnSet("notes"),
    saveExpense: () => {
      const a = parseNumber(xn.amt);
      if (!xn.title.trim() || !a) {
        this.say("Preencha a descrição e o valor");
        return;
      }
      const xnPaid = xn.state === "paid";
      const xnError = firstError(
        textError("Descrição", xn.title, IR.expenseTitle),
        textError("Fornecedor", xn.supplier, IR.expenseSupplier),
        numberError("Valor", xn.amt, IR.expenseAmount),
        xnPaid
          ? dateError("Data do pagamento", xn.date, { max: XT })
          : dateError("Data de vencimento", xn.due),
        xnPaid ? textError("Referência", xn.ref, IR.expenseReference) : "",
        xn.rec ? numberError("Dia do mês", xn.day, IR.dayOfMonth, false) : "",
        textError("Notas", xn.notes, IR.expenseNotes),
      );
      if (xnError) {
        this.say(xnError);
        return;
      }
      let recId = "";
      if (xn.rec) {
        recId = "r" + Date.now();
        XR.push({
          id: recId,
          cat: xn.cat,
          title: xn.title.trim(),
          supplier: xn.supplier.trim(),
          amt: a,
          day: Math.min(28, Math.max(1, +xn.day || 1)),
          method: xn.method,
          vari: false,
          start: 10,
          active: true,
        });
      }
      const paid = xn.state === "paid",
        due = paid ? xn.date || XT : xn.due || XT;
      XL.push({
        id: "n" + Date.now(),
        cat: xn.cat,
        title: xn.title.trim(),
        supplier: xn.supplier.trim(),
        amt: a,
        due,
        paid: paid ? due : "",
        method: paid ? xn.method : "",
        ref: paid ? xn.ref.trim() : "",
        status: paid ? "paid" : recId && due > XT ? "expected" : "due",
        recId,
        docs: xn.docs || [],
        notes: xn.notes || "",
        reason: "",
        note: "",
      });
      this.setState((s) => ({
        expOpen: false,
        xn: XN0,
        xv: (s.xv || 0) + 1,
      }));
      this.say(
        paid
          ? "Despesa registada como paga"
          : "Dívida registada · vence a " + xfd(due, true),
      );
    },
  };
}
