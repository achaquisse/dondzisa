/**
 * Assessment plans of courses and the grades of a student in a class.
 *
 * A course defines its assessment types (name and how many of each the
 * class sits), whether there is a final exam and whether a student who
 * scores below 10 in the exam may sit a resit ("exame de recorrência").
 *
 * Final mark (0–20):
 *   1. the average of each assessment type;
 *   2. the continuous assessment average ("média de frequência"): the
 *      average of the type averages;
 *   3. with an exam, the final mark combines that average with the exam (or
 *      the resit, when sat) using the plan's exam weight; without an exam it
 *      is the continuous assessment average.
 *
 * Grades are stored per class and student (grade-entries, id = class id +
 * student id) as `{ scores: { "<type id>.<n>": 14, exam: 12, resit: 11 } }`.
 */

export const PASS_MARK = 10;
export const MAX_GRADE = 20;
/** Weight of the exam in the final mark unless the course sets another. */
export const DEFAULT_EXAM_WEIGHT = 50;
export const MAX_TYPES = 8;
export const MAX_PER_TYPE = 10;

export const EXAM_KEY = "exam";
export const RESIT_KEY = "resit";

export type AssessmentType = { id: string; name: string; count: number };

export type AssessmentPlan = {
  types: AssessmentType[];
  /** The class sits a final exam. */
  exam: boolean;
  /** Students with an exam below 10 may sit a resit (needs `exam`). */
  resit: boolean;
  /** Percentage of the exam in the final mark (the rest is the average). */
  examWeight: number;
};

export type Scores = Record<string, number>;

export type ComponentKind = "type" | "exam" | "resit";

/** One grade a student receives: "2.º Teste escrito", "Exame", … */
export type AssessmentComponent = {
  key: string;
  kind: ComponentKind;
  typeId?: string;
  index?: number;
  /** "Teste escrito", "Exame final", "Exame de recorrência" */
  group: string;
  /** "1.º Teste escrito" */
  label: string;
  /** "1.º" (the ordinal within its type), "Exame", "Recorrência" */
  short: string;
};

export type GradeStatus =
  "in_progress" | "awaiting_exam" | "resit" | "passed" | "failed";

export type TypeAverage = {
  id: string;
  name: string;
  average: number | null;
  done: number;
  count: number;
};

export type GradeResult = {
  types: TypeAverage[];
  /** Average of the type averages (null until every type has a grade). */
  frequency: number | null;
  exam: number | null;
  resit: number | null;
  /** The grade used with the average: the resit when sat, else the exam. */
  examUsed: number | null;
  /** Final mark, rounded to one decimal, once the result is known. */
  final: number | null;
  /** The final mark so far (with the grades already registered). */
  provisional: number | null;
  status: GradeStatus;
  /** Labels of the grades still missing for a result. */
  missing: string[];
  /** Every required grade is registered and the student passed. */
  certifiable: boolean;
};

export const STATUS_LABELS: Record<GradeStatus, string> = {
  in_progress: "Em avaliação",
  awaiting_exam: "Aguarda exame",
  resit: "Recorrência",
  passed: "Aprovado",
  failed: "Reprovado",
};

/** Badge colours (background, text) of each status. */
export const STATUS_COLOURS: Record<GradeStatus, [string, string]> = {
  in_progress: ["#F1ECED", "#6E6668"],
  awaiting_exam: ["#EEF0F4", "#4A5160"],
  resit: ["#FFF0D9", "#8A4B00"],
  passed: ["#E6F4EC", "#1E6B43"],
  failed: ["#FDECEF", "#B50F35"],
};

export const round1 = (value: number) => Math.round(value * 10 + 1e-9) / 10;

/** "14,5" */
export const gradeLabel = (value: number | null | undefined) =>
  value === null || value === undefined || !Number.isFinite(value)
    ? "—"
    : String(round1(value)).replace(".", ",");

const isRecord = (value: unknown): value is Record<string, any> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** A grade between 0 and 20 ("12,5", 12.5) or null. */
export function parseGrade(raw: unknown): number | null {
  let value = raw;
  if (typeof value === "string") {
    const trimmed = value.trim().replace(",", ".");
    if (!/^\d+(\.\d+)?$|^\.\d+$/.test(trimmed)) return null;
    value = Number(trimmed);
  }
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= MAX_GRADE
    ? value
    : null;
}

const slug = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24) || "avaliacao";

/** A type id not yet used in `types`. */
export function newTypeId(name: string, types: readonly { id: string }[]) {
  const base = slug(name);
  let id = base;
  for (let n = 2; types.some((type) => type.id === id); n++) id = base + n;
  return id;
}

const EXAM_NAMES = /^(exame|simulado de exame)/i;

