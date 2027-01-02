import { classTabs, screenFromPath, screenPaths } from "./paths.ts";
import type { createMockData } from "../data/mockData.ts";
import { isMonth, monthCount } from "../data/periods.ts";
import { currentMonth, currentYear } from "../data/today.ts";

/** The tuition period the payments screen shows by default: this year. */
export const defaultPayFrom = () => currentYear() + "-01-01";
export const defaultPayTo = () => currentYear() + "-12-31";

/** Rows per page in lists unless the user picks another size. */
export const DEFAULT_PAGE_SIZE = 25;

type NavigationState = Record<string, any>;
type MockData = ReturnType<typeof createMockData>;

// Each field: its name in the state, in the URL and its default value (a
// function when it depends on today).
const fields = {
  students: [
    ["q", "q", ""],
    ["stuFilter", "status", "all"],
    ["stuTurma", "class", "all"],
    ["stuYear", "year", "all"],
    ["stuFrom", "from", ""],
    ["stuTo", "to", ""],
    ["sortDir", "order", "asc"],
    ["tab", "tab", "resumo"],
    ["wz", "step", 0],
  ],
  courses: [
    ["cdTab", "tab", "turmas"],
    ["cdTurma", "class", "all"],
    ["tfSt", "status", "all"],
    ["tfFrom", "from", "all"],
    ["tfTo", "to", "all"],
    // Class page: separator, assessment being graded, attendance day.
    ["cwTab", "view", "alunos"],
    ["cwComp", "assessment", ""],
    ["attDate", "date", ""],
  ],
  reports: [
    ["repFrom", "from", ""],
    ["repTo", "to", ""],
  ],
  payments: [
    ["payTab", "tab", "all"],
    // Due periods ("YYYY-MM") of the tuition listed.
    ["pFrom", "from", defaultPayFrom],
    ["pTo", "to", defaultPayTo],
    ["pq", "q", ""],
    ["pCourse", "course", "all"],
    ["pSort", "sort", "st"],
    ["pDir", "dir", "asc"],
    ["pPage", "page", 0],
    ["pSize", "size", DEFAULT_PAGE_SIZE],
  ],
  expenses: [
    ["xTab", "tab", "month"],
    // Month shown, "YYYY-MM", or the first of a period that goes to xMonthTo.
    ["xMonth", "month", currentMonth],
    ["xMonthTo", "until", ""],
    ["xq", "q", ""],
  ],
  settings: [
    ["sUq", "q", ""],
    ["sUr", "role", "all"],
    ["sUc", "centre", "cur"],
    ["sUs", "status", "all"],
  ],
};

const tables = {
  students: ["stu"],
  courses: ["tur", "cdt", "cds", "att", "cws"],
  expenses: ["xl", "xmp", "xh"],
};

const reset = {
  sheet: null,
  newOpen: false,
  courseSel: null,
  tDetail: null,
  spot: false,
  sq: "",
  expOpen: false,
  turmaOpen: false,
  photoOpen: false,
  editOpen: false,
  docOpen: null,
  payModal: null,
  payModalId: null,
  cView: null,
  rcCh: null,
  rcpt: null,
  xDet: null,
  xH: null,
  xPay: null,
  xPayId: null,
  xCan: null,
  inv: null,
  uDet: null,
  pfU: null,
  tAs: null,
  tCancel: null,
  act: null,
  cwStu: null,
  certFor: null,
};

const tabValues = {
  reports: ["fin", "desp", "insc", "desist", "acad"],
  settings: ["users", "roles", "profs", "catalog", "enrolment", "certificates"],
};

const valueOf = (fallback) =>
  typeof fallback === "function" ? fallback() : fallback;
const ids = (records, id) => records?.some((record) => record.id === id);
const number = (value, fallback) =>
  /^\d+$/.test(value || "") ? Math.min(10000, Number(value)) : fallback;

