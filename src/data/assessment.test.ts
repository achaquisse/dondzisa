import { test } from "node:test";
import assert from "node:assert/strict";
import {
  componentApplies,
  gradeResult,
  normalisePlan,
  parseGrade,
  planComponents,
  planError,
  planOf,
  readScores,
} from "./assessment.ts";
import type { AssessmentPlan } from "./assessment.ts";

const plan: AssessmentPlan = {
  types: [
    { id: "teste", name: "Teste escrito", count: 2 },
    { id: "trab", name: "Trabalho", count: 1 },
  ],
  exam: true,
  resit: true,
  examWeight: 50,
};

test("grades are read on the 0–20 scale, with a decimal comma", () => {
  assert.equal(parseGrade("12,5"), 12.5);
  assert.equal(parseGrade(20), 20);
  assert.equal(parseGrade("21"), null);
  assert.equal(parseGrade("-1"), null);
  assert.equal(parseGrade(""), null);
  assert.equal(parseGrade("abc"), null);
});

test("a plan lists each assessment, then the exam and the resit", () => {
  assert.deepEqual(
    planComponents(plan).map((component) => component.label),
    [
      "1.º Teste escrito",
      "2.º Teste escrito",
      "Trabalho",
      "Exame final",
      "Exame de recorrência",
    ],
  );
  assert.deepEqual(
    planComponents({ ...plan, exam: false }).map((c) => c.key),
    ["teste.1", "teste.2", "trab.1"],
  );
});

test("the final mark averages each type, then the types, then the exam", () => {
  const result = gradeResult(plan, {
    "teste.1": 10,
    "teste.2": 14,
    "trab.1": 16,
    exam: 13,
  });
  // Tests 12, work 16 → average 14; (14 + 13) / 2 = 13,5
  assert.equal(result.types[0].average, 12);
  assert.equal(result.frequency, 14);
  assert.equal(result.final, 13.5);
  assert.equal(result.status, "passed");
  assert.equal(result.certifiable, true);
  assert.deepEqual(result.missing, []);
});

test("the exam weight of the course is used", () => {
  const result = gradeResult(
    { ...plan, examWeight: 60 },
    { "teste.1": 10, "teste.2": 10, "trab.1": 10, exam: 15 },
  );
  assert.equal(result.final, 13);
});

test("missing grades keep the result open", () => {
  const partial = gradeResult(plan, { "teste.1": 12 });
  assert.equal(partial.status, "in_progress");
  assert.equal(partial.final, null);
  assert.deepEqual(partial.missing, [
    "2.º Teste escrito",
    "Trabalho",
    "Exame final",
  ]);
  const noExam = gradeResult(plan, {
    "teste.1": 12,
    "teste.2": 12,
    "trab.1": 12,
  });
  assert.equal(noExam.status, "awaiting_exam");
  assert.equal(noExam.frequency, 12);
  assert.equal(noExam.final, null);
  assert.equal(noExam.certifiable, false);
});

test("an exam below 10 calls for the resit, which then replaces it", () => {
  const base = { "teste.1": 16, "teste.2": 16, "trab.1": 16 };
  const low = gradeResult(plan, { ...base, exam: 8 });
  assert.equal(low.status, "resit");
  assert.deepEqual(low.missing, ["Exame de recorrência"]);
  assert.equal(low.final, null);
  const resat = gradeResult(plan, { ...base, exam: 8, resit: 12 });
  assert.equal(resat.examUsed, 12);
  assert.equal(resat.final, 14);
  assert.equal(resat.status, "passed");
  // Without a resit in the plan the exam counts as it is.
  const noResit = gradeResult({ ...plan, resit: false }, { ...base, exam: 3 });
  assert.equal(noResit.final, 9.5);
  assert.equal(noResit.status, "failed");
  // A resit grade is ignored when the exam was passed.
  const passed = gradeResult(plan, { ...base, exam: 12, resit: 2 });
  assert.equal(passed.examUsed, 12);
  const resitComponent = planComponents(plan).at(-1)!;
  assert.equal(componentApplies(resitComponent, { exam: 12 }), false);
  assert.equal(componentApplies(resitComponent, { exam: 9 }), true);
});

test("without an exam the continuous average is the final mark", () => {
  const result = gradeResult(
    { ...plan, exam: false, resit: false },
    { "teste.1": 9, "teste.2": 9, "trab.1": 10 },
  );
  assert.equal(result.final, 9.5);
  assert.equal(result.status, "failed");
});

test("courses without their own plan get one from the older weighted plan", () => {
  const derived = planOf({
    id: "x",
    tests: [
      { type: "Teste escrito", qty: 2, peso: 40 },
      { type: "Exame final", qty: 1, peso: 60 },
    ],
  });
  assert.deepEqual(derived.types, [
    { id: "teste-escrito", name: "Teste escrito", count: 2 },
  ]);
  assert.equal(derived.exam, true);
  const own = planOf({
    assessment: {
      types: [{ id: "oral", name: "Oral", count: 3 }],
      exam: false,
      resit: true,
    },
  });
  assert.equal(own.exam, false);
  assert.equal(own.resit, false, "no resit without an exam");
  assert.equal(own.types[0].count, 3);
});

test("plans are validated before they are saved", () => {
  assert.equal(planError(plan), "");
  assert.match(planError({ ...plan, types: [] }), /pelo menos um tipo/);
  assert.match(
    planError({ ...plan, types: [{ id: "a", name: "Exame final", count: 1 }] }),
    /Exame final/,
  );
  assert.match(planError({ ...plan, examWeight: 100 }), /peso do exame/);
  assert.equal(normalisePlan(null), null);
  assert.equal(
    normalisePlan({ types: [{ name: "Teste", count: 50 }] })?.types[0].count,
    10,
  );
});

test("stored scores are read whatever their shape", () => {
  assert.deepEqual(readScores({ scores: { "teste.1": "12,5", exam: 14 } }), {
    "teste.1": 12.5,
    exam: 14,
  });
  // Older entries: the exam under "ex", or recorded apart.
  assert.deepEqual(readScores({ ex: "11" }), { exam: 11 });
  assert.deepEqual(readScores(undefined, 9), { exam: 9 });
  assert.deepEqual(readScores({ scores: { exam: 15 } }, 9), { exam: 15 });
});
