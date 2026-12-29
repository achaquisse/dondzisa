import { DEFAULT_REPORT_RANGE, shiftMonth } from "../data/insights.ts";
import { safeFileName } from "../data/reportExport.ts";
import type { ExportDocument } from "../data/reportExport.ts";
import type { Logic } from "../logic.ts";

/**
 * The tabs shared by the reports screen and its Mensalidades section, which is
 * the payments screen.
 */
export function reportTabs(this: Logic, S: Record<string, any>) {
  const onPayments = S.screen === "payments";
  return [
    ["payments", "Mensalidades"],
    ["fin", "Facturação"],
    ["desp", "Despesas"],
    ["insc", "Inscrições"],
    ["desist", "Desistências"],
    ["acad", "Académico"],
  ].map(([id, label]) => {
    const active =
      id === "payments" ? onPayments : !onPayments && S.repTab === id;
    return {
      label,
      active,
      onClick: () =>
        id === "payments"
          ? this.go("payments")
          : onPayments
            ? this.go("reports", { repTab: id })
            : this.setState({ repTab: id }),
      bg: active ? "#FDECEF" : "transparent",
      fg: active ? "#B50F35" : "#6E6668",
    };
  });
}

/**
 * Reports screen: every report tab, its period and exports.
 *
 * Called by Logic.renderVals only while this part of the app is visible;
 * `ctx` carries the shared values it reads from the base view model.
 */