export function readNavigation(
  pathname: string,
  search: string,
  data: MockData,
): NavigationState | null {
  const screen = screenFromPath(pathname);
  if (!screen) return null;
  const params = new URLSearchParams(search);
  const state: NavigationState = {
    ...reset,
    screen,
    sorts: {},
    pgs: {},
    xF: {},
  };
  for (const [field, key, initial] of fields[screen] || []) {
    const fallback = valueOf(initial);
    const value = params.get(key);
    state[field] =
      value === null
        ? fallback
        : typeof fallback === "number"
          ? number(value, fallback)
          : value;
  }
  for (const key of tables[screen] || []) {
    const sort = params.get(`sort.${key}`);
    if (sort && /^[\w-]+$/.test(sort))
      state.sorts[key] = {
        k: sort,
        dir: params.get(`dir.${key}`) === "desc" ? "desc" : "asc",
      };
    const page = params.get(`page.${key}`);
    const size = params.get(`size.${key}`);
    if (page !== null || size !== null)
      state.pgs[key] = {
        p: number(page, 0),
        size: number(size, DEFAULT_PAGE_SIZE) || DEFAULT_PAGE_SIZE,
      };
  }
  state.tenant = Math.min(
    Math.max(number(params.get("tenant"), 0), 0),
    (data.tenants?.length || 1) - 1,
  );
  if (screen === "students") {
    const student = pathname.slice("/students/".length);
    if (pathname === "/students/new") state.newOpen = true;
    else if (student && pathname !== "/students") {
      if (!ids(data.students, student)) return null;
      state.sel = student;
      state.sheet = "student";
    }
    if (state.stuTurma !== "all" && !ids(data.turmas, state.stuTurma))
      state.stuTurma = "all";
    if (
      ![
        "resumo",
        "pagamentos",
        "presencas",
        "avaliacoes",
        "documentos",
      ].includes(state.tab)
    )
      state.tab = "resumo";
  }
  if (screen === "courses") {
    const legacy = /^\/(attendance|grades)(?:\/([^/]+))?$/.exec(pathname);
    if (legacy) {
      // Older attendance and grades links open that page of the class.
      if (legacy[2] && !ids(data.turmas, legacy[2])) return null;
      state.tDetail = legacy[2] || null;
      state.cwTab = legacy[1] === "attendance" ? "presencas" : "avaliacoes";
    } else if (pathname.startsWith("/courses/classes/")) {
      const id = pathname.slice("/courses/classes/".length);
      if (!ids([...data.turmas, ...(data.pastTurmas || [])], id)) return null;
      state.tDetail = id;
    } else if (pathname !== "/courses") {
      const id = pathname.slice("/courses/".length);
      if (!ids(data.courses, id)) return null;
      state.courseSel = id;
    }
    if (!["turmas", "alunos", "testes"].includes(state.cdTab))
      state.cdTab = "turmas";
    if (state.cdTurma !== "all" && !ids(data.turmas, state.cdTurma))
      state.cdTurma = "all";
    if (!(classTabs as readonly string[]).includes(state.cwTab))
      state.cwTab = "alunos";
    if (!/^[\w.-]{0,60}$/.test(state.cwComp)) state.cwComp = "";
    if (state.attDate && !/^\d{4}-\d{2}-\d{2}$/.test(state.attDate))
      state.attDate = "";
  }
  if (tabValues[screen]) {
    const tab = pathname.slice(screenPaths[screen].length + 1);
    if (tab && !tabValues[screen].includes(tab)) return null;
    state[screen === "reports" ? "repTab" : "setTab"] =
      tab || tabValues[screen][0];
  }
  if (screen === "payments") {
    if (!["late", "pending", "paid", "cancel", "all"].includes(state.payTab))
      state.payTab = "all";
    if (!["due", "student", "amt", "st"].includes(state.pSort))
      state.pSort = "st";
    if (!["asc", "desc"].includes(state.pDir)) state.pDir = "asc";
    if (!ids(data.courses, state.pCourse) && state.pCourse !== "all")
      state.pCourse = "all";
    state.pSize = Math.max(1, state.pSize);
    // Due dates (ISO); links with whole months ("YYYY-MM") still work.
    const month = /^\d{4}-(0[1-9]|1[0-2])$/;
    const day = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
    if (month.test(state.pFrom)) state.pFrom += "-01";
    if (month.test(state.pTo)) {
      const [y, m] = state.pTo.split("-").map(Number);
      state.pTo +=
        "-" + String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0");
    }
    if (!day.test(state.pFrom)) state.pFrom = defaultPayFrom();
    if (!day.test(state.pTo)) state.pTo = defaultPayTo();
    if (state.pTo < state.pFrom) state.pTo = state.pFrom;
  }
  if (screen === "expenses") {
    if (!["month", "list", "rec", "rep"].includes(state.xTab))
      state.xTab = "month";
    // Older links carry only the month number, always of 2026.
    if (/^\d{1,2}$/.test(state.xMonth))
      state.xMonth = "2026-" + state.xMonth.padStart(2, "0");
    if (!isMonth(state.xMonth)) state.xMonth = currentMonth();
    // A period of up to five years.
    if (
      !isMonth(state.xMonthTo) ||
      state.xMonthTo <= state.xMonth ||
      monthCount({ from: state.xMonth, to: state.xMonthTo }) > 60
    )
      state.xMonthTo = "";
    for (const key of ["cat", "from", "to", "min", "max", "meth", "rec"])
      if (params.has(`filter.${key}`))
        state.xF[key] = params.get(`filter.${key}`);
  }
  const modal = params.get("modal");
  const id = params.get("id");
  if (modal === "search") {
    state.spot = true;
    state.sq = params.get("search") || "";
  }
  if (modal === "new-class" && screen === "courses") state.turmaOpen = true;
  if (modal === "new-expense" && screen === "expenses") state.expOpen = true;
  if (state.sheet === "student") {
    // Enrolment in a class: the enrolment wizard over the profile.
    if (modal === "enroll") {
      state.newOpen = true;
      state.wzMode = "class";
      state.renewSid = state.sel;
      state.wz = 0;
    }
    if (modal === "photo") state.photoOpen = true;
    if (modal === "edit") state.editOpen = true;
    if (modal === "document")
      state.docOpen = {
        mode: params.get("mode") || "add",
        ...(id ? { id } : {}),
      };
  }
  if (screen === "payments") {
    if (modal === "charge" && id) state.cView = id;
    if (modal === "receipt" && id) state.rcCh = id;
    if (modal === "pay" && id) state.payModalId = id;
  }
  if (screen === "expenses") {
    if (modal === "expense" && id) state.xDet = id;
    if (modal === "history" && id)
      state.xH = { type: params.get("type") === "rec" ? "rec" : "cat", id };
    if (modal === "cancel-expense" && id)
      state.xCan = { id, reason: "Serviço não prestado", note: "" };
    if (modal === "pay-expense" && id) state.xPayId = id;
    if (
      params.get("parent") === "expense" &&
      id &&
      (state.xCan || state.xPayId)
    )
      state.xDet = id;
  }
  if (modal === "profile" && id) state.pfU = id;
  if (screen === "courses" && modal === "cancel-class" && ids(data.turmas, id))
    state.tCancel = id;
  if (screen === "courses" && state.tDetail && id) {
    // A student of the class (attendance and grades) or their certificate.
    if (modal === "class-student" && ids(data.students, id)) state.cwStu = id;
    if (modal === "certificate" && ids(data.students, id)) state.certFor = id;
  }
  if (screen === "settings") {
    if (modal === "user" && id) state.uDet = id;
    if (modal === "invite" || modal === "create-user")
      state.inv = {
        mode: modal === "invite" ? "invite" : "create",
        email: "",
        name: "",
        phone: "",
        role: "professor",
        cens: {},
        turmas: {},
      };
  }
  return state;
}

