import {
  attendanceMark,
  attendanceRate,
  chargeReceipt,
  classStatus,
  enrollmentsOf,
  enrollmentYear,
  gradeSummary,
  isoFromLabel,
  studentCharges,
  studentStatus,
} from "./listViews.ts";
import type { Charge } from "./listViews.ts";
import {
  expectedRecurring,
  isMonth,
  lastMonths,
  monthCount,
  monthsOf,
  shiftPeriod,
} from "./periods.ts";
import {
  currentMonth,
  currentYear,
  shiftMonth,
  timeNow,
  todayIso,
} from "./today.ts";
import { isEnrolmentFeeKey } from "./enrolmentYears.ts";
import type { ManagementData } from "./resources.ts";

const CURRENCY = "MZN";

type Money = { amount: number; currency: string };

const money = (amount: number): Money => ({
  amount: Math.round(amount * 100) / 100,
  currency: CURRENCY,
});

const round1 = (value: number) => Math.round(value * 10) / 10;

const sum = (values: number[]) => values.reduce((total, n) => total + n, 0);

const ratio = (part: number, whole: number) =>
  whole ? round1((part / whole) * 100) : null;

export const REPORT_IDS = [
  "financial",
  "enrolments",
  "dropouts",
  "academic",
] as const;

export type ReportId = (typeof REPORT_IDS)[number];

const monthOf = (date: string) => date.slice(0, 7);

function monthWindow(last: string, count: number) {
  return Array.from({ length: count }, (_, index) =>
    shiftMonth(last, index - count + 1),
  );
}

/** The last month that has ended. */
const lastClosedMonth = () => shiftMonth(currentMonth(), -1);

/** The last six closed months. */
const closedMonths = () => monthWindow(lastClosedMonth(), 6);

/** The default report range: the last six months, the current one included. */
export const defaultReportRange = () => lastMonths(6);

/** Months a report covers, and the equally long window just before it. */
export type ReportPeriod = { months: string[]; previous: string[] };

export const MAX_REPORT_MONTHS = 24;

/** The default range unless `from`/`to` (YYYY-MM) say otherwise. */
export function reportPeriod(
  from?: string,
  to?: string,
): ReportPeriod | string {
  const period = from || to ? { from, to } : defaultReportRange();
  if (!isMonth(period.from) || !isMonth(period.to))
    return "from and to must both be months in the form YYYY-MM.";
  const range = { from: period.from, to: period.to };
  if (range.from > range.to) return "from must not be after to.";
  if (monthCount(range) > MAX_REPORT_MONTHS)
    return `A report covers at most ${MAX_REPORT_MONTHS} months.`;
  return {
    months: monthsOf(range),
    previous: monthsOf(shiftPeriod(range, -1)),
  };
}

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function classMeetsOn(daysLabel: string, date: string) {
  const day = WEEKDAYS[new Date(date + "T00:00:00Z").getUTCDay()];
  const range = /^(\S+) a (\S+)$/.exec(daysLabel.trim());
  if (range) {
    const from = WEEKDAYS.indexOf(range[1]);
    const to = WEEKDAYS.indexOf(range[2]);
    const at = WEEKDAYS.indexOf(day);
    return from >= 0 && to >= 0 && at >= from && at <= to;
  }
  return daysLabel.split("·").some((part) => part.trim() === day);
}

function slotStatus(slot: string, time: string) {
  const [start, end] = slot.split(/[–-]/).map((part) => part.trim());
  if (end && end <= time) return "done";
  if (start && start <= time) return "in_progress";
  return "upcoming";
}

const isoFromBirth = (birth: unknown) => {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(birth ?? ""));
  return match ? `${match[3]}-${match[2]}-${match[1]}` : null;
};

const dayNumber = (date: string) =>
  Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)) /
  86_400_000;

type StudentCharge = Charge & {
  student: any;
  cls: any;
  course: any;
  receipt: ReturnType<typeof chargeReceipt> | null;
  paidOn: string | null;
  dueOn: string;
};