export function reportsView(this: Logic, ctx: Record<string, any>) {
  const {
    S,
    XC,
    XMN,
    XMS,
    amountOf,
    catAgg,
    dayLabel,
    fmt,
    live,
    monthLong,
    monthShort,
    tn,
    xRow,
    xSum,
    xk,
  } = ctx;

  // Report date range (months, YYYY-MM); the default is the last six closed months.
  const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
  const repFrom = MONTH_RE.test(S.repFrom || "")
    ? S.repFrom
    : DEFAULT_REPORT_RANGE.from;
  const repTo = MONTH_RE.test(S.repTo || "")
    ? S.repTo
    : DEFAULT_REPORT_RANGE.to;
  const lastMonth = DEFAULT_REPORT_RANGE.to;
  const lastYear = lastMonth.slice(0, 4);
  const rangePresets = [
    ["Últimos 3 meses", shiftMonth(lastMonth, -2), lastMonth],
    ["Últimos 6 meses", shiftMonth(lastMonth, -5), lastMonth],
    ["Últimos 12 meses", shiftMonth(lastMonth, -11), lastMonth],
    ["Este ano", lastYear + "-01", lastMonth],
    [
      "Ano anterior",
      Number(lastYear) - 1 + "-01",
      Number(lastYear) - 1 + "-12",
    ],
  ].map(([label, from, to]) => ({
    label,
    active: from === repFrom && to === repTo,
    onClick: () =>
      this.setState({ repFrom: from, repTo: to, repRangeOpen: false }),
  }));
  const monthYear = (m) => monthShort(m) + " " + m.slice(0, 4);
  const repMonths =
    (Number(repTo.slice(0, 4)) - Number(repFrom.slice(0, 4))) * 12 +
    Number(repTo.slice(5, 7)) -
    Number(repFrom.slice(5, 7)) +
    1;
  const repRangeLabel =
    repFrom.slice(0, 4) === repTo.slice(0, 4)
      ? (repFrom === repTo ? "" : monthShort(repFrom) + " – ") +
        monthYear(repTo)
      : monthYear(repFrom) + " – " + monthYear(repTo);
  // report: same period as the other reports (repFrom..repTo)
  const xRCat = S.xRCat || "all";
  const xym = (e) => String(e.due || "").slice(0, 7);
  const repMonthList = [];
  for (let m = repFrom; m <= repTo; m = shiftMonth(m, 1)) repMonthList.push(m);
  const span = repMonthList.length;
  const prevMonthList = repMonthList.map((m) => shiftMonth(m, -span));
  const multiYear = repFrom.slice(0, 4) !== repTo.slice(0, 4);
  const ymName = (ym) =>
    XMN[+ym.slice(5, 7) - 1] + (multiYear ? " " + ym.slice(0, 4) : "");
  const rIn = (e) => xRCat === "all" || e.cat === xRCat;
  const rL = live.filter((e) => repMonthList.includes(xym(e)) && rIn(e)),
    prevL = live.filter((e) => prevMonthList.includes(xym(e)) && rIn(e));
  const mData = repMonthList.map((ym) => {
    const l = rL.filter((e) => xym(e) === ym);
    return {
      ym,
      m: +ym.slice(5, 7),
      paid: xSum(l.filter((e) => e.status === "paid")),
      open: xSum(l.filter((e) => e.status !== "paid")),
    };
  });
  const mMaxR = Math.max(1, ...mData.map((d) => d.paid + d.open)),
    rTot = xSum(rL),
    rPrev = xSum(prevL),
    rD = rPrev ? Math.round(((rTot - rPrev) / rPrev) * 100) : null;
  const rCats = catAgg(rL),
    topM = mData.reduce(
      (a, d) => (d.paid + d.open > a.paid + a.open ? d : a),
      mData[0],
    );
  const xRepKpis = [
    [
      "Total no período",
      fmt(rTot),
      rD === null
        ? "Sem período anterior comparável"
        : (rD >= 0 ? "+" : "−") + Math.abs(rD) + "% face ao período anterior",
    ],
    ["Média mensal", fmt(rTot / span), span + (span === 1 ? " mês" : " meses")],
    [
      "Maior categoria",
      rCats[0] ? rCats[0].label : "—",
      rCats[0]
        ? fmt(rCats[0].sum) +
          " · " +
          Math.round((rCats[0].sum / (rTot || 1)) * 100) +
          "%"
        : "",
    ],
    ["Mês mais caro", ymName(topM.ym), fmt(topM.paid + topM.open)],
  ].map(([label, val, sub]) => ({ label, val, sub }));
  const xRepBars = mData.map((d) => ({
    label: XMS[d.m - 1] + (multiYear ? " " + d.ym.slice(2, 4) : ""),
    tot: xk(d.paid + d.open),
    hPaid: (d.paid / mMaxR) * 100 + "%",
    hOpen: (d.open / mMaxR) * 100 + "%",
    title:
      ymName(d.ym) + " · pago " + fmt(d.paid) + " · por pagar " + fmt(d.open),
    fw: d.ym === repTo ? "600" : "400",
  }));
  const rcMax = rCats.length ? rCats[0].sum : 1;
  const xRepCats = rCats.map((c) => {
    const pv = xSum(prevL.filter((e) => e.cat === c.id)),
      d = pv ? Math.round(((c.sum - pv) / pv) * 100) : null;
    return {
      label: c.label,
      icon: c.icon,
      bg: c.bg,
      fg: c.fg,
      sumL: fmt(c.sum),
      pct: (c.sum / rcMax) * 100 + "%",
      share: Math.round((c.sum / (rTot || 1)) * 100) + "%",
      avg: fmt(c.sum / span),
      n: String(c.n),
      delta: d === null ? "novo" : (d >= 0 ? "+" : "−") + Math.abs(d) + "%",
      dFg:
        d === null
          ? "#6E6668"
          : d > 10
            ? "#B50F35"
            : d < -10
              ? "#1E6B43"
              : "#6E6668",
      onClick: () => this.setState({ xH: { type: "cat", id: c.id } }),
    };
  });
  const rRec = xSum(rL.filter((e) => e.recId)),
    rOne = rTot - rRec;
  const xTopOne = rL
    .filter((e) => !e.recId)
    .sort((a, b) => b.amt - a.amt)
    .slice(0, 5)
    .map(xRow);
  /** The expenses report as an export document. */
  const expenseDocument = (): ExportDocument => {
    const periodName = repRangeLabel;
    const catName =
      xRCat === "all" ? "Todas as categorias" : XC[xRCat]?.label || xRCat;
    return {
      title: "Relatório de despesas",
      subtitle: [tn.name + " · " + tn.city, periodName, catName].join(" · "),
      fileName: safeFileName(
        "relatorio-despesas-" +
          repFrom +
          "-a-" +
          repTo +
          (xRCat === "all" ? "" : "-" + xRCat),
      ),
      sections: [
        {
          kind: "kpis",
          title: "Indicadores",
          rows: [
            ...xRepKpis.map((k) => ({
              label: k.label,
              value: k.val,
              note: k.sub,
            })),
            {
              label: "Despesas recorrentes",
              value: fmt(rRec),
              note: Math.round((rRec / (rTot || 1)) * 100) + "% do total",
            },
            {
              label: "Despesas pontuais",
              value: fmt(rOne),
              note: Math.round((rOne / (rTot || 1)) * 100) + "% do total",
            },
          ],
        },
        {
          kind: "table",
          title: "Despesas por mês",
          columns: ["Mês", "Pago", "Por pagar", "Total"],
          rows: mData.map((d) => [
            ymName(d.ym),
            fmt(d.paid),
            fmt(d.open),
            fmt(d.paid + d.open),
          ]),
        },
        {
          kind: "table",
          title: "Por categoria",
          columns: [
            "Categoria",
            "Total",
            "% do total",
            "Média mensal",
            "Despesas",
            "Variação",
          ],
          rows: xRepCats.map((c) => [
            c.label,
            c.sumL,
            c.share,
            c.avg,
            Number(c.n),
            c.delta,
          ]),
        },
        {
          kind: "table",
          title: "Maiores despesas pontuais",
          columns: [
            "Despesa",
            "Fornecedor",
            "Categoria",
            "Data",
            "Valor",
            "Estado",
          ],
          rows: xTopOne.map((e) => [
            e.title,
            e.supplier,
            e.catL,
            e.dateFull,
            e.amtL,
            e.stL,
          ]),
        },
      ],
    };
  };
  // reports
  const RT = S.repTab;
  const repTabs = reportTabs.call(this, S);
  const REPORT_PATHS = {
    fin: "financial",
    desp: "financial",
    insc: "enrolments",
    desist: "dropouts",
    acad: "academic",
  };
  const RD: Record<string, any> =
    (S.screen === "reports" &&
      RT !== "desp" &&
      this.remoteResource("report", "/reports/" + REPORT_PATHS[RT], {
        from: repFrom,
        to: repTo,
      })) ||
    {};
  const RX: Record<string, any> = RD.id === REPORT_PATHS[RT] ? RD : {};
  const periodL = RX.period_from
    ? RX.period_from.slice(0, 4) === RX.period_to.slice(0, 4)
      ? monthShort(RX.period_from) +
        "–" +
        monthShort(RX.period_to) +
        " " +
        RX.period_to.slice(0, 4)
      : monthShort(RX.period_from) +
        " " +
        RX.period_from.slice(0, 4) +
        " – " +
        monthShort(RX.period_to) +
        " " +
        RX.period_to.slice(0, 4)
    : "";
  const pct = (v) =>
    v === null || v === undefined ? "—" : String(v).replace(".", ",") + "%";
  const plural = (n, one, many) => n + " " + (n === 1 ? one : many);
  const barsOf = (rows, a, b, top, scale?: number) => {
    const max =
      scale || Math.max(1, ...rows.flatMap((r) => [a(r), b(r)])) * 1.1;
    return rows.map((r) => ({
      m: monthShort(r.month),
      month: r.month,
      va: a(r),
      vb: b(r),
      top: top(r),
      hA: (a(r) / max) * 100 + "%",
      hB: (b(r) / max) * 100 + "%",
    }));
  };
  const emptyReport = {
    k: [],
    ct: "",
    la: "",
    lb: "",
    bars: [],
    bt: "",
    br: [],
    tt: "",
    cols: [],
    rows: [],
  };
  const R = !RX.id
    ? emptyReport
    : RX.id === "financial"
      ? {
          k: [
            [
              "Receita total",
              fmt(amountOf(RX.income)),
              amountOf(RX.previous_income)
                ? (amountOf(RX.income) >= amountOf(RX.previous_income)
                    ? "+"
                    : "") +
                  Math.round(
                    ((amountOf(RX.income) - amountOf(RX.previous_income)) /
                      amountOf(RX.previous_income)) *
                      100,
                  ) +
                  "% vs " +
                  (repMonths === 1
                    ? "o mês anterior"
                    : "os " + repMonths + " meses anteriores")
                : periodL,
              "#1E6B43",
            ],
            [
              "Despesas",
              fmt(amountOf(RX.expenses)),
              amountOf(RX.income)
                ? Math.round(
                    (amountOf(RX.expenses) / amountOf(RX.income)) * 100,
                  ) + "% da receita"
                : periodL,
              "#6E6668",
            ],
            [
              "Resultado",
              fmt(amountOf(RX.result)),
              amountOf(RX.income)
                ? "Margem " +
                  Math.round(
                    (amountOf(RX.result) / amountOf(RX.income)) * 100,
                  ) +
                  "%"
                : periodL,
              amountOf(RX.result) >= 0 ? "#1E6B43" : "#B50F35",
            ],
            [
              "Anulado / incobrável",
              fmt(-amountOf(RX.written_off)),
              amountOf(RX.invoiced)
                ? pct(
                    Math.round(
                      (amountOf(RX.written_off) / amountOf(RX.invoiced)) * 1000,
                    ) / 10,
                  ) + " do facturado"
                : periodL,
              "#B50F35",
            ],
            [
              "Descontos concedidos",
              fmt(-amountOf(RX.discounts)),
              RX.discount_count
                ? RX.discount_count +
                  (RX.discount_count === 1 ? " cobrança" : " cobranças") +
                  (RX.discount_free_count
                    ? " · " + RX.discount_free_count + " isenta(s)"
                    : "")
                : "Nenhum desconto no período",
              "#1E6B43",
            ],
          ],
          ct: "Receitas vs despesas por mês",
          la: "Receitas",
          lb: "Despesas",
          bars: barsOf(
            RX.monthly,
            (r) => amountOf(r.income),
            (r) => amountOf(r.expenses),
            (r) => Math.round(amountOf(r.income) / 1000) + "k",
          ),
          bt: "Receita por curso",
          br: RX.by_course.map((c) => [
            c.course_name,
            amountOf(c.amount),
            "#E8183F",
          ]),
          tt: "Cobrança por turma · " + monthLong(RX.by_class[0]?.month),
          cols: ["Turma", "Esperado", "Pago", "Em falta", "% pago"],
          rows: RX.by_class.map((c) => ({
            a: c.class_label,
            b: fmt(amountOf(c.expected)),
            c: fmt(amountOf(c.paid)),
            d: fmt(amountOf(c.outstanding)),
            e: pct(c.paid_rate === null ? null : Math.round(c.paid_rate)),
            eFg:
              c.paid_rate === null
                ? "#6E6668"
                : c.paid_rate >= 90
                  ? "#1E6B43"
                  : c.paid_rate >= 75
                    ? "#1F1A1C"
                    : "#8A4B00",
          })),
        }
      : RX.id === "enrolments"
        ? {
            k: [
              [
                "Novas inscrições",
                String(RX.new_enrolment_count),
                periodL,
                "#6E6668",
              ],
              [
                "Taxas de inscrição",
                fmt(amountOf(RX.enrolment_fee_total)),
                RX.enrolment_fee_count +
                  " × " +
                  fmt(amountOf(RX.enrolment_fee)),
                "#6E6668",
              ],
              [
                "Re-inscrições",
                String(RX.re_enrolment_count),
                "Alunos que voltaram",
                "#1E6B43",
              ],
              [
                "Género",
                RX.active_student_count
                  ? Math.round(
                      (RX.female_count / RX.active_student_count) * 100,
                    ) +
                    "% F · " +
                    Math.round(
                      (RX.male_count / RX.active_student_count) * 100,
                    ) +
                    "% M"
                  : "—",
                plural(RX.active_student_count, "activo", "activos"),
                "#6E6668",
              ],
            ],
            ct: "Inscrições por mês",
            la: "Novas",
            lb: "Re-inscrições",
            bars: barsOf(
              RX.monthly,
              (r) => r.new_enrolment_count,
              (r) => r.re_enrolment_count,
              (r) => r.new_enrolment_count + r.re_enrolment_count,
            ),
            bt: "Estudantes activos por curso",
            br: RX.by_course.map((c) => [
              c.course_name,
              c.student_count,
              "#E8183F",
            ]),
            tt: "Estudantes por turma",
            cols: [
              "Turma",
              "Estudantes",
              "Femininos",
              "Masculinos",
              "Ocupação",
            ],
            rows: RX.by_class.map((c) => ({
              a: c.class_label,
              b: c.student_count,
              c: c.female_count,
              d: c.male_count,
              e: pct(
                c.occupancy_rate === null ? null : Math.round(c.occupancy_rate),
              ),
              eFg: "#1F1A1C",
            })),
          }
        : RX.id === "dropouts"
          ? {
              k: [
                ["Desistências", String(RX.dropout_count), periodL, "#6E6668"],
                [
                  "Taxa de desistência",
                  pct(RX.dropout_rate),
                  "Sobre todos os estudantes",
                  "#6E6668",
                ],
                [
                  "Receita perdida (est.)",
                  fmt(amountOf(RX.lost_revenue)),
                  "Mensalidades futuras anuladas",
                  "#B50F35",
                ],
                [
                  "Tempo médio até desistir",
                  RX.average_weeks_to_dropout === null
                    ? "—"
                    : plural(RX.average_weeks_to_dropout, "semana", "semanas"),
                  "Após o início da turma",
                  "#6E6668",
                ],
              ],
              ct: "Desistências por mês",
              la: "Desistências",
              lb: "Em risco (mensalidades em atraso)",
              bars: barsOf(
                RX.monthly,
                (r) => r.dropout_count,
                (r) => r.at_risk_count,
                (r) => r.dropout_count,
              ),
              bt: "Motivos declarados",
              br: RX.by_reason.map((r) => [
                r.reason,
                String(r.count),
                "#E8183F",
                r.count,
              ]),
              tt: "Registo de desistências",
              cols: ["Estudante", "Turma", "Data", "Motivo", "Valor em dívida"],
              rows: RX.entries.map((e) => ({
                a: e.student_name,
                b: e.class_label,
                c: dayLabel(e.date),
                d: e.reason || "Sem motivo",
                e: amountOf(e.outstanding) ? fmt(amountOf(e.outstanding)) : "—",
                eFg: amountOf(e.outstanding) ? "#B50F35" : "#6E6668",
              })),
            }
          : {
              k: [
                [
                  "Presença média",
                  pct(RX.attendance_rate),
                  "Turmas activas",
                  "#1E6B43",
                ],
                [
                  "Taxa de aprovação",
                  pct(RX.pass_rate),
                  RX.pass_rate === null
                    ? "Sem exames lançados"
                    : "Estudantes avaliados",
                  "#1E6B43",
                ],
                [
                  "Média de frequência",
                  RX.average_score === null
                    ? "—"
                    : String(RX.average_score).replace(".", ","),
                  "Escala 0–20",
                  "#6E6668",
                ],
                [
                  "Exames agendados",
                  String(RX.upcoming_exam_count),
                  "Próximos 30 dias",
                  "#6E6668",
                ],
              ],
              ct: "Presença vs aprovação por turma",
              la: "Presença %",
              lb: "Aprovação %",
              bars: RX.by_class.slice(0, 8).map((c) => ({
                m: c.class_label.split(" · ").pop(),
                top: pct(
                  c.attendance_rate === null
                    ? null
                    : Math.round(c.attendance_rate),
                ),
                hA: (c.attendance_rate || 0) + "%",
                hB: (c.pass_rate || 0) + "%",
              })),
              bt: "Presença por turma",
              br: RX.by_class
                .filter((c) => c.attendance_rate !== null)
                .slice(0, 6)
                .map((c) => [
                  c.class_label,
                  pct(Math.round(c.attendance_rate)),
                  "#E8183F",
                  c.attendance_rate,
                ]),
              tt: "Resultados por turma",
              cols: ["Turma", "Avaliados", "Média", "Aprovados", "Taxa"],
              rows: RX.by_class.map((c) => ({
                a: c.class_label,
                b: c.assessed_count,
                c:
                  c.average_score === null
                    ? "—"
                    : c.average_score.toFixed(1).replace(".", ","),
                d: c.passed_count,
                e: pct(c.pass_rate === null ? null : Math.round(c.pass_rate)),
                eFg:
                  c.pass_rate === null
                    ? "#6E6668"
                    : c.pass_rate >= 80
                      ? "#1E6B43"
                      : "#8A4B00",
              })),
            };
  const repDiscTotal = amountOf(RX.discounts) || 0;
  const repDiscRows =
    RT === "fin"
      ? (RX.by_discount_reason || []).map((row) => ({
          reason: row.reason,
          count: row.count,
          amountL: fmt(amountOf(row.amount)),
          share: repDiscTotal
            ? Math.round((amountOf(row.amount) / repDiscTotal) * 100) + "%"
            : "—",
          pct: repDiscTotal
            ? (amountOf(row.amount) / repDiscTotal) * 100 + "%"
            : "0%",
        }))
      : [];
  /** The open report (Facturação, Inscrições, ...) as an export document. */
  const reportDocument = (): ExportDocument => {
    const tabName =
      {
        fin: "Facturação",
        insc: "Inscrições",
        desist: "Desistências",
        acad: "Académico",
      }[RT] || "Relatório";
    const money = RT === "fin";
    const value = (n) => (money ? fmt(n) : n);
    const keys = "abcdefghij".slice(0, (R.cols || []).length).split("");
    const sections: ExportDocument["sections"] = [];
    if (R.k.length)
      sections.push({
        kind: "kpis",
        title: "Indicadores",
        rows: R.k.map(([label, val, sub]) => ({
          label,
          value: val,
          note: sub || "",
        })),
      });
    if ((R.bars || []).length)
      sections.push({
        kind: "table",
        title: R.ct || "Evolução mensal",
        columns: ["Mês", R.la || "Série A", R.lb || "Série B"],
        rows: R.bars.map((bar) => [
          monthLong(bar.month) + " " + String(bar.month).slice(0, 4),
          value(bar.va),
          value(bar.vb),
        ]),
      });
    if (R.br.length)
      sections.push({
        kind: "table",
        title: R.bt || "Repartição",
        columns: ["Categoria", money ? "Valor" : "Estudantes"],
        rows: R.br.map(([name, v, , raw]) => [
          name,
          typeof v === "number" ? value(v) : (raw ?? v),
        ]),
      });
    if (repDiscRows.length)
      sections.push({
        kind: "table",
        title: "Descontos por motivo",
        columns: ["Motivo", "Cobranças", "Valor", "% dos descontos"],
        rows: repDiscRows.map((row) => [
          row.reason,
          row.count,
          row.amountL,
          row.share,
        ]),
      });
    if ((R.rows || []).length)
      sections.push({
        kind: "table",
        title: R.tt || "Detalhe",
        columns: R.cols,
        rows: R.rows.map((row) => keys.map((key) => row[key])),
      });
    return {
      title: tabName,
      subtitle: tn.name + " · " + tn.city + " · " + repRangeLabel,
      fileName: safeFileName(
        "relatorio-" + tabName + "-" + repFrom + "-a-" + repTo,
      ),
      sections,
    };
  };
  const brMax = Math.max(
    1,
    ...R.br.map((b) => (typeof b[1] === "number" ? b[1] : b[3])),
  );
  const repBreak = R.br.map(([name, v, color, raw]) => {
    const n = typeof v === "number" ? v : raw;
    return {
      name,
      val:
        typeof v === "number" ? (RT === "fin" ? fmt(v) : v + " estudantes") : v,
      color,
      pct: (n / brMax) * 100 + "%",
    };
  });
  return {
    xRCatV: xRCat,
    xRepKpis,
    xRepBars,
    xRepMaxL: xk(mMaxR),
    xRepMidL: xk(Math.round(mMaxR / 2)),
    xRepCats,
    xRepNoCats: !xRepCats.length,
    xRecL: fmt(rRec),
    xOneL: fmt(rOne),
    xRecPct: Math.round((rRec / (rTot || 1)) * 100) + "%",
    xOnePct: Math.round((rOne / (rTot || 1)) * 100) + "%",
    xTopOne,
    xNoTop: !xTopOne.length,
    xPdf: () => this.exportDocument("pdf", expenseDocument()),
    xXls: () => this.exportDocument("xlsx", expenseDocument()),
    repIsDesp: RT === "desp",
    repIsStd: RT !== "desp",
    repTabs,
    repKpis: R.k.map(([label, val, sub, subFg]) => ({
      label,
      val,
      sub,
      subFg,
    })),
    repChartTitle: R.ct,
    repLegA: R.la,
    repLegB: R.lb,
    repBars: R.bars,
    repBreakTitle: R.bt,
    repBreak,
    repTableTitle: R.tt,
    repDiscRows,
    repHasDisc: repDiscRows.length > 0,
    repDiscTotalL: fmt(repDiscTotal),
    repCols: R.cols,
    repRows: R.rows,
    exportPdf: () => this.exportDocument("pdf", reportDocument()),
    exportXls: () => this.exportDocument("xlsx", reportDocument()),
    repRangeLabel,
    toggleRepRange: () =>
      this.setState({
        repRangeOpen: !S.repRangeOpen,
        repDraft: { from: repFrom, to: repTo },
      }),
    rangePresets,
    repDraftFrom: S.repDraft?.from ?? repFrom,
    repDraftTo: S.repDraft?.to ?? repTo,
    repRangeMax: lastMonth,
    applyRepRange: () => {
      const from = S.repDraft?.from ?? repFrom;
      const to = S.repDraft?.to ?? repTo;
      if (!MONTH_RE.test(from) || !MONTH_RE.test(to)) {
        this.say("Escolha o mês de início e o mês de fim");
        return;
      }
      if (from > to) {
        this.say("O mês de início deve ser anterior ao mês de fim");
        return;
      }
      let months = 1;
      for (let m = from; m < to && months <= 24; m = shiftMonth(m, 1)) months++;
      if (months > 24) {
        this.say("Escolha um intervalo de no máximo 24 meses");
        return;
      }
      this.setState({ repFrom: from, repTo: to, repRangeOpen: false });
    },
  };
}