export function writeNavigation(state: NavigationState): string {
  const screen =
    state.newOpen || state.sheet === "student"
      ? "students"
      : state.tDetail
        ? "courses"
        : screenPaths[state.screen]
          ? state.screen
          : "dash";
  let pathname = screenPaths[screen];
  const params = new URLSearchParams();
  if (screen === "students") {
    if (state.newOpen && state.wzMode !== "class") pathname += "/new";
    else if (state.sheet === "student" && state.sel)
      pathname += `/${encodeURIComponent(state.sel)}`;
  }
  if (screen === "courses") {
    if (state.tDetail)
      pathname += `/classes/${encodeURIComponent(state.tDetail)}`;
    else if (state.courseSel)
      pathname += `/${encodeURIComponent(state.courseSel)}`;
  }
  if (tabValues[screen]) {
    const tab = state[screen === "reports" ? "repTab" : "setTab"];
    if (tab && tab !== tabValues[screen][0])
      pathname += `/${encodeURIComponent(tab)}`;
  }
  // The class page's own fields only while a class is open.
  const classFields = new Set(["cwTab", "cwComp", "attDate"]);
  for (const [field, key, fallback] of fields[screen] || []) {
    if (screen === "courses" && classFields.has(field) && !state.tDetail)
      continue;
    if (
      screen === "courses" &&
      state.tDetail &&
      ["cdTab", "cdTurma", "tfSt", "tfFrom", "tfTo"].includes(field)
    )
      continue;
    if (
      (field === "attDate" && state.cwTab !== "presencas") ||
      (field === "cwComp" && state.cwTab !== "avaliacoes")
    )
      continue;
    if (state[field] != null && state[field] !== valueOf(fallback))
      params.set(key, String(state[field]));
  }
  for (const key of tables[screen] || []) {
    const sort = state.sorts?.[key];
    const page = state.pgs?.[key];
    if (sort?.k) {
      params.set(`sort.${key}`, sort.k);
      if (sort.dir === "desc") params.set(`dir.${key}`, "desc");
    }
    if (page?.p) params.set(`page.${key}`, String(page.p));
    if (page?.size && page.size !== DEFAULT_PAGE_SIZE)
      params.set(`size.${key}`, String(page.size));
  }
  if (state.tenant) params.set("tenant", String(state.tenant));
  if (screen === "expenses")
    for (const [key, value] of Object.entries(state.xF || {}))
      if (value && value !== "all") params.set(`filter.${key}`, String(value));
  const modal = (name: string, id?: string) => {
    params.set("modal", name);
    if (id) params.set("id", String(id));
  };
  if (state.spot) {
    modal("search");
    if (state.sq) params.set("search", state.sq);
  } else if (screen === "students" && state.sheet === "student") {
    if (state.newOpen && state.wzMode === "class") modal("enroll");
    else if (state.photoOpen) modal("photo");
    else if (state.editOpen) modal("edit");
    else if (state.docOpen) {
      modal("document", state.docOpen.id);
      params.set("mode", state.docOpen.mode);
    }
  } else if (screen === "courses" && state.turmaOpen) modal("new-class");
  else if (screen === "courses" && state.tDetail && state.certFor)
    modal("certificate", state.certFor);
  else if (screen === "courses" && state.tDetail && state.cwStu)
    modal("class-student", state.cwStu);
  else if (screen === "courses" && state.tCancel)
    modal("cancel-class", state.tCancel);
  else if (screen === "expenses") {
    if (state.expOpen) modal("new-expense");
    else if (state.xPay || state.xPayId)
      modal("pay-expense", state.xPay?.id || state.xPayId);
    else if (state.xCan) modal("cancel-expense", state.xCan.id);
    else if (state.xDet) modal("expense", state.xDet);
    else if (state.xH) {
      modal("history", state.xH.id);
      params.set("type", state.xH.type);
    }
  } else if (screen === "settings") {
    if (state.uDet) modal("user", state.uDet);
    else if (state.inv)
      modal(state.inv.mode === "create" ? "create-user" : "invite");
    else if (state.pfU) modal("profile", state.pfU);
  } else if (screen === "payments") {
    if (state.payModal || state.payModalId)
      modal("pay", state.payModal?.k || state.payModalId);
    else if (state.cView) modal("charge", state.cView);
    else if (state.rcCh) modal("receipt", state.rcCh);
  }
  if (screen === "expenses" && state.xDet && (state.xPay || state.xCan))
    params.set("parent", "expense");
  if (!params.has("modal") && state.pfU) modal("profile", state.pfU);
  return pathname + (params.size ? `?${params}` : "");
}

export function shouldReplaceNavigation(previousState, state) {
  return (
    previousState.screen === state.screen &&
    ["q", "pq", "xq", "sUq", "sq"].some(
      (key) => previousState[key] !== state[key],
    )
  );
}
