export const MOCK_STORAGE_KEY = "omniscience-mock-api-v4";

export const users = {
  secretary: {
    name: "Yolanda Mabunda",
    firstName: "Yolanda",
    email: "yolanda@omniscience.co.mz",
    roleLabel: "Secretaria",
  },
  teacher: {
    name: "Valter Xirinda",
    firstName: "Valter",
    email: "valter@omniscience.co.mz",
    roleLabel: "Professor",
  },
  manager: {
    name: "Américo Chaquisse",
    firstName: "Américo",
    email: "americo@omniscience.co.mz",
    roleLabel: "Gestor principal",
  },
  finance: {
    name: "Celeste Muianga",
    firstName: "Celeste",
    email: "celeste@omniscience.co.mz",
    roleLabel: "Secretaria",
  },
  suspended: {
    name: "Pedro Langa",
    firstName: "Pedro",
    email: "pedro@omniscience.co.mz",
    roleLabel: "Secretaria",
  },
  noCentre: {
    name: "Ana Macamo",
    firstName: "Ana",
    email: "ana.macamo@gmail.com",
    roleLabel: "",
  },
};

export const personas = {
  secretária: "secretary",
  secretaria: "secretary",
  professor: "teacher",
  gestor: "manager",
  financeiro: "finance",
  suspenso: "suspended",
  "sem centro": "noCentre",
};

export function userFor(persona) {
  const key = personas[persona.toLowerCase()] || persona;
  const user = users[key];
  if (!user) throw new Error(`Unknown persona "${persona}"`);
  return user;
}

export const screens = {
  Painel: { path: "/dashboard", heading: "Bom dia" },
  Início: { path: "/dashboard", heading: "Bom dia" },
  Estudantes: { path: "/students", heading: "Estudantes" },
  // Attendance, grades and certificates are separators of each class.
  Turmas: { path: "/courses", heading: "Turmas" },
  "Cursos e turmas": { path: "/courses", heading: "Turmas" },
  "As minhas turmas": { path: "/courses", heading: "As minhas turmas" },
  Mensalidades: { path: "/payments", heading: "Mensalidades" },
  Despesas: { path: "/expenses", heading: "Despesas" },
  Relatórios: { path: "/reports", heading: "Relatórios" },
  Definições: { path: "/settings", heading: "Definições" },
};

/** Demo classes opened directly by id (Turmas → turma). */
export const demoClasses = {
  "Inglês 1º Nível": "t1",
  "Inglês 2º Nível": "t2",
};

/** Separators of a class page and their `view` URL parameter. */
export const classTabs = {
  Estudantes: "alunos",
  Presenças: "presencas",
  Avaliações: "avaliacoes",
  Certificados: "certificados",
};

/**
 * A brand-new centre with no students or classes, used by the end-to-end
 * academic and expense flows. The app's reference date ("today" for
 * enrolments, fees and expenses) is fixed at 2026-10-01.
 */
export const flow = {
  centre: {
    name: "Centro E2E",
    place: "Maputo · Sommerschield",
    slug: "centro-e2e-maputo",
    nuit: "400123456",
    fee: 500,
  },
  admin: "secretária",
  course: { name: "Programação Web", levels: "Nível único" },
  // Three written tests and the final exam, which weighs 60% of the final grade.
  assessments: {
    types: [{ name: "Teste escrito", count: 3 }],
    examWeight: 60,
  },
  room: { name: "Sala E2E", capacity: 10 },
  // Three months: from the first day of October to the last day of December.
  class: {
    course: "Programação Web",
    name: "Turma A",
    teacher: "Yolanda Mabunda",
    room: "Sala E2E",
    startTime: "17:00",
    endTime: "18:30",
    days: "Ter · Qui",
    startDate: "2026-10-01",
    endDate: "2026-12-31",
  },
  student: { firstName: "Lúcia", surname: "Teste", name: "Lúcia Teste" },
};