function context(data: ManagementData, centreId: string) {
  const records = data.records as any;
  const ops = data.operations as Record<string, any>;
  const centre =
    records.tenants.find((item: any) => item.slug === centreId) ?? {};
  const fee = Number(ops.cs?.enrolmentFee ?? centre.fee) || 0;
  const classes: any[] = [...records.turmas, ...records.pastTurmas];
  const findClass = (id: string) => classes.find((item) => item.id === id);
  const findCourse = (id: string) =>
    records.courses.find((item: any) => item.id === id);
  const students: any[] = records.students;
  const charges: StudentCharge[] = students.flatMap((student) => {
    const first = enrollmentsOf(student, ops)[0];
    const cls =
      first && records.turmas.find((item: any) => item.id === first.id);
    const course = cls && findCourse(cls.course);
    if (!course) return [];
    return studentCharges(student, records, ops, fee).map((charge) => {
      const receipt =
        charge.st === "paid" ? chargeReceipt(charge.k, charge.due, ops) : null;
      // Tuition belongs to the class it was charged for; the enrolment fee
      // to the student's first class.
      const own = (charge.classId && findClass(charge.classId)) || cls;
      return {
        ...charge,
        student,
        cls: own,
        course: findCourse(own.course) ?? course,
        receipt,
        paidOn: receipt ? isoFromLabel(receipt.date) : null,
        dueOn: isoFromLabel(charge.due) ?? todayIso(),
      };
    });
  });
  const expenses: any[] = (data.finance as any).L;
  const recurring: any[] = (data.finance as any).R ?? [];
  const paidExpenses = (months: string[]) =>
    sum(
      expenses
        .filter(
          (item) =>
            item.status === "paid" &&
            item.paid &&
            months.includes(monthOf(item.paid)),
        )
        .map((item) => Number(item.amt) || 0),
    );
  const income = (months: string[]) =>
    sum(
      charges
        .filter((item) => item.paidOn && months.includes(monthOf(item.paidOn)))
        .map((item) => item.amt),
    );
  const currentClasses = (records.turmas as any[]).filter(
    (item) => classStatus(item, ops) === "active",
  );
  const classStudents = (cls: any) =>
    students.filter(
      (student) =>
        student.turmas.includes(cls.id) &&
        enrollmentsOf(student, ops).some(
          (entry) => entry.id === cls.id && entry.st === "active",
        ),
    );
  const classLabel = (cls: any) => cls.name + " · " + cls.time.slice(0, 5);
  return {
    records,
    ops,
    fee,
    students,
    charges,
    expenses,
    recurring,
    paidExpenses,
    income,
    currentClasses,
    classStudents,
    classLabel,
    findClass,
    courses: records.courses as any[],
  };
}

type Context = ReturnType<typeof context>;

function todaysClasses(ctx: Context, teacher?: string, teacherId?: string) {
  const today = todayIso();
  const time = timeNow();
  return ctx.currentClasses
    .filter(
      (cls) =>
        (teacherId
          ? cls.profId === teacherId
          : !teacher || cls.prof === teacher) &&
        cls.sd <= today &&
        classMeetsOn(cls.days, today),
    )
    .sort((a, b) => a.time.localeCompare(b.time))
    .map((cls) => ({
      class_id: cls.id,
      name: cls.name,
      time_slot_label: cls.time,
      teacher_name: cls.prof,
      room: cls.room,
      enrolled_count: ctx.classStudents(cls).length,
      status: slotStatus(cls.time, time),
    }));
}

function payment(item: StudentCharge) {
  return {
    charge_id: item.k,
    student_id: item.student.id,
    student_name: item.student.name,
    student_code: item.student.code ?? "",
    student_phone: item.student.phone ?? "",
    class_label: item.cls.name + " · " + item.cls.time.slice(0, 5),
    description: item.item,
    amount: money(item.amt),
    reference: item.receipt!.ref,
    paid_on: item.paidOn,
    payment_date_label: item.receipt!.date,
    receipt_number: item.receipt!.no,
    registered_by_name: item.receipt!.by,
  };
}

const receiptOrder = (value: string) => Number(value.split("/")[1]) || 0;