/** Assessment plans of the demo courses (used until a course sets its own). */
const DEFAULT_TYPES: Record<string, [string, number][]> = {
  ing: [
    ["Teste escrito", 2],
    ["Teste oral", 1],
  ],
  inf: [
    ["Trabalho prático", 3],
    ["Teste escrito", 1],
  ],
  adm: [["Mini-teste", 4]],
  e7: [
    ["Teste escrito", 3],
    ["Trabalho", 2],
    ["Mini-teste", 2],
  ],
  e11: [
    ["Teste escrito", 3],
    ["Mini-teste", 3],
  ],
};

const FALLBACK_TYPES: [string, number][] = [
  ["Teste", 2],
  ["Trabalho", 1],
];

/** Validates and completes a stored plan (unknown values are dropped). */
export function normalisePlan(raw: unknown): AssessmentPlan | null {
  if (!isRecord(raw) || !Array.isArray(raw.types)) return null;
  const types: AssessmentType[] = [];
  for (const item of raw.types) {
    if (!isRecord(item)) continue;
    const name = String(item.name ?? "")
      .trim()
      .slice(0, 60);
    const count = Math.trunc(Number(item.count));
    if (!name || !(count >= 1)) continue;
    const id =
      typeof item.id === "string" && /^[\w-]{1,40}$/.test(item.id)
        ? item.id
        : newTypeId(name, types);
    if (types.some((type) => type.id === id)) continue;
    types.push({ id, name, count: Math.min(count, MAX_PER_TYPE) });
  }
  const exam = raw.exam !== false;
  const weight = Number(raw.examWeight ?? raw.exam_weight);
  return {
    types: types.slice(0, MAX_TYPES),
    exam,
    resit: exam && raw.resit === true,
    examWeight:
      Number.isFinite(weight) && weight >= 0 && weight <= 100
        ? Math.round(weight)
        : DEFAULT_EXAM_WEIGHT,
  };
}

/**
 * The assessment plan of a course: its own (`assessment`), else one derived
 * from its older weighted plan (`tests`), else its subject's default.
 */
export function planOf(course: unknown): AssessmentPlan {
  const c = isRecord(course) ? course : {};
  const own = normalisePlan(c.assessment);
  if (own && own.types.length) return own;
  const legacy: [string, number][] = Array.isArray(c.tests)
    ? c.tests
        .filter((test: any) => isRecord(test) && test.type)
        .map((test: any) => [String(test.type), Number(test.qty) || 1])
    : DEFAULT_TYPES[String(c.id)] || FALLBACK_TYPES;
  const types: AssessmentType[] = [];
  for (const [name, count] of legacy)
    if (!EXAM_NAMES.test(name))
      types.push({
        id: newTypeId(name, types),
        name,
        count: Math.min(Math.max(1, count), MAX_PER_TYPE),
      });
  return {
    types: types.length ? types : [{ id: "teste", name: "Teste", count: 1 }],
    exam: true,
    resit: true,
    examWeight: DEFAULT_EXAM_WEIGHT,
  };
}

/** Problems with a plan being edited ("" when it can be saved). */
export function planError(plan: AssessmentPlan): string {
  if (!plan.types.length) return "Adicione pelo menos um tipo de avaliação";
  if (plan.types.length > MAX_TYPES)
    return "Um curso tem no máximo " + MAX_TYPES + " tipos de avaliação";
  const names = new Set<string>();
  for (const type of plan.types) {
    const name = type.name.trim();
    if (name.length < 2) return "Indique o nome de cada tipo de avaliação";
    if (name.length > 60) return "O nome de um tipo tem no máximo 60 letras";
    if (EXAM_NAMES.test(name))
      return 'O exame é configurado em "Exame final", não como tipo de avaliação';
    if (names.has(name.toLowerCase()))
      return "Há dois tipos de avaliação com o nome " + name;
    names.add(name.toLowerCase());
    if (
      !Number.isInteger(type.count) ||
      type.count < 1 ||
      type.count > MAX_PER_TYPE
    )
      return "Cada tipo tem entre 1 e " + MAX_PER_TYPE + " avaliações";
  }
  if (
    plan.exam &&
    (!Number.isInteger(plan.examWeight) ||
      plan.examWeight < 1 ||
      plan.examWeight > 99)
  )
    return "O peso do exame deve estar entre 1% e 99%";
  return "";
}

/** "1.º", "2.º" */
export const ordinal = (n: number) => n + ".º";

export const typeKey = (typeId: string, index: number) => typeId + "." + index;

/** Every grade of the plan, in entry order (resit last). */
export function planComponents(plan: AssessmentPlan): AssessmentComponent[] {
  const list: AssessmentComponent[] = [];
  for (const type of plan.types)
    for (let index = 1; index <= type.count; index++)
      list.push({
        key: typeKey(type.id, index),
        kind: "type",
        typeId: type.id,
        index,
        group: type.name,
        label: type.count > 1 ? ordinal(index) + " " + type.name : type.name,
        short: type.count > 1 ? ordinal(index) : type.name,
      });
  if (plan.exam)
    list.push({
      key: EXAM_KEY,
      kind: "exam",
      group: "Exame final",
      label: "Exame final",
      short: "Exame",
    });
  if (plan.exam && plan.resit)
    list.push({
      key: RESIT_KEY,
      kind: "resit",
      group: "Exame de recorrência",
      label: "Exame de recorrência",
      short: "Recorrência",
    });
  return list;
}

