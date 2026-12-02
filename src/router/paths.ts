export const screenPaths = {
  dash: "/dashboard",
  students: "/students",
  courses: "/courses",
  payments: "/payments",
  expenses: "/expenses",
  reports: "/reports",
  settings: "/settings",
};

/** The platform administration area (whitelisted administrators only). */
export const ADMIN_PATH = "/administrator";

export const adminTabs = ["centres", "audit", "sign-ins"] as const;

export type AdminTab = (typeof adminTabs)[number];

export function isAdminPath(path: string) {
  return path === ADMIN_PATH || path.startsWith(ADMIN_PATH + "/");
}

/** The administration tab of a path, or null when the path is not one. */
export function adminTabFromPath(path: string): AdminTab | null {
  if (!isAdminPath(path)) return null;
  const tab = path.slice(ADMIN_PATH.length + 1) || "centres";
  return (adminTabs as readonly string[]).includes(tab)
    ? (tab as AdminTab)
    : null;
}

/** Separators of a class page (Turmas → turma). */
export const classTabs = [
  "alunos",
  "presencas",
  "avaliacoes",
  "certificados",
] as const;

export type ClassTab = (typeof classTabs)[number];

export const authPaths = {
  login: "/login",
  noAccess: "/no-access",
};

export function screenFromPath(path) {
  if (/^\/students\/(new|[^/]+)$/.test(path)) return "students";
  if (/^\/courses\/(classes\/[^/]+|[^/]+)$/.test(path)) return "courses";
  // Attendance and grades now live in the class (Turmas): older links open it.
  if (/^\/(attendance|grades)(\/[^/]+)?$/.test(path)) return "courses";
  if (/^\/(reports|settings)\/[^/]+$/.test(path)) return path.split("/")[1];
  return Object.keys(screenPaths).find(
    (screen) => screenPaths[screen] === path,
  );
}

export function authFromPath(path) {
  if (/^\/convite\/[^/]+$/.test(path)) return "login";
  return Object.keys(authPaths).find((auth) => authPaths[auth] === path);
}

export function canAccessScreen(screen, role) {
  return (
    role !== "prof" ||
    !["payments", "expenses", "reports", "settings"].includes(screen)
  );
}