function birthdays(ctx: Context) {
  const today = dayNumber(todayIso());
  const year = +currentYear();
  return ctx.students
    .filter(
      (student) => studentStatus(student, ctx.ops, ctx.records) !== "drop",
    )
    .flatMap((student) => {
      const birth = isoFromBirth(student.birth);
      if (!birth) return [];
      const candidates = [year - 1, year, year + 1].map((at) => ({
        at,
        days: dayNumber(at + birth.slice(4)) - today,
      }));
      const next = candidates.find(({ days }) => days >= -7 && days <= 30);
      if (!next) return [];
      return [
        {
          student_id: student.id,
          name: student.name,
          birth_date: birth,
          age: next.at - +birth.slice(0, 4),
          days_from_today: next.days,
        },
      ];
    })
    .sort(
      (a, b) =>
        Math.abs(a.days_from_today) - Math.abs(b.days_from_today) ||
        a.days_from_today - b.days_from_today,
    );
}

function teacherSummary(ctx: Context, teacher: string, teacherId?: string) {
  const classes = ctx.currentClasses.filter((cls) =>
    teacherId ? cls.profId === teacherId : cls.prof === teacher,
  );
  const enrolled = classes.flatMap((cls) =>
    ctx.classStudents(cls).map((student) => ({ cls, student })),
  );
  const pending = classes
    .map((cls) => ({
      cls,
      count: ctx
        .classStudents(cls)
        .filter((student) =>
          ["awaiting_exam", "resit"].includes(
            gradeSummary(cls, student.id, ctx.ops, ctx.courses).result,
          ),
        ).length,
    }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count);
  const nextExam = classes
    .filter((cls) => cls.ed >= todayIso())
    .sort((a, b) => a.ed.localeCompare(b.ed))[0];
  const today = todaysClasses(ctx, teacher, teacherId);
  const unmarked = today.filter((entry) => {
    const cls = ctx.findClass(entry.class_id);
    return !ctx
      .classStudents(cls)
      .some((student) => attendanceMark(cls.id, student.id, ctx.ops) !== null);
  });
  const tasks = [
    ...pending.slice(0, 1).map(({ cls, count }) => ({
      kind: "grades",
      class_id: cls.id,
      class_name: cls.name,
      student_count: count,
      date: null,
    })),
    ...unmarked.map((entry) => ({
      kind: "attendance",
      class_id: entry.class_id,
      class_name: entry.name,
      student_count: entry.enrolled_count,
      date: todayIso(),
    })),
    ...(nextExam
      ? [
          {
            kind: "exam",
            class_id: nextExam.id,
            class_name: nextExam.name,
            student_count: ctx.classStudents(nextExam).length,
            date: nextExam.ed,
          },
        ]
      : []),
  ];
  const rates = enrolled
    .map(({ student, cls }: any) =>
      attendanceRate(student.id, ctx.ops, cls?.id),
    )
    .filter((rate) => rate !== null);
  return {
    teacher_name: teacher,
    student_count: new Set(enrolled.map(({ student }) => student.id)).size,
    class_count: classes.length,
    course_names: [
      ...new Set(
        classes.map(
          (cls) =>
            ctx.records.courses.find((item: any) => item.id === cls.course)
              ?.name ?? "",
        ),
      ),
    ].filter(Boolean),
    attendance_rate: rates.length ? round1(sum(rates) / rates.length) : null,
    pending_grade_count: sum(pending.map((entry) => entry.count)),
    pending_grade_class_name: pending[0]?.cls.name ?? null,
    next_exam_date: nextExam?.ed ?? null,
    next_exam_class_name: nextExam?.name ?? null,
    todays_classes: today,
    tasks,
  };
}

/** Counts of items that need action, shown as badges on the module tiles. */
function moduleAlerts(
  data: ManagementData,
  ctx: Context,
  centreId: string,
  lateStudents: unknown[],
) {
  const unmarkedToday = todaysClasses(ctx).filter((entry) => {
    if (entry.status === "upcoming") return false;
    const cls = ctx.findClass(entry.class_id);
    return !ctx
      .classStudents(cls)
      .some((student) => attendanceMark(cls.id, student.id, ctx.ops) !== null);
  }).length;
  const awaitingGrades = sum(
    ctx.currentClasses.map(
      (cls) =>
        ctx
          .classStudents(cls)
          .filter((student) =>
            ["awaiting_exam", "resit"].includes(
              gradeSummary(cls, student.id, ctx.ops, ctx.courses).result,
            ),
          ).length,
    ),
  );
  return {
    payments: lateStudents.length,
    attendance: unmarkedToday,
    grades: awaitingGrades,
    courses: ctx.currentClasses.filter(
      (cls) => !cls.prof || cls.prof === "Sem professor",
    ).length,
    expenses: ctx.expenses.filter((item) => item.status === "due").length,
    settings: ((data.admin as any)?.invites ?? []).filter(
      (invite: any) => !invite.centre || invite.centre === centreId,
    ).length,
  };
}

export function buildDashboard(
  data: ManagementData,
  centreId: string,
  { teacherName, teacherId }: { teacherName?: string; teacherId?: string } = {},
) {
  const ctx = context(data, centreId);
  const late = ctx.charges.filter((item) => item.st === "late");
  const lateStudents = [...new Set(late.map((item) => item.student))];
  const month = lastClosedMonth();
  const incomeNow = ctx.income([month]);
  const expensesNow = ctx.paidExpenses([month]);
  const active = ctx.students.filter(
    (student) => studentStatus(student, ctx.ops, ctx.records) !== "drop",
  );
  return {
    reference_date: todayIso(),
    month,
    kpis: {
      income: money(incomeNow),
      previous_income: money(ctx.income([shiftMonth(month, -1)])),
      expenses: money(expensesNow),
      balance: money(incomeNow - expensesNow),
      overdue: money(sum(late.map((item) => item.amt))),
      overdue_student_count: lateStudents.length,
      active_student_count: active.length,
      new_enrolment_count: ctx.students.filter(
        (student) => enrollmentYear(student) === currentYear(),
      ).length,
      dropout_count: ctx.students.length - active.length,
    },
    monthly_totals: closedMonths().map((month) => ({
      month,
      income: money(ctx.income([month])),
      expenses: money(ctx.paidExpenses([month])),
    })),
    todays_classes: todaysClasses(ctx),
    overdue_students: lateStudents.slice(0, 5).map((student) => {
      const own = late.filter((item) => item.student === student);
      return {
        student_id: student.id,
        name: student.name,
        overdue_charges: own.map((item) => item.item),
        amount: money(sum(own.map((item) => item.amt))),
      };
    }),
    recent_payments: ctx.charges
      .filter((item) => item.receipt && item.paidOn)
      .sort(
        (a, b) =>
          b.paidOn!.localeCompare(a.paidOn!) ||
          receiptOrder(b.receipt!.no) - receiptOrder(a.receipt!.no),
      )
      .slice(0, 5)
      .map(payment),
    birthdays: birthdays(ctx),
    module_alerts: moduleAlerts(data, ctx, centreId, lateStudents),
    ...(teacherName || teacherId
      ? {
          teacher: teacherSummary(
            ctx,
            teacherName ||
              data.admin.users.find((user) => user.id === teacherId)?.name ||
              "",
            teacherId,
          ),
        }
      : {}),
  };
}

function financialReport(ctx: Context, { months, previous }: ReportPeriod) {
  // Classes are compared in one month: the last one that has started or, in a
  // period still to come, its first.
  const now = currentMonth();
  const classMonth = months.filter((month) => month <= now).at(-1) ?? months[0];
  // What is still expected from this month on: unpaid charges by due date and
  // the expenses to pay, with the recurring ones not registered yet.
  const unpaid = ctx.charges.filter(
    (item) =>
      (item.st === "pending" || item.st === "late") &&
      monthOf(item.dueOn) >= now &&
      months.includes(monthOf(item.dueOn)),
  );
  const toPay = [
    ...ctx.expenses.filter(
      (item) => item.status === "due" || item.status === "expected",
    ),
    ...expectedRecurring(months, ctx.expenses, ctx.recurring),
  ].filter(
    (item) =>
      monthOf(item.due) >= now && months.includes(monthOf(String(item.due))),
  );
  const amounts = (items: any[]) =>
    sum(items.map((item) => Number(item.amt) || 0));
  const expectedByCourse = new Map<string, { name: string; amount: number }>();
  for (const item of unpaid) {
    const entry = expectedByCourse.get(item.course.id) ?? {
      name: item.course.name,
      amount: 0,
    };
    entry.amount += item.amt;
    expectedByCourse.set(item.course.id, entry);
  }
  const courseAmounts = (
    courses: Map<string, { name: string; amount: number }>,
  ) =>
    [...courses]
      .map(([course_id, entry]) => ({
        course_id,
        course_name: entry.name,
        amount: money(entry.amount),
      }))
      .sort((a, b) => b.amount.amount - a.amount.amount);
  const incomeNow = ctx.income(months);
  const expenses = ctx.paidExpenses(months);
  const inPeriod = (item: StudentCharge) =>
    months.includes(monthOf(item.dueOn));
  const byCourse = new Map<string, { name: string; amount: number }>();
  for (const item of ctx.charges)
    if (item.paidOn && months.includes(monthOf(item.paidOn))) {
      const entry = byCourse.get(item.course.id) ?? {
        name: item.course.name,
        amount: 0,
      };
      entry.amount += item.amt;
      byCourse.set(item.course.id, entry);
    }
  // Discounts granted on charges paid in the period.
  const discounted = ctx.charges.filter(
    (item) =>
      (item.disc ?? 0) > 0 &&
      item.paidOn &&
      months.includes(monthOf(item.paidOn)),
  );
  const byReason = new Map<string, { count: number; amount: number }>();
  for (const item of discounted) {
    const reason = item.discount?.reason || "Sem motivo";
    const entry = byReason.get(reason) ?? { count: 0, amount: 0 };
    entry.count++;
    entry.amount += item.disc ?? 0;
    byReason.set(reason, entry);
  }
  const discountTotal = sum(discounted.map((item) => item.disc ?? 0));
  return {
    period_from: months[0],
    period_to: months[months.length - 1],
    income: money(incomeNow),
    gross_income: money(incomeNow + discountTotal),
    discounts: money(discountTotal),
    discount_count: discounted.length,
    discount_free_count: discounted.filter((item) => item.amt === 0).length,
    by_discount_reason: [...byReason]
      .map(([reason, entry]) => ({
        reason,
        count: entry.count,
        amount: money(entry.amount),
      }))
      .sort((a, b) => b.amount.amount - a.amount.amount),
    previous_income: money(ctx.income(previous)),
    expenses: money(expenses),
    result: money(incomeNow - expenses),
    written_off: money(
      sum(
        ctx.charges
          .filter((item) => item.st === "cancel" && inPeriod(item))
          .map((item) => item.amt),
      ),
    ),
    invoiced: money(sum(ctx.charges.filter(inPeriod).map((item) => item.amt))),
    monthly: months.map((month) => ({
      month,
      income: money(ctx.income([month])),
      expenses: money(ctx.paidExpenses([month])),
      expected_income: money(
        amounts(unpaid.filter((item) => monthOf(item.dueOn) === month)),
      ),
      expected_expenses: money(
        amounts(toPay.filter((item) => monthOf(item.due) === month)),
      ),
    })),
    expected_income: money(amounts(unpaid)),
    expected_income_count: unpaid.length,
    expected_expenses: money(amounts(toPay)),
    expected_expense_count: toPay.length,
    by_course: courseAmounts(byCourse),
    expected_by_course: courseAmounts(expectedByCourse),
    by_class: ctx.records.turmas.map((cls: any) => {
      const due = ctx.charges.filter(
        (item) =>
          item.cls.id === cls.id &&
          !isEnrolmentFeeKey(item.k) &&
          monthOf(item.dueOn) === classMonth &&
          item.st !== "cancel",
      );
      const expected = sum(due.map((item) => item.amt));
      const paid = sum(
        due.filter((item) => item.st === "paid").map((item) => item.amt),
      );
      return {
        class_id: cls.id,
        class_label: ctx.classLabel(cls),
        month: classMonth,
        expected: money(expected),
        paid: money(paid),
        outstanding: money(expected - paid),
        paid_rate: ratio(paid, expected),
      };
    }),
  };
}

function enrolmentsReport(ctx: Context, { months }: ReportPeriod) {
  const year = currentYear();
  const startMonth = (student: any) => {
    const first = enrollmentsOf(student, ctx.ops)[0];
    const cls = first && ctx.findClass(first.id);
    return cls ? monthOf(cls.sd) : "";
  };
  const isNew = (student: any) => enrollmentYear(student) === year;
  const active = ctx.students.filter(
    (student) => studentStatus(student, ctx.ops, ctx.records) !== "drop",
  );
  const fees = ctx.charges.filter(
    (item) => isEnrolmentFeeKey(item.k) && item.st === "paid",
  );
  const byCourse = new Map<string, { name: string; count: number }>();
  for (const student of active) {
    const first = enrollmentsOf(student, ctx.ops)[0];
    const cls = first && ctx.findClass(first.id);
    const course = cls
      ? ctx.records.courses.find((item: any) => item.id === cls.course)
      : null;
    if (!course) continue;
    const entry = byCourse.get(course.id) ?? { name: course.name, count: 0 };
    entry.count++;
    byCourse.set(course.id, entry);
  }
  return {
    period_from: months[0],
    period_to: months[months.length - 1],
    new_enrolment_count: ctx.students.filter(
      (student) => isNew(student) && months.includes(startMonth(student)),
    ).length,
    re_enrolment_count: ctx.students.filter(
      (student) => !isNew(student) && months.includes(startMonth(student)),
    ).length,
    enrolment_fee: money(ctx.fee),
    enrolment_fee_count: fees.length,
    enrolment_fee_total: money(sum(fees.map((item) => item.amt))),
    active_student_count: active.length,
    female_count: active.filter((student) => student.g === "F").length,
    male_count: active.filter((student) => student.g === "M").length,
    monthly: months.map((month) => ({
      month,
      new_enrolment_count: ctx.students.filter(
        (student) => isNew(student) && startMonth(student) === month,
      ).length,
      re_enrolment_count: ctx.students.filter(
        (student) => !isNew(student) && startMonth(student) === month,
      ).length,
    })),
    by_course: [...byCourse]
      .map(([course_id, entry]) => ({
        course_id,
        course_name: entry.name,
        student_count: entry.count,
      }))
      .sort((a, b) => b.student_count - a.student_count),
    by_class: ctx.records.turmas.map((cls: any) => {
      const enrolled = ctx.classStudents(cls);
      return {
        class_id: cls.id,
        class_label: ctx.classLabel(cls),
        student_count: enrolled.length,
        female_count: enrolled.filter((student) => student.g === "F").length,
        male_count: enrolled.filter((student) => student.g === "M").length,
        capacity: cls.cap,
        occupancy_rate: ratio(enrolled.length, cls.cap),
      };
    }),
  };
}

function dropoutsReport(ctx: Context, { months }: ReportPeriod) {
  const recorded = ctx.students.flatMap((student) =>
    enrollmentsOf(student, ctx.ops)
      .filter((entry) => entry.st === "dropped" || entry.st === "cancelled")
      .map((entry) => {
        const cls = ctx.findClass(entry.id);
        const own = ctx.charges.filter((item) => item.student === student);
        return {
          student,
          cls,
          date: isoFromLabel(entry.date),
          reason: String(entry.reason || "").trim(),
          outstanding: sum(
            own.filter((item) => item.st === "late").map((item) => item.amt),
          ),
          lost: sum(
            own.filter((item) => item.st === "cancel").map((item) => item.amt),
          ),
        };
      }),
  );
  // Dropouts dated outside the period are left out; undated ones cannot be placed and stay.
  const entries = recorded.filter(
    (entry) => !entry.date || months.includes(monthOf(entry.date)),
  );
  const reasons = new Map<string, number>();
  for (const entry of entries) {
    const reason = entry.reason || "Sem motivo";
    reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
  }
  const weeks = entries
    .filter((entry) => entry.date && entry.cls)
    .map((entry) => (dayNumber(entry.date!) - dayNumber(entry.cls.sd)) / 7)
    .filter((value) => value >= 0);
  const dropped = new Set(entries.map((entry) => entry.student.id));
  const late = ctx.charges.filter((item) => item.st === "late");
  return {
    period_from: months[0],
    period_to: months[months.length - 1],
    dropout_count: entries.length,
    dropout_rate: ratio(dropped.size, ctx.students.length),
    lost_revenue: money(sum(entries.map((entry) => entry.lost))),
    average_weeks_to_dropout: weeks.length
      ? Math.round(sum(weeks) / weeks.length)
      : null,
    at_risk_student_count: ctx.students.filter(
      (student) =>
        !dropped.has(student.id) &&
        late.filter((item) => item.student === student).length >= 2,
    ).length,
    monthly: months.map((month) => ({
      month,
      dropout_count: entries.filter(
        (entry) => entry.date && monthOf(entry.date) === month,
      ).length,
      at_risk_count: new Set(
        late
          .filter((item) => monthOf(item.dueOn) === month)
          .map((item) => item.student.id),
      ).size,
    })),
    by_reason: [...reasons]
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count),
    entries: entries
      .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
      .map((entry) => ({
        student_id: entry.student.id,
        student_name: entry.student.name,
        class_id: entry.cls?.id ?? "",
        class_label: entry.cls ? ctx.classLabel(entry.cls) : "",
        date: entry.date,
        reason: entry.reason,
        outstanding: money(entry.outstanding),
      })),
  };
}