/** One-line description of a plan. */
export function planSummary(plan: AssessmentPlan): string {
  const types = plan.types
    .map((type) => type.count + " × " + type.name)
    .join(" · ");
  const exam = plan.exam
    ? " · exame final (" +
      plan.examWeight +
      "%)" +
      (plan.resit ? " com recorrência" : "")
    : " · sem exame";
  return types + exam;
}

/** How the final mark is computed, for the people entering grades. */
export function planFormula(plan: AssessmentPlan): string {
  const average =
    plan.types.length > 1
      ? "Média de frequência = média das médias de " +
        plan.types.map((type) => type.name).join(", ")
      : "Média de frequência = média de " + (plan.types[0]?.name || "—");
  if (!plan.exam) return average + " · Nota final = média de frequência";
  return (
    average +
    " · Nota final = " +
    (100 - plan.examWeight) +
    "% média de frequência + " +
    plan.examWeight +
    "% exame" +
    (plan.resit ? " (ou recorrência, com exame abaixo de 10)" : "") +
    " · Aprovado com ≥ " +
    PASS_MARK
  );
}

/**
 * The scores of a grade entry. Accepts the stored shape
 * (`{ scores: {...} }`) or the scores themselves, and an exam recorded
 * apart (older exam-grades records) when the entry has none.
 */
export function readScores(entry: unknown, legacyExam?: unknown): Scores {
  const raw = isRecord(entry)
    ? isRecord(entry.scores)
      ? entry.scores
      : entry
    : {};
  const scores: Scores = {};
  for (const [key, value] of Object.entries(raw)) {
    const grade = parseGrade(value);
    if (grade !== null) scores[key === "ex" ? EXAM_KEY : key] = grade;
  }
  if (scores[EXAM_KEY] === undefined) {
    const exam = parseGrade(legacyExam);
    if (exam !== null) scores[EXAM_KEY] = exam;
  }
  return scores;
}

const mean = (values: number[]) =>
  values.reduce((total, value) => total + value, 0) / values.length;

/** The result of a student given the plan of the class and their grades. */
export function gradeResult(plan: AssessmentPlan, scores: Scores): GradeResult {
  const missing: string[] = [];
  const types: TypeAverage[] = plan.types.map((type) => {
    const values: number[] = [];
    for (let index = 1; index <= type.count; index++) {
      const value = scores[typeKey(type.id, index)];
      if (value === undefined)
        missing.push(
          type.count > 1 ? ordinal(index) + " " + type.name : type.name,
        );
      else values.push(value);
    }
    return {
      id: type.id,
      name: type.name,
      average: values.length ? mean(values) : null,
      done: values.length,
      count: type.count,
    };
  });
  const continuousDone = !missing.length;
  const averages = types.map((type) => type.average);
  const frequency = averages.every((value) => value !== null)
    ? mean(averages as number[])
    : null;
  const exam = plan.exam ? (scores[EXAM_KEY] ?? null) : null;
  const resit =
    plan.exam && plan.resit && exam !== null && exam < PASS_MARK
      ? (scores[RESIT_KEY] ?? null)
      : null;
  if (plan.exam && exam === null) missing.push("Exame final");
  const examUsed = resit ?? exam;
  const combine = (average: number) =>
    plan.exam
      ? examUsed === null
        ? null
        : round1(
            (average * (100 - plan.examWeight) + examUsed * plan.examWeight) /
              100,
          )
      : round1(average);
  const provisional = frequency === null ? null : combine(frequency);

  let status: GradeStatus;
  if (!continuousDone || frequency === null) status = "in_progress";
  else if (plan.exam && exam === null) status = "awaiting_exam";
  else if (
    plan.exam &&
    plan.resit &&
    exam !== null &&
    exam < PASS_MARK &&
    resit === null
  ) {
    status = "resit";
    missing.push("Exame de recorrência");
  } else status = (provisional ?? 0) >= PASS_MARK ? "passed" : "failed";
  const known = status === "passed" || status === "failed";
  return {
    types,
    frequency: frequency === null ? null : round1(frequency),
    exam,
    resit,
    examUsed,
    final: known ? provisional : null,
    provisional,
    status,
    missing,
    certifiable: status === "passed",
  };
}

/** Whether a component takes a grade for a student with these scores. */
export function componentApplies(
  component: AssessmentComponent,
  scores: Scores,
): boolean {
  if (component.kind !== "resit") return true;
  const exam = scores[EXAM_KEY];
  return exam !== undefined && exam < PASS_MARK;
}

/** Ranking of statuses in lists (pending first, then by outcome). */
export const STATUS_RANK: Record<GradeStatus, number> = {
  in_progress: 0,
  awaiting_exam: 1,
  resit: 2,
  passed: 3,
  failed: 4,
};
