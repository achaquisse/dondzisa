import type { Logic } from "../logic.ts";
import { todayIso } from "../data/today.ts";

/**
 * Dashboard (manager and teacher views) and the receipt of a recent payment
 * (`rcDash`).
 *
 * Called by Logic.renderVals only while this part of the app is visible;
 * `ctx` carries the shared values it reads from the base view model.
 */
export function dashboardView(this: Logic, ctx: Record<string, any>) {
  const {
    DB,
    LONG_MONTHS,
    S,
    TD,
    amountOf,
    dayLabel,
    fmt,
    monthLong,
    monthShort,
  } = ctx;

  const DK = DB.kpis || {};
  const monthsRaw: Array<[string, number, number]> = (
    DB.monthly_totals || []
  ).map((x) => [monthShort(x.month), amountOf(x.income), amountOf(x.expenses)]);
  const mx = Math.max(1, ...monthsRaw.flatMap(([, a, b]) => [a, b])) * 1.1;
  const months = monthsRaw.map(([m, a, b]) => ({
    m,
    hInc: (a / mx) * 100 + "%",
    hExp: (b / mx) * 100 + "%",
    incL: fmt(a),
    expL: fmt(b),
  }));
  const incNow = amountOf(DK.income),
    incPrev = amountOf(DK.previous_income),
    prevMonth = DB.month ? LONG_MONTHS[(+DB.month.slice(5, 7) + 10) % 12] : "";
  const incDelta = incPrev
    ? Math.round(((incNow - incPrev) / incPrev) * 100)
    : null;
  const kpis = (
    DB.kpis
      ? [
          [
            "Receita de " + monthLong(DB.month),
            fmt(incNow),
            incDelta === null
              ? "Sem receita em " + prevMonth
              : (incDelta >= 0 ? "+" : "") + incDelta + "% vs " + prevMonth,
            incDelta === null || incDelta >= 0 ? "#1E6B43" : "#B50F35",
            "trending_up",
          ],
          [
            "Despesas de " + monthLong(DB.month),
            fmt(amountOf(DK.expenses)),
            "Saldo " + fmt(amountOf(DK.balance)),
            "#6E6668",
            "receipt_long",
          ],
          [
            "Mensalidades em atraso",
            fmt(amountOf(DK.overdue)),
            DK.overdue_student_count +
              (DK.overdue_student_count === 1 ? " estudante" : " estudantes"),
            "#8A4B00",
            "warning",
          ],
          [
            "Estudantes activos",
            String(DK.active_student_count),
            DK.new_enrolment_count +
              " novas inscrições · " +
              DK.dropout_count +
              (DK.dropout_count === 1 ? " desistência" : " desistências"),
            "#6E6668",
            "groups",
          ],
        ]
      : []
  ).map(([label, val, sub, subFg, icon], k) => ({
    label,
    val,
    sub,
    subFg,
    icon,
    hint: [
      "Ver relatório financeiro",
      "Ver despesas",
      "Ver mensalidades em atraso",
      "Ver relatório de inscrições",
    ][k],
    onClick: [
      () => this.go("reports", { repTab: "fin" }),
      () => this.go("expenses", { expCat: "all" }),
      () => this.goLatePayments(),
      () => this.go("reports", { repTab: "insc" }),
    ][k],
  }));
  const stMap = {
    done: ["Concluída", "#F3EEEF", "#6E6668"],
    in_progress: ["A decorrer", "#E6F4EC", "#1E6B43"],
    upcoming: ["A seguir", "#FDECEF", "#B50F35"],
  };
  const today = (DB.todays_classes || []).map((c) => {
    const m = stMap[c.status] || stMap.upcoming;
    return {
      start: String(c.time_slot_label).slice(0, 5),
      name: c.name,
      prof: c.teacher_name,
      room: c.room,
      st: m[0],
      stBg: m[1],
      stFg: m[2],
      onClick: () => this.openClass(c.class_id, "presencas"),
    };
  });
  const overdue = (DB.overdue_students || []).map((x) => {
    const a = this.av(x.name);
    return {
      name: x.name,
      centre: this.props.centre,
      studentId: x.student_id,
      ini: this.ini(x.name),
      avBg: a[0],
      avFg: a[1],
      months: x.overdue_charges.length
        ? x.overdue_charges
            .map((c) => String(c).replace("Mensalidade de ", ""))
            .join(", ")
        : "Regularizado",
      amt: fmt(amountOf(x.amount)),
      onClick: () =>
        this.setState({
          sel: x.student_id,
          tab: "pagamentos",
          sheet: "student",
        }),
    };
  });
  const RP = DB.recent_payments || [];
  const whenLabel = (p) =>
    p.paid_on === todayIso() ? "Hoje" : dayLabel(p.paid_on);
  const recentPay = RP.map((p, idx) => ({
    name: p.student_name,
    when: whenLabel(p),
    method: "Recibo Nº " + p.receipt_number,
    amt: fmt(amountOf(p.amount)),
    onClick: () => this.setState({ rcpt: idx }),
  }));
  // Receipt opened from the dashboard's recent payments.
  let rcDash: Record<string, any> | null = null;
  if (S.rcpt != null && RP[S.rcpt]) {
    const p = RP[S.rcpt],
      av = this.av(p.student_name);
    rcDash = {
      keys: [p.charge_id],
      sid: p.student_id,
      info: {
        ref: p.reference,
        date: p.payment_date_label,
        no: p.receipt_number,
        by: p.registered_by_name,
      },
      no: p.receipt_number,
      amt: fmt(amountOf(p.amount)),
      item: p.description,
      name: p.student_name,
      code: p.student_code,
      phone: p.student_phone,
      ini: this.ini(p.student_name),
      avBg: av[0],
      avFg: av[1],
      turma: p.class_label,
      rows: [
        ["Data", p.payment_date_label],
        ["Referência", p.reference],
        ["Turma", p.class_label],
        ["Registado por", p.registered_by_name],
      ].map(([k, v]) => ({ k, v })),
      onStudent: () =>
        this.setState({
          rcpt: null,
          sel: p.student_id,
          tab: "pagamentos",
          sheet: "student",
        }),
    };
  }
  const birthdays = (DB.birthdays || []).map((b) => ({
    name: b.name,
    when:
      b.days_from_today === 0
        ? "Hoje"
        : b.days_from_today === 1
          ? "Amanhã"
          : b.days_from_today === -1
            ? "Ontem"
            : b.days_from_today > 0
              ? "Daqui a " +
                b.days_from_today +
                " dias · " +
                dayLabel(b.birth_date)
              : "Há " +
                -b.days_from_today +
                " dias · " +
                dayLabel(b.birth_date),
    age: b.age + " anos",
  }));
  const profKpis = (
    DB.teacher
      ? [
          [
            "Os meus estudantes",
            String(TD.student_count),
            TD.class_count +
              (TD.class_count === 1 ? " turma" : " turmas") +
              (TD.course_names.length
                ? " de " + TD.course_names.join(", ")
                : ""),
            "groups",
          ],
          [
            "Presença média",
            TD.attendance_rate === null
              ? "—"
              : String(Math.round(TD.attendance_rate)) + "%",
            "Os meus estudantes",
            "how_to_reg",
          ],
          [
            "Notas por lançar",
            String(TD.pending_grade_count),
            TD.pending_grade_class_name || "Tudo lançado",
            "edit_note",
          ],
          [
            "Próximo exame",
            TD.next_exam_date ? dayLabel(TD.next_exam_date) : "—",
            TD.next_exam_class_name || "Sem exames agendados",
            "event",
          ],
        ]
      : []
  ).map(([label, val, sub, icon]) => ({ label, val, sub, icon }));
  const profToday = (TD.todays_classes || []).map((c) => ({
    start: String(c.time_slot_label).slice(0, 5),
    name: c.name,
    room: c.room,
    n: c.enrolled_count,
    onClick: () => this.openClass(c.class_id, "presencas"),
  }));
  const profTasks = (TD.tasks || []).map((t) =>
    t.kind === "grades"
      ? {
          icon: "edit_note",
          label: "Lançar notas em falta",
          sub: t.class_name + " · " + t.student_count + " estudantes",
          onClick: () => this.openClass(t.class_id, "avaliacoes"),
        }
      : t.kind === "attendance"
        ? {
            icon: "how_to_reg",
            label: "Presenças de hoje por confirmar",
            sub: t.class_name + " · " + dayLabel(t.date),
            onClick: () => this.openClass(t.class_id, "presencas"),
          }
        : {
            icon: "flag",
            label: "Preparar exame final",
            sub: t.class_name + " · " + dayLabel(t.date),
            onClick: () => this.openClass(t.class_id, "avaliacoes"),
          },
  );
  return {
    rcDash,
    kpis,
    months,
    today,
    overdue,
    recentPay,
    birthdays,
    profKpis,
    profToday,
    profTasks,
  };
}
