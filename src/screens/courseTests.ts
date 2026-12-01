// Assessment plans of courses: shared by the courses screen and the course
// catalogue in settings.

const TDEF = {
  ing: [
    ["Teste escrito", 2, 40],
    ["Teste oral", 1, 20],
    ["Exame final", 1, 40],
  ],
  inf: [
    ["Trabalho prático", 3, 45],
    ["Teste escrito", 1, 25],
    ["Exame final", 1, 30],
  ],
  adm: [
    ["Mini-teste", 4, 40],
    ["Simulado de exame", 2, 60],
  ],
  e7: [
    ["Teste escrito", 3, 60],
    ["Trabalho", 2, 20],
    ["Mini-teste", 2, 20],
  ],
  e11: [
    ["Teste escrito", 3, 70],
    ["Mini-teste", 3, 30],
  ],
};

/** The course's assessment plan: its own, or the default for its subject. */
export const testsOf = (c) =>
  c.tests ||
  (TDEF[c.id] || []).map(([type, qty, peso]) => ({ type, qty, peso }));

/** One-line summary of a course's assessment plan. */
export const testPlan = (course) => {
  const tests = testsOf(course);
  const count = tests.reduce((a, t) => a + t.qty, 0);
  return tests.length
    ? count +
        (count === 1 ? " avaliação: " : " avaliações: ") +
        tests.map((t) => `${t.type} ${t.peso}%`).join(" · ")
    : "Sem plano de avaliação";
};