function academicReport(ctx: Context, { months }: ReportPeriod) {
  const rows = ctx.records.turmas.map((cls: any) => {
    const enrolled = ctx.classStudents(cls);
    const grades = enrolled.map((student) =>
      gradeSummary(cls, student.id, ctx.ops, ctx.courses),
    );
    const finals = grades.filter((grade) => grade.final !== null);
    const averages = grades
      .map((grade) => grade.average)
      .filter((value) => value !== null);
    const rates = enrolled
      .map((student) => attendanceRate(student.id, ctx.ops, cls.id))
      .filter((rate) => rate !== null);
    const present = enrolled.filter(
      (student) => attendanceMark(cls.id, student.id, ctx.ops) === "P",
    ).length;
    return {
      class_id: cls.id,
      class_label: ctx.classLabel(cls),
      student_count: enrolled.length,
      attendance_rate: rates.length ? round1(sum(rates) / rates.length) : null,
      present_count: present,
      assessed_count: finals.length,
      average_score: averages.length
        ? round1(sum(averages) / averages.length)
        : null,
      passed_count: finals.filter((grade) => grade.result === "passed").length,
      pass_rate: ratio(
        finals.filter((grade) => grade.result === "passed").length,
        finals.length,
      ),
    };
  });
  const allRates = ctx.currentClasses.flatMap((cls) =>
    ctx
      .classStudents(cls)
      .map((student) => attendanceRate(student.id, ctx.ops, cls.id))
      .filter((rate) => rate !== null),
  );
  const assessed = sum(rows.map((row: any) => row.assessed_count));
  const scored = rows.filter((row: any) => row.average_score !== null);
  const today = todayIso();
  const horizon = dayNumber(today) + 30;
  return {
    period_from: months[0],
    period_to: months[months.length - 1],
    attendance_rate: allRates.length
      ? round1(sum(allRates) / allRates.length)
      : null,
    pass_rate: ratio(sum(rows.map((row: any) => row.passed_count)), assessed),
    average_score: scored.length
      ? round1(sum(scored.map((row: any) => row.average_score)) / scored.length)
      : null,
    upcoming_exam_count: ctx.currentClasses.filter(
      (cls) => cls.ed >= today && dayNumber(cls.ed) <= horizon,
    ).length,
    by_class: rows,
  };
}

export function buildReport(
  data: ManagementData,
  centreId: string,
  reportId: ReportId,
  period: ReportPeriod = reportPeriod() as ReportPeriod,
) {
  const ctx = context(data, centreId);
  const body =
    reportId === "financial"
      ? financialReport(ctx, period)
      : reportId === "enrolments"
        ? enrolmentsReport(ctx, period)
        : reportId === "dropouts"
          ? dropoutsReport(ctx, period)
          : academicReport(ctx, period);
  return { id: reportId, ...body };
}
