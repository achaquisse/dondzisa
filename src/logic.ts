import React from "react";
import type { NavigateFunction } from "react-router-dom";
import i18n from "./i18n.ts";
import { errorCause, errorDetail, logError } from "./data/errors.ts";
import type { ErrorCause } from "./data/errors.ts";
import { comparePt, formatMzn, instantLabel, nowInstant } from "./data/intl.ts";
import type {
  ListPage,
  ListParams,
  ManagementData,
  ScanRequest,
  ScanResult,
} from "./data/api.ts";
import { documentSides } from "./data/documentScan.ts";
import {
  dataUrlPayload,
  imageCaptureMessage,
  loadImageFile,
} from "./data/imageCapture.ts";
import {
  ADMIN_PATH,
  authFromPath,
  authPaths,
  canAccessScreen,
  isAdminPath,
} from "./router/paths.ts";
import {
  DEFAULT_PAGE_SIZE,
  defaultPayFrom,
  defaultPayTo,
  readNavigation,
  shouldReplaceNavigation,
  writeNavigation,
} from "./router/navigation.ts";
import {
  getAccessToken,
  resumeGoogleRedirect,
  saveLastCentre,
  signInWithGoogle,
  startGoogleRedirect,
  toApiError,
} from "./data/api.ts";
import type { InvitationDelivery } from "./data/invitationEmail.ts";
import type {
  AuthCentre,
  AuthUser,
  GoogleSignInResult,
} from "./auth/association.ts";
import { googleConfig } from "./auth/googleConfig.ts";
import {
  createMockCredential,
  MOCK_GOOGLE_ACCOUNTS,
  profilePictureForEmail,
} from "./auth/googleIdentity.ts";
import {
  appRoleFor,
  pickCentre,
  readLastCentre,
  writeLastCentre,
} from "./auth/session.ts";
import type { StudentImageChange } from "./data/resources.ts";
import {
  EMPTY_CREDENTIALS,
  isEmail,
  receiptMessage,
  whatsappRecipients,
} from "./data/receiptDelivery.ts";
import type {
  CredentialsStatus,
  ReceiptChannel,
  ReceiptDeliveryRequest,
  ReceiptDeliveryResult,
} from "./data/receiptDelivery.ts";
import {
  blobBase64,
  receiptFileName,
  receiptPdf,
  saveBlob,
  shareReceiptFile,
} from "./data/receiptPdf.ts";
import type { ReceiptDocument } from "./data/receiptPdf.ts";
import { capturedStudentImages } from "./data/studentImages.ts";
import { isAccessingCentre } from "./admin/centreAccess.ts";
import {
  BASE_ENROLMENT_YEAR,
  cancelledEnrolments,
  classInYear,
  classOpenForYear,
  classRemainingYears,
  dayLabel,
  enrolmentFeeKey,
  enrolmentYearOptions,
  isEnrolledFor,
  isEnrolmentFeeKey,
  studentEnrolmentYears,
} from "./data/enrolmentYears.ts";
import * as studentProfile from "./data/studentProfile.ts";
import {
  INPUT_RULES as IR,
  phoneError,
  studentFormError,
  guardianError,
  ADULT_AGE,
  ageOn,
  localTodayIso,
} from "./data/inputRules.ts";

import { isIsoDate } from "./data/attendanceSessions.ts";
import { chargeReceipt, studentCharges } from "./data/listViews.ts";
import { addDays, periodEnd, tuitionRules } from "./data/tuition.ts";
import {
  allocateDiscount,
  DISCOUNT_REASONS,
  discountLabel,
  evaluateDiscount,
  reasonError,
} from "./data/discounts.ts";
import { downloadPdf, downloadXlsx } from "./data/reportExport.ts";
import type { ExportDocument } from "./data/reportExport.ts";
import { renameIdsInPlace, replaceIds, translateIds } from "./data/identity.ts";
import { coursesView } from "./screens/courses.ts";
import {
  DEFAULT_EXAM_WEIGHT,
  planError,
  planOf,
  planSummary,
} from "./data/assessment.ts";
import { studentsView } from "./screens/students.ts";
import { expensesView } from "./screens/expenses.ts";
import { reportsView, reportTabs } from "./screens/reports.ts";
import { settingsView } from "./screens/settings.ts";
import { dashboardView } from "./screens/dashboard.ts";
import { paymentsView } from "./screens/payments.ts";
import { studentProfileView } from "./screens/studentProfile.ts";
import { newStudentView } from "./screens/newStudent.ts";
import {
  BLANK_COURSE,
  BLANK_STUDENT,
  BLANK_TURMA,
  DOCUMENT_JPEG_QUALITY,
} from "./screens/shared.ts";
import {
  currentMonth,
  receiptNumber,
  todayIso,
  todayLabel,
} from "./data/today.ts";

type ManagementProps = {
  routePath: string;
  routeSearch: string;
  navigate: NavigateFunction;
  data: ManagementData | null;
  authenticated: boolean;
  onDataChange: (changes: Partial<ManagementData>) => void;
  onAuthenticated: () => void;
  onSignOut: () => void;
  fetchListPage?: (path: string, params: ListParams) => Promise<ListPage>;
  fetchResource?: (
    path: string,
    params: ListParams,
  ) => Promise<Record<string, any>>;
  centre?: string | null;
  onCentreChange?: (slug: string) => void;
  scanDocument?: (request: ScanRequest) => Promise<ScanResult>;
  sendReceipt?: (
    request: ReceiptDeliveryRequest,
  ) => Promise<ReceiptDeliveryResult>;
  /** Emails an invitation, once it is saved. */
  emailInvitation?: (invitation: {
    id: string;
    centre: string;
  }) => Promise<InvitationDelivery>;
  /** Whether the centre's providers are configured (read by the Gestor). */
  messagingCredentials?: {
    load: () => Promise<CredentialsStatus>;
  };
  onStudentImagesChange?: (changes: StudentImageChange[]) => void;
  waitForStudentSaves?: () => Promise<void>;
};

class DCLogic extends React.Component<ManagementProps, Record<string, any>> {}

/** Pause in typing before the student search runs. */
const SEARCH_DEBOUNCE_MS = 250;
export class Logic extends DCLogic {
  [key: string]: any;

  D: any = this.props.data?.records;
  _A: any = this.props.data?.admin;
  _X: any = this.props.data?.finance;

  state: Record<string, any> = {
    ready: false,
    auth: "login",
    meU: null,
    noAccess: null,
    gBusy: false,
    gErr: "",
    gErrCause: null as ErrorCause | null,
    gPick: null,
    pfU: null,
    pfEd: null,
    uDet: null,
    rmUser: null,
    inv: null,
    cF: null,
    catalogForm: null,
    tAs: null,
    auOpen: null,
    xDet: null,
    xPay: null,
    xCan: null,
    xH: null,
    screen: "dash",
    role: "gestor",
    tenant: 0,
    tenantOpen: false,
    userOpen: false,
    drawer: false,
    w: window.innerWidth,
    sel: "s1",
    tab: "resumo",
    q: "",
    stuFilter: "all",
    att: {},
    grades: {},
    cwTab: "alunos",
    cwComp: "",
    cwStu: null,
    certFor: null,
    payTab: "all",
    paid: {},
    cancelled: {},
    disc: {},
    payModal: null,
    pFrom: defaultPayFrom(),
    pTo: defaultPayTo(),
    pq: "",
    pCourse: "all",
    pSort: "st",
    pDir: "asc",
    pPage: 0,
    pSize: DEFAULT_PAGE_SIZE,
    payInfo: {},
    rcCh: null,
    expCat: "all",
    efCat: "serv",
    ef: {
      title: "",
      amount: "",
      date: todayIso(),
      desc: "",
      method: "Transferência",
      recurring: false,
    },
    extraExp: [],
    repTab: "fin",
    setTab: "users",
    ocr: 0,
    ocrPct: 0,
    form: {},
    newTurma: "t1",
    docs: {},
    toast: null,
    sheet: null,
    newOpen: false,
    expOpen: false,
    turmaOpen: false,
    turmaForm: null,
    cancelledT: {},
    tCancel: null,
    tDetail: null,
    collapsed: false,
    tDays: { Seg: true, Qua: true, Sex: true },
    ...this.props.data?.operations,
  };

  operationKeys = [
    "enr",
    "att",
    "grades",
    "paid",
    "cancelled",
    "cancelMeta",
    "disc",
    "unpaid",
    "payInfo",
    "exam",
    "evals",
    "docsL",
    "cancelledT",
    "rc",
    "cs",
  ];

  snapshot(): ManagementData {
    return {
      records: this.D,
      admin: this._A,
      finance: this._X,
      operations: Object.fromEntries(
        this.operationKeys
          .filter((key) => this.state[key] !== undefined)
          .map((key) => [key, this.state[key]]),
      ),
    };
  }

  lastSnapshot = this.props.data
    ? Object.fromEntries(
        Object.entries(this.snapshot()).map(([key, value]) => [
          key,
          JSON.stringify(value),
        ]),
      )
    : {};

  persistChanges() {
    if (!this.props.data || !this.props.authenticated) return;
    const snapshot = this.snapshot();
    const changes: Partial<ManagementData> = {};
    for (const key of Object.keys(snapshot) as (keyof ManagementData)[]) {
      const serialized = JSON.stringify(snapshot[key]);
      if (serialized !== this.lastSnapshot[key]) {
        this.lastSnapshot[key] = serialized;
        (changes as Record<string, unknown>)[key] = JSON.parse(serialized);
      }
    }
    if (Object.keys(changes).length) {
      this.props.onDataChange(changes);
      this._dataGen++;
      this.setState((st) => ({ remoteV: (st.remoteV || 0) + 1 }));
    }
  }

  _dataGen = 0;
  _remote: Record<string, any> = {};
  _gone = false;

  renameIds(map: ReadonlyMap<string, string>) {
    if (this._gone || !this.props.data) return;
    renameIdsInPlace(this.D, map);
    renameIdsInPlace(this._A, map);
    renameIdsInPlace(this._X, map);
    for (const key of Object.keys(this.lastSnapshot))
      this.lastSnapshot[key] = replaceIds(this.lastSnapshot[key], map);
    this._dataGen++;
    this.setState((st) => {
      const patch: Record<string, any> = {};
      for (const [key, value] of Object.entries(st)) {
        const renamed = translateIds(value, map);
        if (JSON.stringify(renamed) !== JSON.stringify(value))
          patch[key] = renamed;
      }
      return { ...patch, remoteV: (st.remoteV || 0) + 1 };
    });
  }

  /** Expenses the server registered by itself, already saved. */
  addExpenses(expenses: any[]) {
    if (this._gone || !this._X) return;
    this.persistChanges();
    this._X.L.push(...expenses);
    this.lastSnapshot.finance = JSON.stringify(this._X);
    this._dataGen++;
    this.setState((st) => ({ xv: (st.xv || 0) + 1 }));
  }

  canUseCentre(slug) {
    const tenant = this.D?.tenants.find((t) => t.slug === slug),
      me =
        this.state.meU && this._A?.users.find((u) => u.id === this.state.meU);
    if (!tenant || tenant.status === "archived") return false;
    return !me || !!(me.cen || {})[slug];
  }

  followCentre() {
    const { centre, onCentreChange } = this.props;
    if (this.state.auth || !this.state.ready || !centre || !onCentreChange)
      return;
    const slug = this.D?.tenants[this.state.tenant]?.slug;
    if (!slug || slug === centre) return;
    if (!this.canUseCentre(slug)) {
      const home = this.D.tenants.findIndex((t) => t.slug === centre);
      if (home >= 0 && home !== this.state.tenant)
        this.setState({ tenant: home });
      return;
    }
    try {
      const session = JSON.parse(
        localStorage.getItem("omni_auth_v1") || "null",
      );
      if (session?.in)
        localStorage.setItem(
          "omni_auth_v1",
          JSON.stringify({
            ...session,
            tenant: this.state.tenant,
            centre: slug,
          }),
        );
    } catch (e) {}
    onCentreChange(slug);
  }

  remotePage(key, path, params, offset, limit) {
    const screens = {
      stu: "students",
      tur: "courses",
      cdt: "courses",
      cds: "courses",
      att: "courses",
      cws: "courses",
      pay: "payments",
      xmp: "expenses",
      xl: "expenses",
    };
    // The history of a category ("xh") also opens from the reports, and its
    // list is only requested while it is open.
    if (key !== "xh" && screens[key] !== this.state.screen)
      return { result: undefined, loading: false };
    const query = { ...params, offset, limit };
    const cacheKey = path + "?" + JSON.stringify(query);
    const entry = this._remote[key] || (this._remote[key] = {});
    const fetchPage = this.props.fetchListPage;
    if (
      fetchPage &&
      (entry.requested !== cacheKey || entry.gen !== this._dataGen)
    ) {
      const token = {};
      entry.requested = cacheKey;
      entry.gen = this._dataGen;
      entry.token = token;
      const settle = (patch) => {
        if (entry.token !== token || this._gone) return;
        Object.assign(entry, patch);
        this.setState((st) => ({ remoteV: (st.remoteV || 0) + 1 }));
      };
      fetchPage(path, query).then(
        (page) => settle({ result: { ...page, cacheKey }, error: null }),
        (error) => settle({ error }),
      );
    }
    const result = entry.result;
    return {
      result,
      loading: !result || result.cacheKey !== cacheKey,
    };
  }

  remoteResource(key, path, params = {}) {
    if (key === "dashboard" && this.state.screen !== "dash") return null;
    if (key === "report" && this.state.screen !== "reports") return null;
    const cacheKey = path + "?" + JSON.stringify(params);
    const entry = this._remote[key] || (this._remote[key] = {});
    const fetchOne = this.props.fetchResource;
    if (
      fetchOne &&
      (entry.requested !== cacheKey || entry.gen !== this._dataGen)
    ) {
      const token = {};
      entry.requested = cacheKey;
      entry.gen = this._dataGen;
      entry.token = token;
      const settle = (patch) => {
        if (entry.token !== token || this._gone) return;
        Object.assign(entry, patch);
        this.setState((st) => ({ remoteV: (st.remoteV || 0) + 1 }));
      };
      fetchOne(path, params).then(
        (body) => settle({ result: body, cacheKey, error: null }),
        (error) => settle({ error }),
      );
    }
    return entry.cacheKey === cacheKey ? entry.result : entry.result || null;
  }

  sortParam(key, keys, k0, d0?: string) {
    const s = this.srt(key, k0, d0),
      wire = keys[s.k];
    return wire ? (s.dir === "desc" ? "-" : "+") + wire : undefined;
  }

  pageNav(p, pages, go) {
    const start = Math.max(0, Math.min(p - 2, pages - 5)),
      nums = [];
    for (let i = start; i < Math.min(pages, start + 5); i++) nums.push(i);
    return {
      prev: () => go(Math.max(0, p - 1)),
      next: () => go(Math.min(pages - 1, p + 1)),
      prevOp: p === 0 ? ".35" : "1",
      nextOp: p >= pages - 1 ? ".35" : "1",
      pages: nums.map((i) => ({
        label: String(i + 1),
        onClick: () => go(i),
        bg: i === p ? "#1F1A1C" : "transparent",
        fg: i === p ? "#fff" : "#3D3538",
      })),
    };
  }

  remotePager(key, path, params, resolve, size0?: number) {
    const o = (this.state.pgs || {})[key] || {},
      size = o.size || size0 || DEFAULT_PAGE_SIZE,
      want = o.p || 0;
    const set = (patch) =>
      this.setState((st) => ({
        pgs: { ...st.pgs, [key]: { ...((st.pgs || {})[key] || {}), ...patch } },
      }));
    const { result, loading } = this.remotePage(
      key,
      path,
      params,
      want * size,
      size,
    );
    const total = result ? result.total : 0,
      pages = Math.max(1, Math.ceil(total / size)),
      p = Math.min(want, pages - 1);
    if (result && !loading && want > p) queueMicrotask(() => set({ p }));
    const rows = result
      ? result.items.map((item) => resolve(item)).filter(Boolean)
      : [];
    return {
      rows,
      total,
      loading,
      pg: {
        has: result ? total > 0 : true,
        range: total
          ? p * size +
            1 +
            "–" +
            Math.min(total, (p + 1) * size) +
            " de " +
            total
          : result
            ? "0"
            : "…",
        sizeV: String(size),
        onSize: (e) => set({ size: +e.target.value, p: 0 }),
        ...this.pageNav(p, pages, (i) => set({ p: i })),
      },
    };
  }

  componentDidMount() {
    this._gone = false;
    let session = null;
    try {
      session = JSON.parse(localStorage.getItem("omni_auth_v1") || "null");
    } catch (e) {}
    if (!this.props.authenticated || !this.props.data) {
      if (session)
        try {
          localStorage.removeItem("omni_auth_v1");
        } catch (e) {}
      this.setState({ ready: true, auth: "login" });
      const redirected = this.props.authenticated
        ? null
        : resumeGoogleRedirect();
      if (redirected) void this.finishGoogleSignIn(redirected);
    } else if (session?.pendingLogin?.user && session.pendingLogin.centre) {
      this.setState({ ready: true });
      this.enterApp(
        session.pendingLogin.user,
        session.pendingLogin.centre,
        !!session.pendingLogin.admin,
      );
    } else if (session?.in) {
      const role = session.role || "gestor";
      const requested = this.restoreNavigation(
        this.props.routePath,
        this.props.routeSearch,
      );
      const location =
        requested && canAccessScreen(requested.screen, role)
          ? requested
          : this.restoreNavigation("/dashboard", "");
      if (!new URLSearchParams(this.props.routeSearch).has("tenant"))
        location.tenant = session.tenant || 0;
      this.setState({
        ...location,
        ready: true,
        auth: null,
        role,
        meU: session.meU || null,
        platformAdmin: !!session.admin,
      });
    } else {
      this.props.onSignOut();
      this.setState({ ready: true, auth: "login" });
    }
    this._r = () => this.setState({ w: window.innerWidth });
    window.addEventListener("resize", this._r);
    this._k = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        this.setState((s) => ({ spot: !s.spot, sq: "", si: 0 }));
        return;
      }
      // Escape closes the live camera first, keeping the wizard open.
      if (e.key === "Escape" && this.state.camOpen) {
        this.setState({ camOpen: null });
        return;
      }
      if (e.key === "Escape")
        this.setState({
          act: null,
          photoOpen: false,
          editOpen: false,
          docOpen: null,
          certOpen: false,
          // Every receipt, as its close button does.
          rcpt: null,
          rcCh: null,
          profileReceipt: null,
          enrolReceipt: null,
          payMulti: null,
          spot: false,
          sheet: null,
          newOpen: false,
          expOpen: false,
          gPick: null,
          pfU: null,
          pfEd: null,
          uDet: null,
          inv: null,
          cF: null,
          tAs: null,
          auOpen: null,
          xDet: null,
          xPay: null,
          xCan: null,
          xH: null,
          turmaOpen: false,
          payModal: null,
          tenantOpen: false,
          userOpen: false,
          newMenu: false,
          attRep: null,
          rmUser: null,
          repRangeOpen: false,
          drawer: false,
        });
    };
    window.addEventListener("keydown", this._k);
  }
  /**
   * The discount being entered in a form (state key `pd` for tuition payments,
   * `ed` for enrolment), evaluated against `gross` MZN.
   */
  readDiscount(key: "pd" | "ed", gross: number) {
    const draft = this.state[key] || {};
    if (!draft.on) return { amt: 0, pct: null, reason: "", error: null };
    const result = evaluateDiscount(draft.kind || "pct", draft.val, gross);
    if ("error" in result)
      return { amt: 0, pct: null, reason: "", error: result.error };
    const reason = String(draft.reason || "").trim();
    return {
      amt: result.amt,
      pct: result.pct,
      reason,
      error: result.amt > 0 ? reasonError(reason) : null,
    };
  }

  /** Values for the shared discount editor (DiscountEditor component). */
  discountEditor(key: "pd" | "ed", gross: number) {
    const draft = this.state[key] || {};
    const kind = draft.kind || "pct";
    const set = (patch) =>
      this.setState((st) => ({ [key]: { ...(st[key] || {}), ...patch } }));
    const read = this.readDiscount(key, gross);
    const typed = String(draft.val ?? "").trim() !== "";
    return {
      on: !!draft.on,
      toggle: () => set({ on: !draft.on }),
      kind,
      kinds: [
        {
          id: "pct",
          label: "%",
          on: kind === "pct",
          pick: () => set({ kind: "pct" }),
        },
        {
          id: "amt",
          label: "MTn",
          on: kind === "amt",
          pick: () => set({ kind: "amt" }),
        },
      ],
      val: draft.val ?? "",
      onVal: (event) =>
        set({ val: event.target.value.replace(/[^0-9.,]/g, "").slice(0, 9) }),
      quick: [10, 25, 50, 100].map((pct) => ({
        label: pct + "%",
        on: kind === "pct" && Number(draft.val) === pct,
        pick: () => set({ kind: "pct", val: String(pct) }),
      })),
      reason: draft.reason ?? "",
      onReason: (event) => set({ reason: event.target.value.slice(0, 200) }),
      reasons: DISCOUNT_REASONS.map((reason) => ({
        label: reason,
        on: draft.reason === reason,
        pick: () => set({ reason }),
      })),
      grossL: this.fmt(gross),
      discL: read.amt ? "−" + this.fmt(read.amt) : this.fmt(0),
      netL: this.fmt(gross - read.amt),
      isFree: !!draft.on && !read.error && read.amt >= gross && gross > 0,
      error: draft.on && (typed || draft.reason) ? read.error || "" : "",
    };
  }

  /** Downloads a report as Excel or PDF, then confirms or reports the failure. */
  async exportDocument(format: "xlsx" | "pdf", doc: ExportDocument) {
    try {
      if (format === "pdf") await downloadPdf(doc);
      else await downloadXlsx(doc);
      this.say(
        doc.title + " exportado em " + (format === "pdf" ? "PDF" : "Excel"),
      );
    } catch (error) {
      logError("Exporting a report", error);
      this.say("Não foi possível exportar o relatório. Tente novamente.");
    }
  }
  /** A class opened from elsewhere (Novo → Turma, /courses?modal=new-class) gets its form here. */
  openPendingClassForm() {
    if (
      this.state.screen === "courses" &&
      this.state.turmaOpen &&
      !this.state.turmaForm &&
      this._openTurmaForm
    )
      this._openTurmaForm();
  }
  // The URL this component last wrote itself. When the router echoes it back
  // as new route props, the state already matches it: re-rendering and
  // re-reading the URL would only redo the whole view model for nothing.
  _ownNav: string | null = null;
  _qT: ReturnType<typeof setTimeout> | undefined;

  navigateTo(destination: string, options?: { replace?: boolean }) {
    this._ownNav = destination;
    this.props.navigate(destination, options);
  }

  shouldComponentUpdate(nextProps, nextState) {
    if (nextState !== this.state || this._ownNav === null) return true;
    const echo =
      nextProps.routePath + nextProps.routeSearch === this._ownNav &&
      Object.keys(nextProps).every(
        (key) =>
          key === "routePath" ||
          key === "routeSearch" ||
          nextProps[key] === this.props[key],
      );
    if (echo) this._ownNav = null;
    return !echo;
  }

  componentDidUpdate(previousProps, previousState) {
    this.openPendingClassForm();
    const { routePath, routeSearch } = this.props;
    const current = routePath + routeSearch;
    const routeChanged =
      routePath !== previousProps.routePath ||
      routeSearch !== previousProps.routeSearch;
    const ownRoute = routeChanged && current === this._ownNav;
    if (routeChanged) this._ownNav = null;
    if (
      !this.state.auth &&
      this.state.meU &&
      (this.state.tenant !== previousState.tenant ||
        this.state.meU !== previousState.meU)
    )
      this.rememberCentre();
    if (!previousState.ready && this.state.ready) {
      const destination = this.state.auth
        ? authPaths[this.state.auth]
        : writeNavigation(this.state);
      if (
        destination !== current &&
        !(
          this.state.auth === "login" &&
          (authFromPath(routePath) === "login" || isAdminPath(routePath))
        )
      )
        this.navigateTo(destination, { replace: true });
    } else if (routeChanged && !ownRoute) {
      if (this.state.auth) {
        const auth = authFromPath(routePath);
        if (this.state.auth === "login" && isAdminPath(routePath)) {
          // Signing in to reach the administration area.
        } else if (
          !auth ||
          (auth === "noAccess" && this.state.auth !== "noAccess")
        )
          this.navigateTo(authPaths.login, { replace: true });
        else if (auth !== this.state.auth) this.setState({ auth });
      } else {
        const location = this.restoreNavigation(routePath, routeSearch);
        if (!location || !canAccessScreen(location.screen, this.state.role)) {
          this.navigateTo(writeNavigation({ screen: "dash" }), {
            replace: true,
          });
        } else {
          clearTimeout(this._qT);
          this.setState({
            ...location,
            qLive: null,
            drawer: false,
            tenantOpen: false,
            userOpen: false,
          });
          if (routePath !== previousProps.routePath) window.scrollTo(0, 0);
        }
      }
    } else if (this.state.auth !== previousState.auth) {
      const destination = this.state.auth
        ? authPaths[this.state.auth]
        : writeNavigation(this.state);
      if (destination !== current)
        this.navigateTo(destination, { replace: true });
    } else if (!this.state.auth) {
      const destination = writeNavigation(this.state);
      if (destination !== current)
        this.navigateTo(destination, {
          replace: shouldReplaceNavigation(previousState, this.state),
        });
    }
    this.persistChanges();
    this.followCentre();
    this.loadStudentProfile();
  }

  restoreNavigation(path, search) {
    const location = readNavigation(path, search, this.D);
    if (!location) return null;
    if (location.payModalId) {
      for (const student of this.D.students) {
        const charge = this.charges(student).find(
          (item) => item.k === location.payModalId,
        );
        if (charge) {
          location.payModal = { ...charge, student: student.name };
          break;
        }
      }
      location.payModalId = null;
    }
    if (location.xPayId) {
      const expense = this.xData().L.find(
        (item) => item.id === location.xPayId,
      );
      if (expense)
        location.xPay = {
          id: expense.id,
          amt: String(expense.amt),
          date: todayIso(),
          method: expense.method || "Transferência",
          ref: "",
          docs: [],
        };
      location.xPayId = null;
    }
    return location;
  }

  componentWillUnmount() {
    this._gone = true;
    window.removeEventListener("resize", this._r);
    window.removeEventListener("keydown", this._k);
    clearInterval(this._ocr);
    clearTimeout(this._t);
    clearTimeout(this._qT);
  }

  fmt(n) {
    return formatMzn(n, i18n.language);
  }
  h(s) {
    let x = 0;
    for (const c of s) x = (x * 31 + c.charCodeAt(0)) % 9973;
    return x;
  }
  ini(n) {
    const p = String(n || "").split(" ");
    return ((p[0][0] || "") + (p[p.length - 1][0] || "")).toUpperCase();
  }
  av(n) {
    const P = [
      ["#FDECEF", "#B50F35"],
      ["#E8EFFB", "#1D4489"],
      ["#E6F4EC", "#1E6B43"],
      ["#FFF0D9", "#8A4B00"],
      ["#F1ECFA", "#5B3BA0"],
    ];
    return P[this.h(n) % P.length];
  }
  say(msg) {
    clearTimeout(this._t);
    this.setState({ toast: msg });
    this._t = setTimeout(() => this.setState({ toast: null }), 2800);
  }
  go(screen, extra?: Record<string, any>) {
    this.setState({
      screen,
      courseSel: null,
      tDetail: null,
      sheet: null,
      newOpen: false,
      drawer: false,
      tenantOpen: false,
      userOpen: false,
      modulesOpen: false,
      ...(extra || {}),
    });
    window.scrollTo(0, 0);
  }
  /** The overdue tuition of every year, whatever period was selected. */
  goLatePayments(extra?: Record<string, any>) {
    const oldest = this.D.students
      .flatMap((s) => this.charges(s))
      .filter((c) => c.st === "late" && !isEnrolmentFeeKey(c.k))
      .reduce((day, c) => (c.dueIso < day ? c.dueIso : day), todayIso());
    this.go("payments", {
      payTab: "late",
      pFrom: oldest.slice(0, 4) + "-01-01",
      pTo: defaultPayTo(),
      ...extra,
    });
  }
  turma(id) {
    return (
      this.D.turmas.find((t) => t.id === id) ||
      (this.D.pastTurmas || []).find((t) => t.id === id) || {
        ...BLANK_TURMA,
        id: id || "",
      }
    );
  }
  /**
   * Classes the enrolment wizard offers: not cancelled, open for the chosen
   * year (by their end date) and, for a renewal, not already the student's.
   */
  wizardTurmas() {
    const S = this.state;
    const year = this.enrolYear();
    const today = localTodayIso();
    const classOnly = S.wzMode === "class";
    const student =
      S.wzMode === "existing" || classOnly
        ? this.D.students.find((x) => x.id === S.renewSid)
        : null;
    // Enrolling in a class only (from the profile): any class still running
    // that the student's enrolments (matrículas) cover.
    return this.D.turmas.filter(
      (t) =>
        !S.cancelledT?.[t.id] &&
        classOpenForYear(t, classOnly ? 0 : year, today) &&
        !(student?.turmas || []).includes(t.id) &&
        !this.classEnrolmentBlock(
          student || { years: [] },
          t,
          classOnly ? [] : [year],
        ),
    );
  }

  /**
   * Why `student` cannot join `turma`: it has no enrolment (matrícula) for a
   * year in which the class still runs. `extraYears` are enrolments about to
   * be made. "" when it can.
   */
  classEnrolmentBlock(student, turma, extraYears: number[] = []) {
    const years = classRemainingYears(turma, localTodayIso());
    const enrolled = [...studentEnrolmentYears(student), ...extraYears];
    if (years.some((year) => enrolled.includes(year))) return "";
    return `Sem matrícula válida para ${years.join("/")} · matricule o estudante nesse ano antes de o inscrever em ${turma.name}`;
  }

  /** The class chosen in the wizard, while it is still one it offers. */
  wizardTurma() {
    const id = this.state.newTurma;
    return id ? this.wizardTurmas().find((t) => t.id === id) || null : null;
  }

  /** A class enrolment made today. */
  newEnrolment(turma) {
    return {
      id: turma.id,
      st: "active",
      date: "",
      reason: "",
      since: todayIso(),
    };
  }

  /**
   * The tuition charges still to pay for an enrolment of `student` in `turma`
   * made today (the tuition of every month is generated with the enrolment),
   * in due order.
   */
  enrolmentTuitions(student, turma) {
    if (!turma || !student) return [];
    const enr = [
      ...this.enrOf(student).filter((e) => e.id !== turma.id),
      this.newEnrolment(turma),
    ];
    return studentCharges(
      student,
      {
        turmas: this.D.turmas,
        pastTurmas: this.D.pastTurmas || [],
        courses: this.D.courses,
      },
      { ...this.state, enr: { [student.id]: enr } },
      0,
      todayIso(),
    ).filter(
      (c) => c.classId === turma.id && (c.st === "pending" || c.st === "late"),
    );
  }

  /**
   * The tuitions of the class chosen in the enrolment wizard (`all`) and the
   * ones paid with the enrolment (`paid`): the first months chosen on the
   * review step, the first one by default.
   */
  wizardTuitions(student, turma) {
    const all = this.enrolmentTuitions(student, turma);
    const sel = this.state.wzTui;
    const n = sel && sel.turma === turma?.id ? sel.n : 1;
    return { all, paid: all.slice(0, Math.max(0, Math.min(n, all.length))) };
  }

  /** Whether the enrolment wizard starts with the document and photo step. */
  documentCaptureEnabled(): boolean {
    return this.state.cs?.documentCapture !== false;
  }

  /** The year the enrolment wizard enrols for. */
  enrolYear(): number {
    const { years, preferred } = enrolmentYearOptions();
    const chosen = Number(this.state.enrolYear);
    return years.includes(chosen) ? chosen : preferred;
  }

  /**
   * Opens the enrolment wizard: for a new student, (with `sid`) to enrol an
   * existing student for another year, or (with `classOnly`) to enrol a
   * student in one more class (class, tuition to pay, receipt).
   */
  openEnrolment(
    opts: { sid?: string; year?: number; classOnly?: boolean } = {},
  ) {
    const existing = !!opts.sid;
    this.setState((st) => ({
      spot: false,
      newMenu: false,
      newOpen: true,
      // A class enrolment opens over the student's profile.
      sheet: existing && !opts.classOnly ? null : st.sheet,
      wzMode: existing ? (opts.classOnly ? "class" : "existing") : "new",
      renewSid: opts.sid || null,
      renewQ: "",
      enrolYear: opts.year ?? enrolmentYearOptions().preferred,
      newTurma: existing ? "" : (st.newTurma ?? ""),
      ed: null,
      wzTui: null,
      ocr: 0,
      form: {},
      docs: {},
      wz: existing && !opts.classOnly ? 1 : 0,
      wzDir: "wzNext",
      docType: "bi",
      capMode: "camera",
      side: "front",
      cap: {},
      file: null,
      photo: null,
      ocrKeys: [],
      ocrErr: "",
      camOpen: null,
    }));
  }

  /**
   * What is paid today for an enrolment: the year's enrolment fee (unless
   * `feeKey` is null, when it was already paid) and the tuition charges in
   * `tuitions`, less any discount granted on the review step. Returns the
   * state changes that record it.
   */
  enrolmentPayment(feeKey: string | null, tuitions: any[] = []) {
    const feeGross = feeKey ? this.enrolmentFee() : 0;
    const grosses = tuitions.map((c) => c.gross ?? c.amt ?? 0);
    const tuitionGross = grosses.reduce((a, b) => a + b, 0);
    const scope = !tuitions.length
      ? "fee"
      : !feeKey
        ? "tuition"
        : this.state.ed?.scope || "both";
    const scopeGross =
      (scope !== "tuition" ? feeGross : 0) +
      (scope !== "fee" ? tuitionGross : 0);
    const discount = this.readDiscount("ed", scopeGross);
    if (discount.error) return { error: discount.error as string };
    const [feeDisc, tuitionDisc] =
      scope === "fee"
        ? [discount.amt, 0]
        : scope === "tuition"
          ? [0, discount.amt]
          : discount.pct !== null
            ? [
                Math.round((feeGross * discount.pct) / 100),
                Math.round((tuitionGross * discount.pct) / 100),
              ]
            : allocateDiscount(discount.amt, [feeGross, tuitionGross]);
    const tuitionDiscs = allocateDiscount(tuitionDisc, grosses);
    const receiptNo = receiptNumber(this.state.rc);
    const me = this.aData().users.find((u) => u.id === this.state.meU);
    const granted = (amt) =>
      amt
        ? {
            pct: discount.pct !== null ? discount.pct : null,
            amt,
            reason: discount.reason,
            by: me?.name || "",
            date: todayLabel(),
          }
        : null;
    const receipt = {
      ref: "—",
      date: todayLabel(),
      no: receiptNo,
      by: me?.name || "",
    };
    const keys = [
      ...(feeKey ? [feeKey] : []),
      ...tuitions.map((c) => c.k as string),
    ];
    const grossOf = new Map(tuitions.map((c, i) => [c.k, grosses[i]]));
    const discounts = Object.fromEntries([
      ...(feeKey ? [[feeKey, granted(feeDisc)]] : []),
      ...tuitions.map((c, i) => [c.k, granted(tuitionDiscs[i])]),
    ]);
    const netTotal = feeGross - feeDisc + (tuitionGross - tuitionDisc);
    return {
      error: "",
      patch: (st) => ({
        paid: { ...st.paid, ...Object.fromEntries(keys.map((k) => [k, true])) },
        payInfo: {
          ...st.payInfo,
          ...Object.fromEntries(
            keys.map((k) => [
              k,
              grossOf.has(k) ? { ...receipt, gross: grossOf.get(k) } : receipt,
            ]),
          ),
        },
        // A payment registered again clears an earlier reversal or waiver
        // (e.g. the fee of a cancelled enrolment that is renewed).
        unpaid: Object.fromEntries(
          Object.entries(st.unpaid || {}).filter(([k]) => !keys.includes(k)),
        ),
        cancelled: Object.fromEntries(
          Object.entries(st.cancelled || {}).filter(([k]) => !keys.includes(k)),
        ),
        disc: Object.fromEntries(
          Object.entries({ ...(st.disc || {}), ...discounts }).filter(
            ([, value]) => value,
          ),
        ),
        rc: (st.rc ?? 1) + 1,
      }),
      // What the receipt shown after the enrolment lists.
      receipt: {
        keys,
        no: receiptNo,
        date: receipt.date,
        by: receipt.by,
        total: netTotal,
        lines: [
          ...(feeKey
            ? [{ label: "Taxa de matrícula", gross: feeGross, disc: feeDisc }]
            : []),
          ...tuitions.map((c, i) => ({
            label: c.item,
            gross: grosses[i],
            disc: tuitionDiscs[i],
            tuition: true,
          })),
        ],
        discount: discount.amt ? discount : null,
      },
      summary:
        (netTotal > 0
          ? this.fmt(netTotal) + " pagos · recibo Nº " + receiptNo
          : "inscrição isenta · recibo Nº " + receiptNo) +
        (feeDisc + tuitionDisc
          ? " · desconto de " + this.fmt(feeDisc + tuitionDisc)
          : ""),
    };
  }

  /** Loads which provider credentials the centre has (Gestor principal). */
  async loadMessagingCredentials() {
    const api = this.props.messagingCredentials;
    if (!api) {
      this.setState({ msgCreds: EMPTY_CREDENTIALS, msgCredsError: "" });
      return;
    }
    try {
      const creds = await api.load();
      if (!this._gone) this.setState({ msgCreds: creds, msgCredsError: "" });
    } catch (error) {
      if (!this._gone)
        this.setState({
          msgCreds: null,
          msgCredsError:
            "Não foi possível ler as credenciais" +
            (errorDetail(error) ? " · " + errorDetail(error) : ""),
        });
    }
  }

  /** The centre's receipt delivery preferences (centre settings). */
  receiptSettings() {
    const cs = this.state.cs || {};
    return {
      email: cs.receiptEmail === true,
      whatsapp: cs.receiptWhatsapp === true,
      recipient: cs.receiptRecipient || "guardian",
    };
  }

  /** What the payment dialogs say happens to the receipt. */
  receiptDeliveryNote() {
    const { email, whatsapp } = this.receiptSettings();
    const direct =
      email && whatsapp
        ? "por email e WhatsApp"
        : email
          ? "por email"
          : whatsapp
            ? "por WhatsApp"
            : "";
    return direct
      ? "O recibo é enviado automaticamente " +
          direct +
          " e fica disponível em PDF para partilhar."
      : "Após confirmar, o recibo fica disponível em PDF para descarregar ou partilhar pelo WhatsApp.";
  }

  /** Receipt of the enrolment just registered (fee and first tuition). */
  enrolmentReceiptView() {
    const r = this.state.enrolReceipt;
    if (!r) return null;
    const x = this.D.students.find((y) => y.id === r.sid);
    if (!x) return null;
    const av = this.av(x.name);
    const lines = (r.lines || []).filter((line) => line.gross > 0);
    const tuitionN = lines.filter((line) => line.tuition).length;
    const tuitionL =
      tuitionN === 1
        ? "1 mensalidade"
        : tuitionN
          ? tuitionN + " mensalidades"
          : "";
    const item = r.combined
      ? "Pagamento de " + tuitionL
      : r.classOnly
        ? "Inscrição em " + r.turma + (tuitionL ? " · " + tuitionL : "")
        : "Matrícula " +
          r.year +
          (tuitionN && lines.length > tuitionN
            ? " · taxa e " + tuitionL
            : tuitionN
              ? " · " + tuitionL
              : " · taxa de matrícula");
    const discL = r.discount
      ? r.discount.pct !== null && r.discount.pct !== undefined
        ? r.discount.pct + "% · " + (r.discount.reason || "")
        : r.discount.reason || ""
      : "";
    return {
      keys: r.keys,
      sid: x.id,
      info: { ref: "—", date: r.date, no: r.no, by: r.by },
      no: r.no,
      amt: this.fmt(r.total),
      item,
      name: x.name,
      code: x.code,
      phone: x.phone,
      ini: this.ini(x.name),
      avBg: av[0],
      avFg: av[1],
      turma: r.turma || "—",
      rows: [
        ["Data do pagamento", r.date],
        ...lines.map((line) => [line.label, this.fmt(line.gross)]),
        ...(!r.discount && lines.some((line) => line.disc)
          ? [
              [
                "Desconto",
                "−" + this.fmt(lines.reduce((n, line) => n + line.disc, 0)),
              ],
            ]
          : []),
        ...(r.discount
          ? [
              [
                "Desconto",
                "−" +
                  this.fmt(lines.reduce((n, line) => n + line.disc, 0)) +
                  (discL ? " · " + discL : ""),
              ],
            ]
          : []),
        ["Total pago", this.fmt(r.total)],
        ["Turma", r.turma || "—"],
        ["Registado por", r.by || "—"],
      ].map(([k, v]) => ({ k, v })),
      onStudent: () =>
        this.setState({
          enrolReceipt: null,
          sel: x.id,
          sheet: "student",
          tab: "pagamentos",
        }),
    };
  }

  /** The stored receipt (charge-receipts) behind a receipt view. */
  receiptInfo(rc) {
    const payInfo = this.state.payInfo || {};
    for (const k of rc.keys || []) if (payInfo[k]) return payInfo[k];
    return rc.info || {};
  }

  /** The PDF of a receipt view. */
  /**
   * Who issues the receipts: what the centre configured in Definições →
   * Matrícula → Dados do recibo, or else the centre's own data.
   */
  receiptIssuer(): ReceiptDocument["centre"] {
    const tn = this.D?.tenants[this.state.tenant] || {};
    const cs = this.state.cs || {};
    const pick = (own: unknown, fallback: unknown) =>
      String(own ?? "").trim() || String(fallback ?? "").trim() || undefined;
    return {
      name: pick(cs.issuerName, tn.name) || "",
      city: pick(cs.issuerCity, tn.city),
      address: pick(cs.issuerAddress, tn.addr),
      phone: pick(cs.issuerPhone, tn.phone),
      email: pick(cs.issuerEmail, tn.email),
      taxId: pick(cs.issuerTaxId, tn.nuit),
      footer: pick(cs.issuerFooter, ""),
      logo: pick(cs.issuerLogo, ""),
    };
  }

  receiptDocument(rc): ReceiptDocument {
    const x = this.D.students.find((y) => y.id === rc.sid) || {};
    const info = this.receiptInfo(rc);
    const deliveries: string[] = [];
    if (info.emailTo)
      deliveries.push(
        "Enviado por email para " +
          info.emailTo +
          " · " +
          sentLabel(info.emailAt),
      );
    if (info.waTo)
      deliveries.push(
        "Enviado por WhatsApp para " + info.waTo + " · " + sentLabel(info.waAt),
      );
    return {
      number: rc.no,
      amount: rc.amt,
      item: rc.item,
      centre: this.receiptIssuer(),
      student: {
        name: rc.name,
        code: rc.code,
        phone: rc.phone,
        turma: rc.turma,
      },
      guardian: x.gName ? { name: x.gName, phone: x.gPhone } : undefined,
      rows: (rc.rows || []).filter((r) => r.k && r.v),
      deliveries,
    };
  }

  async receiptFile(rc) {
    const doc = this.receiptDocument(rc);
    return { doc, blob: await receiptPdf(doc), name: receiptFileName(doc) };
  }

  receiptText(rc) {
    return receiptMessage({
      centreName: this.receiptIssuer().name,
      studentName: rc.name,
      receiptNumber: rc.no,
      amount: rc.amt,
    });
  }

  async downloadReceipt(rc) {
    try {
      const { blob, name } = await this.receiptFile(rc);
      saveBlob(blob, name);
      this.say("Recibo Nº " + rc.no + " descarregado em PDF");
    } catch (error) {
      logError("Creating a receipt", error);
      this.say("Não foi possível gerar o recibo. Tente novamente.");
    }
  }

  /**
   * Shares the receipt PDF as an attachment: the share sheet on phones
   * (WhatsApp receives the file), otherwise download + WhatsApp chat.
   */
  async shareReceiptWhatsapp(rc) {
    const x = this.D.students.find((y) => y.id === rc.sid) || {};
    const phone =
      whatsappRecipients(this.receiptSettings().recipient, x)[0] ||
      rc.phone ||
      "";
    try {
      const { blob, name } = await this.receiptFile(rc);
      const outcome = await shareReceiptFile(
        blob,
        name,
        phone,
        this.receiptText(rc),
      );
      if (outcome === "downloaded")
        this.say(
          "PDF descarregado · anexe-o na conversa do WhatsApp que foi aberta",
        );
    } catch (error) {
      logError("Sharing a receipt", error);
      this.say("Não foi possível partilhar o recibo. Tente novamente.");
    }
  }

  /** Where a receipt goes by `channel`, given the centre preference. */
  receiptTargets(rc, channel: ReceiptChannel): string[] {
    const x = this.D.students.find((y) => y.id === rc.sid) || {};
    if (channel === "email") return isEmail(x.email) ? [x.email.trim()] : [];
    return whatsappRecipients(this.receiptSettings().recipient, x);
  }

  /**
   * Sends the receipt PDF directly (Resend / Twilio, through the API) and
   * records on the receipt to whom and when it was sent.
   */
  async deliverReceipt(rc, channel: ReceiptChannel, auto = false) {
    const label = channel === "email" ? "email" : "WhatsApp";
    const send = this.props.sendReceipt;
    const targets = this.receiptTargets(rc, channel);
    if (!send) {
      if (!auto) this.say("Envio directo indisponível");
      return;
    }
    if (!targets.length) {
      this.say(
        channel === "email"
          ? "Recibo não enviado por email: o estudante não tem email registado"
          : "Recibo não enviado por WhatsApp: sem número válido do estudante ou encarregado",
      );
      return;
    }
    const busyKey = rc.no + ":" + channel;
    if (this.state.rcBusy?.[busyKey]) return;
    this.setState((st) => ({ rcBusy: { ...st.rcBusy, [busyKey]: true } }));
    const sent: ReceiptDeliveryResult[] = [];
    let failure = "";
    try {
      const { blob, name } = await this.receiptFile(rc);
      const pdf = await blobBase64(blob);
      const tn = this.D.tenants[this.state.tenant] || {};
      for (const to of targets) {
        try {
          sent.push(
            await send({
              channel,
              to,
              receipt_number: rc.no,
              student_name: rc.name,
              centre_name: tn.name || "",
              file_name: name,
              pdf_base64: pdf,
              message: this.receiptText(rc),
            }),
          );
        } catch (error) {
          logError("Sending a receipt", error);
          failure = errorDetail(error);
        }
      }
    } catch (error) {
      logError("Sending a receipt", error);
      failure = errorDetail(error);
    }
    this.setState(
      (st) => {
        const rcBusy = { ...st.rcBusy };
        delete rcBusy[busyKey];
        if (!sent.length) return { rcBusy };
        const to = sent.map((r) => r.to).join(", ");
        const at = sent[sent.length - 1].sent_at;
        const patch =
          channel === "email"
            ? { emailTo: to, emailAt: at }
            : { waTo: to, waAt: at };
        const base = this.receiptInfo(rc);
        const keys = new Set<string>(rc.keys || []);
        for (const [k, v] of Object.entries(st.payInfo || {}))
          if ((v as any)?.no === rc.no) keys.add(k);
        const payInfo = { ...st.payInfo };
        for (const k of keys)
          payInfo[k] = { ...(payInfo[k] || base), ...patch };
        return { rcBusy, payInfo };
      },
      sent.length ? () => this.persistChanges() : undefined,
    );
    if (sent.length)
      this.say(
        "Recibo Nº " +
          rc.no +
          " enviado por " +
          label +
          " para " +
          sent.map((r) => r.to).join(", ") +
          (failure ? " · falhou para os restantes" : ""),
      );
    else
      this.say(
        "Não foi possível enviar o recibo por " +
          label +
          (failure ? " · " + failure : ""),
      );
  }

  /** Sends the receipt now open by every channel the centre enabled. */
  autoDeliverReceipt() {
    const rc = this._rc;
    if (!rc) return;
    const { email, whatsapp } = this.receiptSettings();
    if (email) void this.deliverReceipt(rc, "email", true);
    if (whatsapp) void this.deliverReceipt(rc, "whatsapp", true);
  }

  /**
   * Emails invitations and says how it went. `made` are the ones just created
   * (`extra` is what else to say about them); otherwise they are sent again,
   * or for the first time when no email had gone out.
   */
  async emailInvitations(invitations, made = true, extra = "") {
    const send = this.props.emailInvitation;
    if (!send) return;
    const again = !made && invitations.every((v) => this.emailedAt(v));
    const busy = (on) =>
      this.setState((st) => {
        const invBusy = { ...st.invBusy };
        for (const v of invitations)
          if (on) invBusy[v.id] = true;
          else delete invBusy[v.id];
        return { invBusy };
      });
    busy(true);
    this.persistChanges();
    let sent = 0,
      failure = "";
    for (const v of invitations) {
      try {
        const delivery = await send({ id: v.id, centre: v.centre });
        sent++;
        this.setState((st) => ({
          invSent: { ...st.invSent, [v.id]: delivery.sent_at },
        }));
      } catch (error) {
        logError("Sending an invitation", error);
        failure =
          toApiError(error).status === 409
            ? "este centro ainda não tem o envio de emails configurado"
            : errorDetail(error);
      }
    }
    busy(false);
    const n = invitations.length,
      who = " para " + invitations[0].email;
    if (n > 1)
      this.say(
        failure
          ? sent + " de " + n + " convites enviados por email · " + failure
          : n + " convites enviados",
      );
    else if (!failure)
      this.say("Convite " + (again ? "reenviado" : "enviado") + who + extra);
    else
      this.say(
        made
          ? "Convite criado" + who + extra + " · email não enviado: " + failure
          : "Email não enviado" + who + ": " + failure,
      );
  }

  /** When an invitation was last emailed, if ever. */
  emailedAt(invitation): string {
    return this.state.invSent?.[invitation.id] || invitation.emailed || "";
  }

  /** Receipt dialog: actions and delivery status of a receipt view. */
  receiptView(rc) {
    const settings = this.receiptSettings();
    const info = this.receiptInfo(rc);
    const busy = this.state.rcBusy || {};
    const emailTargets = this.receiptTargets(rc, "email");
    const waTargets = this.receiptTargets(rc, "whatsapp");
    const delivery = (
      channel: ReceiptChannel,
      enabled: boolean,
      to: string,
      at: string,
      targets: string[],
    ) => ({
      channel,
      icon: channel === "email" ? "mail" : "chat",
      label: channel === "email" ? "Email" : "WhatsApp",
      sent: !!to,
      detail: to
        ? "Enviado para " + to + " · " + sentLabel(at)
        : !enabled
          ? "Envio directo desactivado nas definições"
          : targets.length
            ? "Ainda não enviado"
            : channel === "email"
              ? "Sem email do estudante"
              : "Sem número de WhatsApp válido",
      canSend: enabled && targets.length > 0,
      busy: !!busy[rc.no + ":" + channel],
      actionLabel: to ? "Reenviar" : "Enviar",
      onSend: () => this.deliverReceipt(rc, channel),
    });
    return {
      ...rc,
      deliveries: [
        delivery(
          "email",
          settings.email,
          info.emailTo,
          info.emailAt,
          emailTargets,
        ),
        delivery(
          "whatsapp",
          settings.whatsapp,
          info.waTo,
          info.waAt,
          waTargets,
        ),
      ],
      onPdf: () => this.downloadReceipt(rc),
      onShareWhatsapp: () => this.shareReceiptWhatsapp(rc),
    };
  }

  /** State reset when the enrolment wizard closes after saving. */
  closedWizardState() {
    return {
      ed: null,
      wzTui: null,
      newOpen: false,
      ocr: 0,
      form: {},
      docs: {},
      cap: {},
      photo: null,
      ocrKeys: [],
      wz: 0,
      renewSid: null,
      camOpen: null,
    };
  }

  /**
   * An existing student the new-student form describes: same identity
   * document number, or same full name and date of birth.
   */
  duplicateStudent(form) {
    const norm = (v) =>
      String(v || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
    const bi = norm(form.bi).replace(/\s/g, "");
    const name = norm(`${form.first || ""} ${form.last || ""}`);
    const birth = String(form.birth || "");
    // The form keeps the birth date as yyyy-mm-dd, students as dd/mm/yyyy.
    const birthDmy = /^\d{4}-\d{2}-\d{2}$/.test(birth)
      ? birth.split("-").reverse().join("/")
      : birth;
    return (
      this.D.students.find(
        (x) =>
          (bi && norm(x.bi).replace(/\s/g, "") === bi) ||
          (name && birthDmy && norm(x.name) === name && x.birth === birthDmy),
      ) || null
    );
  }

  duplicateMessage(student, year: number) {
    return isEnrolledFor(student, year)
      ? `${student.name} (${student.code}) já está matriculado em ${year}`
      : `${student.name} (${student.code}) já está registado · matricule-o como estudante existente`;
  }

  /** Whether the fee of `year` was paid and kept after a cancellation. */
  enrolmentFeeKept(student, year: number): boolean {
    const record = cancelledEnrolments(student)[year];
    if (!record || record.refunded) return false;
    const k = enrolmentFeeKey(student.id, year);
    return this.charges(student).some((c) => c.k === k && c.st === "paid");
  }

  /**
   * Whether the enrolment of `student` for `year` may be cancelled: only when
   * the student is in no class of that year or has paid no tuition for it.
   */
  enrolmentCancellation(student, year: number) {
    const classes = this.enrOf(student).filter((e) => {
      const t = this.D.turmas.find((x) => x.id === e.id);
      return e.st === "active" && !!t && classInYear(t, year);
    });
    const charges = this.charges(student);
    const tuitionPaid = charges.filter(
      (c) =>
        !isEnrolmentFeeKey(c.k) &&
        c.st === "paid" &&
        year === BASE_ENROLMENT_YEAR,
    );
    const fee = charges.find((c) => c.k === enrolmentFeeKey(student.id, year));
    const allowed = classes.length === 0 || tuitionPaid.length === 0;
    return {
      allowed,
      reason: allowed
        ? ""
        : `Não pode anular: inscrito em ${classes.length === 1 ? "1 turma" : classes.length + " turmas"} de ${year} e com ${tuitionPaid.length === 1 ? "1 mensalidade paga" : tuitionPaid.length + " mensalidades pagas"}`,
      classes,
      feeKey: enrolmentFeeKey(student.id, year),
      feePaid: !!fee && fee.st === "paid",
      feeAmount: fee && fee.st === "paid" ? fee.amt : 0,
    };
  }

  /**
   * Cancels the enrolment of `student` for `year`: the year leaves the
   * student's enrolments, the classes of that year are annulled and the fee
   * is returned (`refund`) or kept.
   */
  cancelEnrolmentYear(
    sid: string,
    year: number,
    reason: string,
    note: string,
    refund: boolean,
  ) {
    const student = this.D.students.find((x) => x.id === sid);
    if (!student || !isEnrolledFor(student, year)) {
      this.say("Esta matrícula já não está activa");
      return false;
    }
    const check = this.enrolmentCancellation(student, year);
    if (!check.allowed) {
      this.say(check.reason);
      return false;
    }
    const today = dayLabel();
    const me = this.aData().users.find((u) => u.id === this.state.meU);
    const refunded = check.feePaid && refund;
    const detail = reason + (note ? " · " + note : "");
    // Enrolments in the classes of that year, written out before the year
    // leaves the student so they keep their status.
    const enr = this.enrOf(student).map((e) =>
      check.classes.some((c) => c.id === e.id)
        ? {
            ...e,
            st: "cancelled",
            date: today,
            reason: "Matrícula " + year + " anulada · " + reason,
          }
        : e,
    );
    student.years = studentEnrolmentYears(student).filter((y) => y !== year);
    student.yearsCancelled = {
      ...cancelledEnrolments(student),
      [year]: {
        date: today,
        reason: detail,
        refunded,
        amount: refunded ? check.feeAmount : 0,
        by: me?.name || "",
      },
    };
    const k = check.feeKey;
    this.setState(
      (st) => {
        const paid = { ...st.paid };
        if (refunded) delete paid[k];
        const annulled = refunded || !check.feePaid;
        return {
          act: null,
          paid,
          enr: { ...(st.enr || {}), [sid]: enr },
          // A fee returned or never paid is annulled; one kept stays paid.
          cancelled: annulled
            ? {
                ...st.cancelled,
                [k]:
                  "Matrícula anulada" +
                  (refunded ? " · valor devolvido" : "") +
                  " · " +
                  reason,
              }
            : st.cancelled,
          cancelMeta: annulled
            ? {
                ...st.cancelMeta,
                [k]: { at: nowInstant(), by: me?.name || "", note },
              }
            : st.cancelMeta,
        };
      },
      () => this.persistChanges(),
    );
    this.say(
      `Matrícula ${year} de ${student.name} anulada` +
        (check.feePaid
          ? refunded
            ? " · " + this.fmt(check.feeAmount) + " devolvidos"
            : " · taxa retida pelo centro"
          : ""),
    );
    return true;
  }

  registerStudent() {
    const { form } = this.state;
    const year = this.enrolYear();
    // The class is optional; when chosen it must run in that year and have a
    // free place.
    const turma = this.wizardTurma();
    if (!form.first?.trim() || !form.last?.trim()) {
      this.say("Preencha pelo menos o nome e o apelido");
      return false;
    }
    if (turma && turma.n >= turma.cap) {
      this.say("Seleccione uma turma com vagas ou salte a inscrição");
      return false;
    }
    const formError = studentFormError(form, todayIso());
    if (formError) {
      this.say(formError);
      return false;
    }
    const duplicate = this.duplicateStudent(form);
    if (duplicate) {
      this.say(this.duplicateMessage(duplicate, year));
      return false;
    }
    const age = ageOn(form.birth, localTodayIso());
    const minor = age !== null && age < ADULT_AGE;
    const id = `s${Date.now()}`;
    // Every month of the class is charged from the enrolment on; the months
    // chosen on the review step are paid with the enrolment.
    const tuitions = turma
      ? this.wizardTuitions({ id, turmas: [], years: [year] }, turma).paid
      : [];
    const payment = this.enrolmentPayment(enrolmentFeeKey(id, year), tuitions);
    if (payment.error) {
      this.say(payment.error);
      return false;
    }
    const student = {
      id,
      name: `${form.first.trim()} ${form.last.trim()}`,
      code: `STU${String(Math.max(0, ...this.D.students.map((s) => Number(s.code.slice(3)) || 0)) + 1).padStart(5, "0")}`,
      g: form.gender?.toLowerCase().startsWith("f") ? "F" : "M",
      birth: form.birth || "",
      phone: form.phone || "",
      email: form.email || "",
      addr: form.address || "",
      bi: form.bi || "",
      // Only minors have a guardian; fields typed before the date of birth
      // showed an adult are not kept.
      birthplace: form.birthplace || "",
      gName: minor ? (form.gName || "").trim() : "",
      gRel: minor ? (form.gRel || "").trim() : "",
      gPhone: minor ? (form.gPhone || "").trim() : "",
      turmas: turma ? [turma.id] : [],
      years: [year],
      status: "ok",
    };
    this.D.students.push(student);
    if (turma) turma.n += 1;
    // The centre's student_count is maintained by the server: front-desk
    // roles may not write centres.
    const captured = capturedStudentImages(student.id, this.state);
    this.setState(
      (st) => ({
        ...payment.patch!(st),
        ...this.closedWizardState(),
        screen: "students",
        sel: student.id,
        sheet: "student",
        tab: "resumo",
        ...(turma
          ? { enr: { ...(st.enr || {}), [id]: [this.newEnrolment(turma)] } }
          : {}),
        docsL: { ...(st.docsL || {}), [student.id]: captured.documents },
        enrolReceipt: {
          ...payment.receipt,
          sid: student.id,
          year,
          turma: turma ? turma.name : "",
        },
      }),
      () => {
        this.persistChanges();
        this.autoDeliverReceipt();
        this.props.onStudentImagesChange?.(captured.images);
        this.loadStudentProfile(true);
      },
    );
    window.scrollTo(0, 0);
    this.say(`Estudante matriculado em ${year} · ` + payment.summary);
    return true;
  }

  /** Adds `turma` to the classes of `student` as an active enrolment. */
  addClassEnrolment(student, turma) {
    if (student.turmas.includes(turma.id)) return null;
    // Enrolments derived from the class list are written out before the new
    // class is added, so they keep their status.
    const before = this.enrOf(student);
    student.turmas = [...student.turmas, turma.id];
    turma.n += 1;
    return {
      [student.id]: [...before, this.newEnrolment(turma)],
    };
  }

  /** Enrols an existing student (wizard, "Estudante existente") for a year. */
  /**
   * Enrols the wizard's student in the chosen class (no enrolment fee: the
   * student already has a matrícula for it) and records the tuition picked on
   * the review step as paid, with one receipt.
   */
  enrolInClass() {
    const S = this.state;
    const student = this.D.students.find((x) => x.id === S.renewSid);
    const turma = this.wizardTurma();
    if (!student || !turma) {
      this.say("Seleccione a turma em que o estudante vai ser inscrito");
      return false;
    }
    if (turma.n >= turma.cap) {
      this.say(turma.name + " está cheia");
      return false;
    }
    const block = this.classEnrolmentBlock(student, turma);
    if (block) {
      this.say(block);
      return false;
    }
    const tuitions = this.wizardTuitions(student, turma).paid;
    const payment = tuitions.length
      ? this.enrolmentPayment(null, tuitions)
      : null;
    if (payment?.error) {
      this.say(payment.error);
      return false;
    }
    const enr = this.addClassEnrolment(student, turma);
    this.setState(
      (st) => ({
        ...(payment ? payment.patch!(st) : {}),
        ...this.closedWizardState(),
        ...(enr ? { enr: { ...(st.enr || {}), ...enr } } : {}),
        newTurma: "",
        sel: student.id,
        sheet: "student",
        tab: "resumo",
        enrolReceipt: payment
          ? {
              ...payment.receipt,
              classOnly: true,
              sid: student.id,
              turma: turma.name,
            }
          : null,
      }),
      () => {
        this.persistChanges();
        if (payment) this.autoDeliverReceipt();
        this.loadStudentProfile(true);
      },
    );
    this.say(
      "Inscrito em " +
        turma.name +
        (payment
          ? " · " + payment.summary
          : " · nenhuma mensalidade paga hoje"),
    );
    return true;
  }

  renewEnrolment() {
    const S = this.state;
    const student = this.D.students.find((s) => s.id === S.renewSid);
    const year = this.enrolYear();
    if (!student) {
      this.say("Seleccione o estudante a matricular");
      return false;
    }
    if (isEnrolledFor(student, year)) {
      this.say(`${student.name} já está matriculado em ${year}`);
      return false;
    }
    const later = studentEnrolmentYears(student).find((y) => y > year);
    if (later !== undefined) {
      this.say(
        `${student.name} já está matriculado em ${later} · não pode ser matriculado num ano anterior`,
      );
      return false;
    }
    const turma = this.wizardTurma();
    if (turma && turma.n >= turma.cap) {
      this.say("Seleccione uma turma com vagas ou mantenha as turmas actuais");
      return false;
    }
    // The fee kept when an earlier enrolment for this year was cancelled
    // without refund counts for the new one.
    const feeKept = this.enrolmentFeeKept(student, year);
    const tuitions = turma ? this.wizardTuitions(student, turma).paid : [];
    const payment =
      feeKept && !tuitions.length
        ? { error: "", patch: () => ({}), summary: "taxa já paga" }
        : this.enrolmentPayment(
            feeKept ? null : enrolmentFeeKey(student.id, year),
            tuitions,
          );
    if (payment.error) {
      this.say(payment.error);
      return false;
    }
    student.years = [...studentEnrolmentYears(student), year].sort(
      (a, b) => a - b,
    );
    if (cancelledEnrolments(student)[year]) {
      const rest = { ...cancelledEnrolments(student) };
      delete rest[year];
      student.yearsCancelled = rest;
    }
    const enr = turma ? this.addClassEnrolment(student, turma) : null;
    this.setState(
      (st) => ({
        ...payment.patch!(st),
        ...this.closedWizardState(),
        ...(enr ? { enr: { ...(st.enr || {}), ...enr } } : {}),
        sel: student.id,
        sheet: "student",
        tab: "resumo",
        enrolReceipt:
          "receipt" in payment
            ? {
                ...payment.receipt,
                sid: student.id,
                year,
                turma: turma ? turma.name : "",
              }
            : null,
      }),
      () => {
        this.persistChanges();
        this.autoDeliverReceipt();
        this.loadStudentProfile(true);
      },
    );
    this.say(
      `Matrícula ${year} de ${student.name} registada` +
        (turma ? ` · inscrito em ${turma.name}` : "") +
        " · " +
        payment.summary,
    );
    return true;
  }
  async startGoogleSignIn() {
    if (this.state.gBusy) return;
    this.setState({ gErr: "" });
    if (googleConfig.mode === "mock") this.setState({ gPick: "login" });
    if (googleConfig.mode !== "supabase") return;
    this.setState({ gBusy: true });
    try {
      await startGoogleRedirect();
      this.setState({ gBusy: false });
    } catch (error) {
      logError("Leaving for the Google sign-in", error);
      this.setState({
        gBusy: false,
        gErr: "Não foi possível contactar a Google. Tente novamente.",
        gErrCause: errorCause(error),
      });
    }
  }
  completeGoogleSignIn(credential: string) {
    return this.finishGoogleSignIn(signInWithGoogle(credential));
  }
  async finishGoogleSignIn(signIn: Promise<GoogleSignInResult>) {
    this.setState({ gPick: null, gBusy: true, gErr: "" });
    let result: GoogleSignInResult;
    try {
      result = await signIn;
    } catch (error) {
      logError("Signing in", error);
      this.setState({
        gBusy: false,
        gErr: "Não foi possível validar a sua conta. Tente novamente.",
        gErrCause: errorCause(error),
      });
      return;
    }
    if (result.status === "not_associated") {
      this.setState({ gBusy: false, auth: "noAccess", noAccess: result.email });
      return;
    }
    const toAdmin = isAdminPath(this.props.routePath);
    const centre = pickCentre(
      result.centres,
      result.lastCentre,
      readLastCentre(result.user.email),
    );
    if (result.admin && (!centre || toAdmin)) {
      // Platform administrators land in /administrator, signed in.
      try {
        localStorage.setItem(
          "omni_auth_v1",
          JSON.stringify(
            centre
              ? { pendingLogin: { user: result.user, centre, admin: true } }
              : { admin: true },
          ),
        );
      } catch (e) {}
      this.setState({ gBusy: false });
      if (!toAdmin) this.navigateTo(ADMIN_PATH, { replace: true });
      this.props.onAuthenticated();
      return;
    }
    if (toAdmin) this.navigateTo("/dashboard", { replace: true });
    if (!centre) {
      this.setState({
        gBusy: false,
        auth: "noAccess",
        noAccess: result.user.email,
      });
      return;
    }
    writeLastCentre(result.user.email, centre.slug);
    try {
      localStorage.setItem(
        "omni_auth_v1",
        JSON.stringify({
          pendingLogin: { user: result.user, centre, admin: !!result.admin },
        }),
      );
    } catch (e) {}
    this.setState({ gBusy: false });
    this.props.onAuthenticated();
  }
  enterApp(u: AuthUser, centre: AuthCentre, admin = false) {
    const ti = Math.max(
        0,
        this.D.tenants.findIndex((t) => t.slug === centre.slug),
      ),
      role = appRoleFor(centre.role);
    // "Last seen" is recorded by the server on sign-in (users/self): only
    // managers may write user records. A centre accessed from the platform
    // administration is not remembered as the administrator's own.
    if (!isAccessingCentre(centre.slug)) writeLastCentre(u.email, centre.slug);
    try {
      localStorage.setItem(
        "omni_auth_v1",
        JSON.stringify({
          in: true,
          role,
          meU: u.id,
          tenant: ti,
          centre: centre.slug,
          admin,
        }),
      );
    } catch (e) {}
    this.setState({
      auth: null,
      role,
      platformAdmin: admin,
      meU: u.id,
      tenant: ti,
      screen: "dash",
      noAccess: null,
      gPick: null,
      gErr: "",
      userOpen: false,
    });
    this.say("Bem-vindo, " + u.name.split(" ")[0]);
  }
  rememberCentre() {
    const user = this.aData().users.find((u) => u.id === this.state.meU),
      slug = this.D.tenants[this.state.tenant]?.slug;
    if (!user || !slug) return;
    if (!isAccessingCentre(slug)) {
      writeLastCentre(user.email, slug);
      void saveLastCentre(slug);
    }
    try {
      const session = JSON.parse(
        localStorage.getItem("omni_auth_v1") || "null",
      );
      if (session?.in)
        localStorage.setItem(
          "omni_auth_v1",
          JSON.stringify({
            ...session,
            tenant: this.state.tenant,
            centre: slug,
          }),
        );
    } catch (e) {}
  }
  logout() {
    try {
      localStorage.removeItem("omni_auth_v1");
    } catch (e) {}
    this.setState({
      auth: "login",
      userOpen: false,
      pfU: null,
      uDet: null,
      drawer: false,
      noAccess: null,
      gErr: "",
    });
    this.props.onSignOut();
    this.say("Sessão terminada com segurança");
  }
  aData() {
    return this._A;
  }
  xData() {
    return this._X;
  }
  srt(key, k0, d0) {
    return (this.state.sorts || {})[key] || { k: k0, dir: d0 || "asc" };
  }
  hd(key, k, label, k0, d0?: string) {
    const s = this.srt(key, k0, d0),
      on = s.k === k;
    return {
      label,
      icon: on
        ? s.dir === "asc"
          ? "arrow_upward"
          : "arrow_downward"
        : "unfold_more",
      fg: on ? "#1F1A1C" : "#6E6668",
      onClick: () =>
        this.setState((st) => {
          const cur = (st.sorts || {})[key] || { k: k0, dir: d0 || "asc" };
          return {
            sorts: {
              ...st.sorts,
              [key]: {
                k,
                dir: cur.k === k && cur.dir === "asc" ? "desc" : "asc",
              },
            },
            pgs: { ...st.pgs, [key]: { ...((st.pgs || {})[key] || {}), p: 0 } },
          };
        }),
    };
  }
  sortBy(key, list, fns, k0, d0?: string) {
    const s = this.srt(key, k0, d0),
      f = fns[s.k];
    if (!f) return list;
    const d = s.dir === "desc" ? -1 : 1;
    return [...list].sort((a, b) => {
      const x = f(a),
        y = f(b);
      return d * (typeof x === "string" ? comparePt(x, y) : x - y);
    });
  }
  pager(key, list, size0?: number) {
    const o = (this.state.pgs || {})[key] || {},
      size = o.size || size0 || DEFAULT_PAGE_SIZE,
      pages = Math.max(1, Math.ceil(list.length / size)),
      p = Math.min(o.p || 0, pages - 1);
    const set = (patch) =>
      this.setState((st) => ({
        pgs: { ...st.pgs, [key]: { ...((st.pgs || {})[key] || {}), ...patch } },
      }));
    const start = Math.max(0, Math.min(p - 2, pages - 5)),
      nums = [];
    for (let i = start; i < Math.min(pages, start + 5); i++) nums.push(i);
    return {
      rows: list.slice(p * size, p * size + size),
      pg: {
        has: list.length > 0,
        range: list.length
          ? p * size +
            1 +
            "–" +
            Math.min(list.length, (p + 1) * size) +
            " de " +
            list.length
          : "0",
        sizeV: String(size),
        onSize: (e) => set({ size: +e.target.value, p: 0 }),
        prev: () => set({ p: Math.max(0, p - 1) }),
        next: () => set({ p: Math.min(pages - 1, p + 1) }),
        prevOp: p === 0 ? ".35" : "1",
        nextOp: p >= pages - 1 ? ".35" : "1",
        pages: nums.map((i) => ({
          label: String(i + 1),
          onClick: () => set({ p: i }),
          bg: i === p ? "#1F1A1C" : "transparent",
          fg: i === p ? "#fff" : "#3D3538",
        })),
      },
    };
  }
  course(id) {
    return (
      this.D.courses.find((c) => c.id === id) || {
        ...BLANK_COURSE,
        id: id || "",
      }
    );
  }
  /** The signed-in user's role in the current centre. */
  centreRole(): "gestor" | "secretaria" | "professor" {
    if (this.state.role === "prof") return "professor";
    const slug = (this.D.tenants[this.state.tenant] || {}).slug;
    const me =
      this.state.meU && this.aData().users.find((u) => u.id === this.state.meU);
    // A platform administrator accessing the centre acts as its manager; the
    // demo (no signed-in user) is the manager too.
    if (!me || isAccessingCentre(slug)) return "gestor";
    const role = me.cen?.[slug];
    return role === "secretaria" || role === "professor" ? role : "gestor";
  }
  /**
   * Whether a Gestor principal of `slug` also teaches there: a manager is a
   * teacher as well while they have classes. Only the current centre's classes
   * are loaded, so it is false for the others.
   */
  managerTeaches(user, slug) {
    return (
      user?.cen?.[slug] === "gestor" &&
      slug === (this.D.tenants[this.state.tenant] || {}).slug &&
      this.D.turmas.some(
        (t) => t.profId === user.id && !(this.state.cancelledT || {})[t.id],
      )
    );
  }
  /** What the user may do in a class page (see screens/classWorkspace.ts). */
  classPermissions() {
    const role = this.centreRole();
    return {
      teach: role === "gestor" || role === "professor",
      manage: role === "gestor",
      send: role === "gestor" || role === "secretaria",
    };
  }
  /** Opens a class page (Turmas → turma) on one of its separators. */
  openClass(id: string, tab = "alunos", extra: Record<string, any> = {}) {
    this.go("courses", {
      tDetail: id,
      cwTab: tab,
      cwComp: "",
      cwStu: null,
      certFor: null,
      attDate: null,
      attRep: null,
      spot: false,
      ...extra,
    });
  }
  myTurmas() {
    const ok = this.D.turmas.filter(
      (t) => !(this.state.cancelledT || {})[t.id],
    );
    return this.state.role === "prof"
      ? ok.filter((t) => t.profId === this.state.meU)
      : ok;
  }
  chip(st) {
    return {
      paid: ["Pago", "#E6F4EC", "#1E6B43"],
      late: ["Em atraso", "#FFF0D9", "#8A4B00"],
      pending: ["Pendente", "#EEF0F4", "#4A5160"],
      cancel: ["Anulado", "#F3EEEF", "#7A6F72"],
      ok: ["Em dia", "#E6F4EC", "#1E6B43"],
      drop: ["Desistente", "#FDECEF", "#B50F35"],
      done: ["Concluído", "#EAF0FB", "#2B4C8C"],
      none: ["Não matriculado", "#F4F2F2", "#6E6668"],
    }[st];
  }
  sel(on) {
    return on
      ? { bg: "#FDECEF", fg: "#B50F35", bd: "#F4A3B5" }
      : { bg: "#fff", fg: "#3D3638", bd: "#E3DCDE" };
  }

  enrOf(s) {
    const o = (this.state.enr || {})[s.id];
    if (o) return o;
    return s.turmas.map((id, i) => ({
      id,
      st: s.status === "drop" && i === 0 ? "dropped" : "active",
      date: "",
      reason: "",
    }));
  }

  enrolmentFee(): number {
    const fee =
      this.state.cs?.enrolmentFee ?? this.D?.tenants[this.state.tenant]?.fee;
    return typeof fee === "number" ? fee : 0;
  }

  charges(s) {
    // The fee of each enrolled year and the monthly tuition of every class
    // enrolment, as the API derives them (listViews.studentCharges).
    const ops = { ...this.state, enr: { [s.id]: this.enrOf(s) } };
    const list = studentCharges(
      s,
      {
        turmas: this.D.turmas,
        pastTurmas: this.D.pastTurmas || [],
        courses: this.D.courses,
      },
      ops,
      this.enrolmentFee(),
      todayIso(),
    );
    return list.map((x) => {
      const un = (this.state.unpaid || {})[x.k];
      const st = x.st;
      const c = this.chip(st);
      const gross = x.gross ?? x.amt,
        disc = x.disc || 0,
        fine = x.fine || 0;
      return {
        ...x,
        st,
        student: s.name,
        gross,
        disc,
        fine,
        amtL: this.fmt(x.amt),
        grossL: this.fmt(gross),
        hasDisc: disc > 0,
        discL: disc
          ? "Desconto " + discountLabel(x.discount, (n) => this.fmt(n))
          : "",
        hasFine: fine > 0,
        fineL: fine ? "Inclui multa de " + this.fmt(fine) : "",
        stL: c[0],
        stBg: c[1],
        stFg: c[2],
        canPay: st === "late" || st === "pending",
        isPaid: st === "paid",
        note:
          this.state.cancelled[x.k] && st === "cancel"
            ? "Cobrança cancelada · " + this.state.cancelled[x.k]
            : un && st !== "paid"
              ? "Pagamento anulado · " + un
              : "",
        hasNote: !!(
          (this.state.cancelled[x.k] && st === "cancel") ||
          (un && st !== "paid")
        ),
        canRestore: !!(this.state.cancelled[x.k] && st === "cancel"),
        onWaive: () =>
          this.setState({
            act: {
              type: "waive",
              sid: s.id,
              k: x.k,
              item: x.item,
              amt: x.amt,
              student: s.name,
            },
            actReason: "",
            actNote: "",
          }),
        onRestoreCharge: () => {
          this.setState((st2) => {
            const c2 = { ...st2.cancelled };
            delete c2[x.k];
            return { cancelled: c2 };
          });
          this.say("Cobrança reposta");
        },
        onCancelPay: () =>
          this.setState({
            act: {
              type: "cancelPay",
              sid: s.id,
              k: x.k,
              item: x.item,
              amt: x.amt,
              student: s.name,
            },
            actReason: "",
            actNote: "",
          }),
        onPay: () =>
          this.setState({ payModal: { ...x, student: s.name }, pd: null }),
        onReceipt: () =>
          isEnrolmentFeeKey(x.k)
            ? this.say(
                "Recibo Nº " +
                  chargeReceipt(x.k, x.due, this.state).no +
                  " aberto para impressão",
              )
            : this.setState({ rcCh: x.k }),
      };
    });
  }

  _profileRequest = "";
  _profileToken: object | null = null;

  async loadStudentProfile(force = false) {
    const sid = this.state.sel;
    const centre = this.props.centre;
    if (
      !this.props.authenticated ||
      !centre ||
      !sid ||
      (this.state.sheet !== "student" && !this.state.photoOpen) ||
      !this.D?.students.some((student) => student.id === sid)
    )
      return;
    const key = `${centre}:${sid}`;
    const request = `${key}:${this._dataGen}`;
    if (!force && this._profileRequest === request) return;
    this._profileRequest = request;
    const token = {};
    this._profileToken = token;
    // A reload of the same student keeps its content and any error banner
    // until the new result arrives, so nothing jumps while it loads.
    this.setState((st) => {
      const same = st.profileData?.key === key;
      return {
        profileData: same ? st.profileData : { key },
        profileLoading: true,
        profileError: same ? st.profileError : "",
      };
    });
    try {
      await this.props.waitForStudentSaves?.();
      if (this._gone || this._profileToken !== token || this.state.sel !== sid)
        return;
      const documents = (this.state.docsL || {})[sid] || [];
      const results = await Promise.allSettled([
        studentProfile.getStudentPhoto(centre, sid),
        studentProfile.fetchStudentAttendanceHistory(centre, sid),
        studentProfile.fetchStudentAcademicHistory(centre, sid),
        studentProfile.fetchStudentCharges(centre, sid),
        Promise.all(
          documents.map(async (document) => [
            document.id,
            await studentProfile.getStudentDocumentImage(
              centre,
              sid,
              document.id,
            ),
          ]),
        ),
      ]);
      if (this._gone || this._profileToken !== token || this.state.sel !== sid)
        return;
      const value = (index) =>
        results[index].status === "fulfilled"
          ? results[index].value
          : undefined;
      const failed = results.some((result) => result.status === "rejected");
      for (const result of results)
        if (result.status === "rejected")
          logError("Loading a student's profile", result.reason);
      this.setState({
        profileLoading: false,
        profileError: failed
          ? "Não foi possível carregar todos os dados do perfil."
          : "",
        profileData: {
          key,
          loaded: true,
          photo: value(0),
          attendance: value(1),
          academic: value(2),
          charges: value(3) || [],
          documentImages: Object.fromEntries(
            results[4].status === "fulfilled" ? results[4].value : [],
          ),
        },
      });
    } catch (error) {
      logError("Loading a student's profile", error);
      if (this._gone || this._profileToken !== token) return;
      this.setState((st) => ({
        profileLoading: false,
        profileError: "Não foi possível carregar o perfil. Tente novamente.",
        // Stop showing placeholders: the error banner explains the gaps.
        profileData:
          st.profileData?.key === key
            ? { ...st.profileData, loaded: true }
            : { key, loaded: true },
      }));
    }
  }

  async captureProfileImage(target: "photo" | "document", event) {
    const input = event.target;
    const file = input.files?.[0];
    input.value = "";
    if (!file || this.state.role === "prof") return;
    const sid = this.state.sel;
    const docOpen = this.state.docOpen;
    this.setState({ profileImageBusy: true });
    try {
      const url = await loadImageFile(
        file,
        target === "photo" ? 720 : 1600,
        target === "photo" ? 0.85 : DOCUMENT_JPEG_QUALITY,
      );
      if (this._gone || this.state.sel !== sid) return;
      if (target === "document") {
        if (!docOpen || this.state.docOpen !== docOpen) return;
        this.setState((st) => ({ dm: { ...st.dm, image: url, cap: "file" } }));
      } else {
        if (!this.props.onStudentImagesChange)
          throw new Error("Image storage unavailable");
        this.props.onStudentImagesChange([
          { studentId: sid, image: dataUrlPayload(url) },
        ]);
        await this.props.waitForStudentSaves?.();
        if (this._gone || this.state.sel !== sid) return;
        this.loadStudentProfile(true);
        this.say("Fotografia actualizada");
      }
    } catch (error) {
      logError("Saving a student's image", error);
      if (!this._gone)
        this.say(
          error instanceof Error && error.name === "ImageCaptureError"
            ? imageCaptureMessage(error)
            : "Não foi possível guardar a imagem. Tente novamente.",
        );
    } finally {
      if (!this._gone) this.setState({ profileImageBusy: false });
    }
  }

  async removeStudentPhoto() {
    if (this.state.role === "prof" || !this.props.onStudentImagesChange) return;
    const sid = this.state.sel;
    this.setState({ profileImageBusy: true });
    try {
      this.props.onStudentImagesChange([{ studentId: sid, image: null }]);
      await this.props.waitForStudentSaves?.();
      if (this._gone || this.state.sel !== sid) return;
      this.loadStudentProfile(true);
      this.say("Fotografia removida");
    } catch (error) {
      logError("Removing a student's photo", error);
      if (!this._gone)
        this.say("Não foi possível remover a fotografia. Tente novamente.");
    } finally {
      if (!this._gone) this.setState({ profileImageBusy: false });
    }
  }

  captureImage(target, e) {
    const input = e && e.target;
    const file = input && input.files && input.files[0];
    if (input) input.value = "";
    if (!file) return;
    const docType = this.state.docType || "bi";
    loadImageFile(
      file,
      target === "photo" ? 720 : 1600,
      target === "photo" ? 0.85 : DOCUMENT_JPEG_QUALITY,
    ).then(
      (url) => {
        if (this._gone || !this.state.newOpen) return;
        if (target === "photo") {
          this.setState((st) => ({
            photo: url,
            docs: { ...st.docs, foto: true },
          }));
          this.say("Fotografia do estudante capturada");
          return;
        }
        if ((this.state.docType || "bi") !== docType) return;
        const sides = documentSides(docType);
        clearInterval(this._ocr);
        this._scan = null;
        this.setState(
          (st) => {
            if ((st.docType || "bi") !== docType) return null;
            const cap = { ...(st.cap || {}), [target]: url };
            return {
              cap,
              side: sides.find((side) => !cap[side]) || target,
              ocr: 0,
              ocrPct: 0,
              ocrErr: "",
            };
          },
          () => {
            const cap = this.state.cap || {};
            if (
              (this.state.docType || "bi") === docType &&
              cap[target] === url &&
              sides.every((side) => cap[side])
            )
              this.scanDocument();
          },
        );
      },
      (error) => this.say(imageCaptureMessage(error)),
    );
  }

  async scanDocument() {
    const S = this.state,
      docType = S.docType || "bi",
      cap = S.cap || {};
    const sides = documentSides(docType).filter((side) => cap[side]);
    if (!sides.length) return;
    const token = {};
    this._scan = token;
    clearInterval(this._ocr);
    this.setState({ ocr: 1, ocrPct: 0, ocrErr: "" });
    this._ocr = setInterval(() => {
      const p = this.state.ocrPct;
      if (p < 92) this.setState({ ocrPct: Math.min(92, p + 3) });
    }, 70);
    try {
      const scan = this.props.scanDocument;
      if (!scan) throw new Error("OCR indisponível");
      const result = await scan({
        document_type: docType,
        pages: sides.map((side) => ({ side, ...dataUrlPayload(cap[side]) })),
      });
      if (this._scan !== token || this._gone) return;
      clearInterval(this._ocr);
      const f = result.fields;
      const read = {
        first: f.first_name,
        last: f.last_name,
        gender:
          f.gender === "F" ? "Feminino" : f.gender === "M" ? "Masculino" : "",
        birth: f.birth_date,
        bi: f.document_number,
        biValid: f.valid_until,
        birthplace: f.birthplace,
        address: f.address,
      };
      const filled = Object.fromEntries(
        Object.entries(read).filter(([, value]) => value),
      );
      this.setState((st) => ({
        ocr: 2,
        ocrPct: 100,
        ocrKeys: Object.keys(filled),
        ocrConf: Math.round(result.confidence * 100),
        docs: { ...st.docs, bif: true, biv: sides.includes("back") },
        form: { ...st.form, ...filled },
      }));
    } catch (error) {
      if (this._scan !== token || this._gone) return;
      logError("Reading an identity document", error);
      clearInterval(this._ocr);
      this.setState({
        ocr: 3,
        ocrPct: 0,
        ocrErr:
          error && error.status === 422
            ? "Não foi possível ler o documento. Repita a fotografia com boa luz e sem reflexos."
            : "Falha ao enviar o documento para leitura. Tente novamente.",
      });
    }
  }

  authVals() {
    const S = this.state,
      mobile = S.w < 900,
      AUS = S.auth;
    const gAccounts = MOCK_GOOGLE_ACCOUNTS.map((account) => {
      const a = this.av(account.name);
      return {
        name: account.name,
        email: account.email,
        ini: this.ini(account.name),
        avBg: a[0],
        avFg: a[1],
        onClick: () => this.completeGoogleSignIn(createMockCredential(account)),
      };
    });
    const authV = {
      inApp: !AUS,
      inAuth: !!AUS,
      isLogin: AUS === "login",
      isInvitation:
        AUS === "login" && /^\/convite\/[^/]+$/.test(this.props.routePath),
      isNoAccess: AUS === "noAccess",
      noAccessEmail: S.noAccess || "",
      gBusy: !!S.gBusy,
      gErr: S.gErr || "",
      gErrCause: S.gErrCause,
      gOpen: !!S.gPick,
      gAccounts,
      gOpenLogin: () => this.startGoogleSignIn(),
      gCompleteLogin: (credential: string) =>
        this.completeGoogleSignIn(credential),
      closeG: () => this.setState({ gPick: null }),
      goLogin: () =>
        this.setState({ auth: "login", noAccess: null, gErr: "", gPick: null }),
      doLogout: () => this.logout(),
      mobile,
      desktop: !mobile,
      hasToast: !!S.toast,
      toast: S.toast,
    };
    return authV;
  }

  renderVals() {
    const S = this.state,
      D = this.D,
      isProf = S.role === "prof",
      mobile = S.w < 900,
      fmt = (n) => this.fmt(n);
    const myT = this.myTurmas(),
      myIds = myT.map((t) => t.id);
    const scr =
      S.screen === "student" || S.screen === "newStudent"
        ? "students"
        : S.screen;
    const navDef = [
      ["dash", "Painel", "space_dashboard", 1],
      ["students", isProf ? "Os meus estudantes" : "Estudantes", "groups", 1],
      ["courses", isProf ? "As minhas turmas" : "Turmas", "school", 1],
      ["payments", "Mensalidades", "payments", 0],
      ["expenses", "Despesas", "receipt_long", 0],
      ["reports", "Relatórios", "monitoring", 0],
      ["settings", "Definições", "settings", 0],
    ];
    const nav = navDef
      .filter((n) => !isProf || n[3])
      .map(([id, label, icon]) => ({
        label,
        icon,
        onClick: () => this.go(id),
        bg: scr === id ? "#FDECEF" : "transparent",
        fg: scr === id ? "#B50F35" : "#3D3638",
        fw: scr === id ? "600" : "400",
      }));

    const ex = mobile || !S.collapsed;
    const grp = {
      dash: "Geral",
      students: "Académico",
      courses: "Académico",
      payments: "Finanças",
      expenses: "Finanças",
      reports: "Finanças",
      settings: "Administração",
    };
    const navItems = navDef
      .filter((n) => !isProf || n[3])
      .map(([id, label, icon]) => ({
        id,
        label,
        icon,
        group: grp[id],
        active: scr === id,
        idle: scr !== id,
        showLabel: ex,
        justify: ex ? "flex-start" : "center",
        tileBg: scr === id ? "#FDECEF" : "#F6F3F4",
        tileFg: scr === id ? "#B50F35" : "#3D3638",
        onClick: () => this.go(id),
      }));
    const navGroups = ["Geral", "Académico", "Finanças", "Administração"]
      .map((g) => ({
        label: g,
        showLabel: ex,
        items: navItems.filter((n) => n.group === g),
      }))
      .filter((g) => g.items.length);
    const reportsActive = scr === "reports" || scr === "payments";
    const topNavGroups = navGroups
      .map((g) => ({
        ...g,
        items: g.items
          .filter((n) => n.id !== "payments" && n.id !== "settings")
          .map((n) =>
            n.id === "reports"
              ? { ...n, active: reportsActive, idle: !reportsActive }
              : n,
          ),
      }))
      .filter((g) => g.items.length);
    const shortL = {
      dash: "Painel",
      students: "Estudantes",
      payments: "Mensalidades",
      reports: "Relatórios",
      courses: "Turmas",
    };
    const mobileTabs = [
      ...(isProf
        ? ["dash", "students", "courses"]
        : ["dash", "students", "payments", "reports"]
      ).map((id) => {
        const n = navItems.find((x) => x.id === id);
        return {
          label: shortL[id],
          icon: n.icon,
          onClick: n.onClick,
          bg: n.active && !S.drawer ? "#FDECEF" : "transparent",
          fg: n.active && !S.drawer ? "#B50F35" : "#6E6668",
        };
      }),
      {
        label: "Mais",
        icon: "apps",
        onClick: () => this.setState({ drawer: true }),
        bg: S.drawer ? "#FDECEF" : "transparent",
        fg: S.drawer ? "#B50F35" : "#6E6668",
      },
    ];
    const dayChips = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => ({
      label: d,
      onClick: () =>
        this.setState((st) => ({ tDays: { ...st.tDays, [d]: !st.tDays[d] } })),
      ...this.sel(!!S.tDays[d]),
    }));
    const spotQ = (S.sq || "").trim().toLowerCase();
    const spotVis = D.students.filter((s) =>
      s.turmas.some((t) => myIds.includes(t)),
    );
    const ago = [
      "Hoje",
      "Ontem",
      "Há 2 dias",
      "Há 4 dias",
      "Há 1 semana",
      "Há 2 semanas",
    ];
    const spotSrc = spotQ
      ? spotVis
          .filter((s) =>
            (
              s.name +
              " " +
              s.code +
              " " +
              (s.bi || "") +
              " " +
              s.phone.replace(/\s/g, "")
            )
              .toLowerCase()
              .includes(spotQ.replace(/\s/g, spotQ.match(/^\d/) ? "" : " ")),
          )
          .slice(0, 8)
      : [...spotVis].sort((a, b) => b.code.localeCompare(a.code)).slice(0, 5);
    const spotClassSrc =
      spotQ.length >= 2
        ? (isProf ? myT : D.turmas)
            .filter((t) =>
              [t.name, t.time, t.room, t.prof, t.days]
                .join(" ")
                .toLowerCase()
                .includes(spotQ),
            )
            .slice(0, 5)
        : [];
    const spotTotal = spotSrc.length + spotClassSrc.length;
    const si = Math.min(S.si || 0, Math.max(spotTotal - 1, 0));
    const openClass = (t) => this.openClass(t.id, "alunos", { sq: "", si: 0 });
    const openStu = (s) =>
      this.setState({
        spot: false,
        sq: "",
        si: 0,
        sel: s.id,
        tab: "resumo",
        sheet: "student",
      });
    const spotRows = spotSrc.map((s, i) => {
      const t = this.turma(s.turmas[0]),
        a = this.av(s.name);
      return {
        name: s.name,
        centre: this.props.centre,
        studentId: s.id,
        ini: this.ini(s.name),
        avBg: a[0],
        avFg: a[1],
        sub: s.code + " · " + t.name + " · " + t.time.slice(0, 5),
        meta: spotQ ? this.chip(s.status)[0] : ago[i] || "",
        bg: i === si ? "#F6F2F3" : "transparent",
        arrow: i === si ? "#8A8083" : "transparent",
        onClick: () => openStu(s),
        onHover: () => {
          if ((this.state.si || 0) !== i) this.setState({ si: i });
        },
      };
    });
    const spotQuick = isProf
      ? [
          [
            "how_to_reg",
            "Marcar presenças",
            () =>
              myT[0]
                ? this.openClass(myT[0].id, "presencas")
                : this.go("courses", { spot: false }),
          ],
          [
            "grading",
            "Lançar notas",
            () =>
              myT[0]
                ? this.openClass(myT[0].id, "avaliacoes")
                : this.go("courses", { spot: false }),
          ],
        ].map(([icon, label, onClick]) => ({ icon, label, onClick }))
      : [
          ["person_add", "Registar novo estudante", () => this.openEnrolment()],
          [
            "payments",
            "Ver mensalidades em atraso",
            () => this.goLatePayments({ spot: false }),
          ],
          [
            "receipt_long",
            "Registar despesa",
            () => this.go("expenses", { spot: false, expOpen: true }),
          ],
        ].map(([icon, label, onClick]) => ({ icon, label, onClick }));
    // Enrolment wizard: a new student (document and photo when the centre
    // captures them, personal data, contact, class, review) or an existing
    // student enrolled for another year (student, class, review).
    const wzMode =
      S.wzMode === "existing" || S.wzMode === "class" ? S.wzMode : "new";
    const wzClassOnly = wzMode === "class";
    const wzCapture = this.documentCaptureEnabled();
    const WZK: Array<[string, string]> = wzClassOnly
      ? [
          ["class", "Turma"],
          ["review", "Revisão"],
        ]
      : wzMode === "existing"
        ? [
            ["student", "Estudante"],
            ["class", "Turma"],
            ["review", "Revisão"],
          ]
        : [
            ...((wzCapture ? [["doc", "Documento e foto"]] : []) as Array<
              [string, string]
            >),
            ["personal", "Dados pessoais"],
            ["contact", "Contacto"],
            ["class", "Turma"],
            ["review", "Revisão"],
          ];
    const WZ = WZK.map(([, label]) => label);
    const wz = Math.min(Math.max(S.wz || 0, 0), WZK.length - 1),
      wzKey = WZK[wz][0];
    const stepOf = (key) => WZK.findIndex(([k]) => k === key);
    const toStep = (n) =>
      this.setState({ wz: n, wzDir: n > wz ? "wzNext" : "wzBack" });
    const wzSteps = WZ.map((label, k) => ({
      label,
      n: k + 1,
      done: k < wz,
      todo: k >= wz,
      notLast: k < WZ.length - 1,
      flex: k < WZ.length - 1 ? "1 1 0" : "0 0 auto",
      showLabel: !mobile || k === wz,
      dotBg: k < wz ? "#D9123F" : k === wz ? "#fff" : "#F4F0F1",
      dotFg: k < wz ? "#fff" : k === wz ? "#D9123F" : "#8A8083",
      ring:
        k === wz
          ? "inset 0 0 0 2px #D9123F, 0 0 0 4px rgba(232,24,63,.12)"
          : "none",
      fg: k === wz ? "#1F1A1C" : "#8A8083",
      fw: k === wz ? "600" : "400",
      fill: k < wz ? "100%" : "0%",
      cursor: k < wz ? "pointer" : "default",
      onClick: () => {
        if (k < wz) toStep(k);
      },
    }));
    const wzYear = this.enrolYear();
    const wzYearOpts = enrolmentYearOptions();
    const wzStudent =
      wzMode === "existing" || wzClassOnly
        ? D.students.find((x) => x.id === S.renewSid) || null
        : null;
    const fv = (k) => (S.form || {})[k] || "—";
    const wzAge = ageOn((S.form || {}).birth, localTodayIso());
    const wzMinor = wzAge !== null && wzAge < ADULT_AGE;
    const wzTurma = this.wizardTurma();
    const wzTurmaRows = [
      [
        "Turma",
        wzTurma
          ? wzTurma.name + " · " + wzTurma.time
          : wzMode === "existing"
            ? "Mantém as turmas actuais"
            : "Sem inscrição por agora",
      ],
      ["Professor", wzTurma ? wzTurma.prof : "—"],
    ];
    const reviewGroups: Array<[string, string, string[][]]> = wzClassOnly
      ? [
          [
            "Estudante",
            "",
            [
              ["Nome", wzStudent?.name || "—"],
              ["Código", wzStudent?.code || "—"],
            ],
          ],
          ["Inscrição", "class", wzTurmaRows],
        ]
      : wzMode === "existing"
        ? [
            [
              "Estudante",
              "student",
              [
                ["Nome", wzStudent?.name || "—"],
                ["Código", wzStudent?.code || "—"],
                [
                  "Matrículas anteriores",
                  wzStudent
                    ? studentEnrolmentYears(wzStudent).join(", ") || "—"
                    : "—",
                ],
              ],
            ],
            [
              "Matrícula " + wzYear,
              "class",
              [["Ano lectivo", String(wzYear)], ...wzTurmaRows],
            ],
          ]
        : [
            [
              "Estudante",
              "personal",
              [
                [
                  "Nome",
                  ((S.form || {}).first || "") +
                    " " +
                    ((S.form || {}).last || ""),
                ],
                ["Género", fv("gender")],
                ["Nascimento", fv("birth")],
                ["Nº do BI", fv("bi")],
                ...(wzCapture
                  ? [
                      [
                        "Documento",
                        {
                          bi: "Bilhete de Identidade",
                          carta: "Carta de Condução",
                          eleitor: "Cartão de Eleitor",
                          outro: "Outro documento",
                        }[S.docType || "bi"] +
                          (S.ocr === 2
                            ? " · lido por OCR"
                            : Object.keys(S.cap || {}).length
                              ? " · fotografado"
                              : " · não capturado"),
                      ],
                      ["Fotografia", S.docs.foto ? "Capturada" : "—"],
                    ]
                  : []),
              ],
            ],
            [
              "Contacto",
              "contact",
              [
                ["Telefone", fv("phone")],
                ["Email", fv("email")],
                ...((wzMinor
                  ? [
                      [
                        "Encarregado",
                        (S.form || {}).gName
                          ? fv("gName") + " · " + fv("gPhone")
                          : "—",
                      ],
                    ]
                  : []) as string[][]),
              ],
            ],
            [
              "Matrícula " + wzYear,
              "class",
              [["Ano lectivo", String(wzYear)], ...wzTurmaRows],
            ],
          ];
    const wzReview = reviewGroups.map(([title, step, rows]) => ({
      title,
      // The student of a class enrolment is fixed: nothing to edit.
      canEdit: step !== "",
      onEdit: () => toStep(stepOf(step)),
      rows: rows.map(([k, v]) => ({
        k,
        v: (v || "").trim() || "—",
        fg: (v || "").trim() && v !== "—" ? "#1F1A1C" : "#B5ABAE",
      })),
    }));
    // Existing students the wizard can enrol for the chosen year.
    const renewQ = (S.renewQ || "").trim().toLowerCase();
    const renewMatches = D.students.filter(
      (x) =>
        !renewQ ||
        (x.name + " " + x.code + " " + (x.bi || ""))
          .toLowerCase()
          .includes(renewQ),
    );
    const renewList = renewMatches
      .map((x) => {
        const years = studentEnrolmentYears(x),
          // Enrolled for this year, or already for a later one (no
          // enrolment in an earlier year).
          later = years.find((y) => y > wzYear),
          done = years.includes(wzYear) || later !== undefined,
          on = S.renewSid === x.id,
          a = this.av(x.name),
          cls = x.turmas
            .map((id) => D.turmas.find((t) => t.id === id))
            .filter(Boolean)
            .map((t) => t.name);
        return {
          id: x.id,
          name: x.name,
          code: x.code,
          ini: this.ini(x.name),
          avBg: a[0],
          avFg: a[1],
          sub: cls.length ? cls.join(" · ") : "Sem turma activa",
          years: years.map((y) => ({
            label: String(y),
            on: y === wzYear,
          })),
          done,
          on,
          note: years.includes(wzYear)
            ? "Já matriculado em " + wzYear
            : later !== undefined
              ? "Já matriculado em " +
                later +
                " · não pode matricular em " +
                wzYear
              : "",
          bg: on ? "#FDECEF" : done ? "#FAF8F8" : "#fff",
          bd: on ? "#D9123F" : "#ECE7E8",
          op: done ? ".6" : "1",
          onClick: () => {
            if (!done) this.setState({ renewSid: on ? null : x.id });
          },
        };
      })
      // Students still to enrol first, then by name.
      .sort((a, b) => Number(a.done) - Number(b.done))
      .slice(0, 40);
    const renewPending = D.students.filter(
      (x) => !isEnrolledFor(x, wzYear),
    ).length;
    const tn = D.tenants[S.tenant];
    const tenants = D.tenants
      .map((t, i) => ({
        ...t,
        hidden: !this.canUseCentre(t.slug),
        active: i === S.tenant,
        bg: i === S.tenant ? "#FDECEF" : "transparent",
        bd: i === S.tenant ? "#F4A3B5" : "#ECE7E8",
        btn: i === S.tenant ? "Centro activo" : "Mudar para este centro",
        btnBg: i === S.tenant ? "#F4F0F1" : "#FDECEF",
        btnFg: i === S.tenant ? "#6E6668" : "#B50F35",
        onClick: () => {
          this.setState({ tenant: i, tenantOpen: false });
          this.say("Agora a gerir: " + t.city);
        },
      }))
      .filter((t) => !t.hidden);

    const meUser = S.meU && this.aData().users.find((u) => u.id === S.meU);
    const me = meUser
      ? {
          name: meUser.name,
          role:
            ((r) => (r ? r.name : "Gestor principal"))(
              this.aData().roles.find(
                (r) =>
                  r.id ===
                  (meUser.cen[(D.tenants[S.tenant] || {}).slug] ||
                    Object.values(meUser.cen)[0]),
              ),
            ) + (this.managerTeaches(meUser, tn?.slug) ? " · Professor" : ""),
          ini: this.ini(meUser.name),
          photo:
            meUser.picture ||
            profilePictureForEmail(getAccessToken(), meUser.email),
        }
      : { name: "", role: "", ini: "", photo: null };
    // Teachers see the students of their classes; other roles see every
    // student, including former ones whose classes are all archived.
    const visStu = isProf
      ? D.students.filter((s) => s.turmas.some((t) => myIds.includes(t)))
      : D.students;
    const allTurmas = [...D.turmas, ...(D.pastTurmas || [])];
    // Enrolments in archived (finished) classes no longer count as active.
    const curTurmaIds = new Set(D.turmas.map((t) => t.id));

    // Selected student: shared by the profile sheet, the enrolment dialog and
    // the header.
    const s =
      D.students.find((x) => x.id === S.sel) || D.students[0] || BLANK_STUDENT;

    // Month names, amount and date formatters, and the dashboard resource,
    // shared by the dashboard, reports and module alerts.
    const SHORT_MONTHS = [
      "Jan",
      "Fev",
      "Mar",
      "Abr",
      "Mai",
      "Jun",
      "Jul",
      "Ago",
      "Set",
      "Out",
      "Nov",
      "Dez",
    ];
    const LONG_MONTHS = [
      "Janeiro",
      "Fevereiro",
      "Março",
      "Abril",
      "Maio",
      "Junho",
      "Julho",
      "Agosto",
      "Setembro",
      "Outubro",
      "Novembro",
      "Dezembro",
    ];
    const monthShort = (m) => SHORT_MONTHS[+String(m).slice(5, 7) - 1] || "";
    const monthLong = (m) => LONG_MONTHS[+String(m).slice(5, 7) - 1] || "";
    const amountOf = (v) => (v && typeof v.amount === "number" ? v.amount : 0);
    const dayLabel = (iso) =>
      iso ? iso.slice(8, 10) + " " + monthShort(iso) : "—";
    const DB: Record<string, any> =
      (S.screen === "dash" &&
        this.remoteResource(
          "dashboard",
          "/dashboard",
          isProf ? { teacher_id: S.meU } : {},
        )) ||
      {};
    const TD = DB.teacher || {};
    // Month lookups and expense helpers shared by payments, expenses and
    // reports.
    const MI = {
        Jan: 1,
        Fev: 2,
        Mar: 3,
        Abr: 4,
        Mai: 5,
        Jun: 6,
        Jul: 7,
        Ago: 8,
        Set: 9,
        Out: 10,
        Nov: 11,
        Dez: 12,
      },
      MN = Object.keys(MI);
    const X = this.xData(),
      XL = X.L,
      XR = X.R,
      XT = todayIso();
    const XPAL = [
      ["#E8EFFB", "#1D4489"],
      ["#F1ECFA", "#5B3BA0"],
      ["#FFF0D9", "#8A4B00"],
      ["#E6F4EC", "#1E6B43"],
      ["#E3F4F6", "#13606B"],
      ["#FDECEF", "#B50F35"],
      ["#FFF4D6", "#7A5B00"],
      ["#F3EEEF", "#5A5054"],
    ];
    const XCATS = [
      ["ren", "Renda e instalações", "home"],
      ["sal", "Salários", "badge"],
      ["com", "Comissões de professores", "percent"],
      ["ene", "Electricidade e água", "bolt"],
      ["net", "Internet e telefone", "wifi"],
      ["sw", "Software e subscrições", "cloud"],
      ["did", "Material didáctico", "menu_book"],
      ["cons", "Consumíveis de escritório", "inventory_2"],
      ["eq", "Equipamento", "devices"],
      ["man", "Manutenção e obras", "construction"],
      ["mkt", "Marketing e publicidade", "campaign"],
      ["tra", "Transporte", "directions_car"],
      ["imp", "Impostos e taxas", "gavel"],
      ["lim", "Limpeza e segurança", "cleaning_services"],
      ["ban", "Encargos bancários", "credit_card"],
      ["out", "Outros", "more_horiz"],
    ].map(([id, label, icon], i) => ({
      id,
      label,
      icon,
      bg: XPAL[i % 8][0],
      fg: XPAL[i % 8][1],
    }));
    const XC = {};
    XCATS.forEach((c) => {
      XC[c.id] = c;
    });
    const XMN = [
        "Janeiro",
        "Fevereiro",
        "Março",
        "Abril",
        "Maio",
        "Junho",
        "Julho",
        "Agosto",
        "Setembro",
        "Outubro",
        "Novembro",
        "Dezembro",
      ],
      XMS = XMN.map((m) => m.slice(0, 3));
    const xfd = (d, y?: boolean) =>
      d
        ? +d.slice(8) +
          " " +
          XMS[+d.slice(5, 7) - 1] +
          (y ? " " + d.slice(0, 4) : "")
        : "—";
    const xk = (v) =>
      v >= 1000
        ? (Math.round(v / 100) / 10).toString().replace(".", ",") + "k"
        : String(v);
    const xst = (e) =>
      e.status === "due" && e.due < XT ? "overdue" : e.status;
    const XST = {
      paid: ["Paga", "#E6F4EC", "#1E6B43"],
      due: ["Por pagar", "#FFF0D9", "#8A4B00"],
      overdue: ["Em atraso", "#FDECEF", "#B50F35"],
      expected: ["Prevista", "#EEF0F4", "#4A5160"],
      cancel: ["Cancelada", "#F3EEEF", "#7A6F72"],
    };
    const xm = (e) => e.due.slice(0, 7),
      xRef = (e) => e.paid || e.due,
      xSum = (l) => l.reduce((a, e) => a + e.amt, 0);
    const live = XL.filter((e) => e.status !== "cancel");
    const xBump = (msg?: string) => {
      this.setState((s) => ({ xv: (s.xv || 0) + 1 }));
      if (msg) this.say(msg);
    };
    const xUpd = (id, patch, msg) => {
      const e = XL.find((y) => y.id === id);
      if (!e) return;
      Object.assign(e, patch);
      xBump(msg);
    };
    const stop = (ev) => {
      if (ev && ev.stopPropagation) ev.stopPropagation();
    };
    const xActs = (e) => {
      const st = xst(e);
      return {
        canPay: st === "due" || st === "overdue" || st === "expected",
        canDebt: st === "expected",
        canCancel: st !== "cancel" && st !== "paid",
        isPaid: st === "paid",
        isCancel: st === "cancel",
        onPay: (ev) => {
          stop(ev);
          const r = e.recId && XR.find((y) => y.id === e.recId);
          this.setState({
            xPay: {
              id: e.id,
              amt: String(e.amt),
              date: XT,
              method: e.method || (r ? r.method : "Transferência"),
              ref: "",
            },
          });
        },
        onDebt: (ev) => {
          stop(ev);
          xUpd(
            e.id,
            { status: "due" },
            "Marcada como dívida · vence a " + xfd(e.due, true),
          );
        },
        onCancel: (ev) => {
          stop(ev);
          this.setState({
            xCan: { id: e.id, reason: "Serviço não prestado", note: "" },
          });
        },
        onOpen: () => this.setState({ xDet: e.id }),
      };
    };
    const xRow = (e) => {
      const c = XC[e.cat],
        st = xst(e),
        s = XST[st];
      return {
        id: e.id,
        title: e.title,
        supplier: e.supplier || "—",
        amtL: fmt(e.amt),
        date: xfd(xRef(e)),
        dateFull: xfd(xRef(e), true),
        dueL: xfd(e.due),
        dateSub:
          st === "paid" ? "Paga" : st === "cancel" ? "Cancelada" : "Vencimento",
        catL: c.label,
        icon: c.icon,
        cBg: c.bg,
        cFg: c.fg,
        stL: s[0],
        stBg: s[1],
        stFg: s[2],
        isRec: !!e.recId,
        ...xActs(e),
      };
    };
    const catAgg = (l) =>
      XCATS.map((c) => {
        const ll = l.filter((e) => e.cat === c.id);
        return { ...c, sum: xSum(ll), n: ll.length };
      })
        .filter((c) => c.n)
        .sort((a, b) => b.sum - a.sum);
    // Empty new-expense form (opened from the "New" menu on any screen).
    const XN0 = {
      cat: "cons",
      title: "",
      supplier: "",
      amt: "",
      state: "paid",
      date: XT,
      due: addDays(XT, 14),
      method: "Transferência",
      ref: "",
      rec: false,
      day: "5",
      notes: "",
    };

    // Administration data shared by settings, class forms and module alerts.
    const AD = this.aData(),
      curS = tn.slug,
      ME = AD.users.find((u) => u.id === S.meU)?.name || "";
    // Who may be given classes: teachers and Gestores principais, including
    // those who have not accepted their invitation yet. Until they do, the
    // invitation's id stands for the teacher; the server then hands the
    // classes to their account.
    const teaches = (role) => role === "professor" || role === "gestor";
    const availableProfessors = [
      ...AD.users.filter(
        (u) => u.status === "active" && teaches(u.cen?.[curS]),
      ),
      ...AD.invites
        .filter((v) => v.centre === curS && teaches(v.role))
        .map((v) => ({
          id: v.id,
          name: v.name || v.email,
          email: v.email,
          pending: true,
        })),
    ];
    const aBump = (msg) => {
      this.setState((st) => ({ av: (st.av || 0) + 1 }));
      if (msg) this.say(msg);
    };
    const RPAL = [
      ["#FDECEF", "#B50F35"],
      ["#E8EFFB", "#1D4489"],
      ["#F1ECFA", "#5B3BA0"],
      ["#E6F4EC", "#1E6B43"],
      ["#FFF0D9", "#8A4B00"],
      ["#E3F4F6", "#13606B"],
    ];
    const roleOf = (id) => AD.roles.find((r) => r.id === id) || AD.roles[0],
      rCol = (r) => RPAL[r.c % RPAL.length];
    const LV = {
      none: ["—", "#F7F5F5", "#9A9093"],
      read: ["Leitura", "#EEF0F4", "#4A5160"],
      reg: ["Registar", "#E8EFFB", "#1D4489"],
      asg: ["Turmas atribuídas", "#F1ECFA", "#5B3BA0"],
      full: ["Total", "#E6F4EC", "#1E6B43"],
    };
    const MODS = [
      ["dash", "Painel e indicadores"],
      ["stu", "Estudantes e documentos"],
      ["insc", "Inscrições e transferências"],
      ["cur", "Cursos, turmas e horários"],
      ["att", "Presenças"],
      ["grd", "Avaliações e exames"],
      ["pay", "Mensalidades e recibos"],
      ["exp", "Despesas"],
      ["rep", "Relatórios"],
      ["set", "Definições"],
    ];
    const tnBy = (sl) => D.tenants.find((t) => t.slug === sl);
    const profT = (userId) =>
      D.turmas.filter((t) => t.profId === userId && !S.cancelledT[t.id]);
    const USt = {
      active: ["Activo", "#E6F4EC", "#1E6B43"],
      suspended: ["Suspenso", "#FDECEF", "#B50F35"],
    };
    const openCatalog = (kind, id = null) => {
      const item = (kind === "course" ? D.courses : D.rooms).find(
        (entry) => entry.id === id,
      );
      this.setState({
        catalogForm: {
          kind,
          id: item?.id || null,
          centre: curS,
          name: item?.name || "",
          levels: item?.levels || "",
          price: kind === "course" && item ? String(item.price ?? "") : "",
          months: kind === "course" && item?.months ? String(item.months) : "",
          capacity: kind === "room" ? String(item?.capacity || "") : "",
        },
      });
    };
    // Signed-in user's profile dialog.
    const pfUser = S.pfU && AD.users.find((u) => u.id === S.pfU);
    let pf = {};
    if (pfUser) {
      const u = pfUser,
        av = this.av(u.name),
        own = u.id === S.meU,
        rid = u.cen[curS] || Object.values(u.cen)[0],
        r = roleOf(rid),
        pc = rCol(r);
      const ts = profT(u.id),
        hasAsg = Object.values(r.perms).includes("asg");
      const perms = MODS.map(([m, label]) => {
        const v = r.perms[m] || "none";
        return {
          label,
          t: v === "none" ? "Sem acesso" : LV[v][0],
          bg: LV[v][1],
          fg: LV[v][2],
          icon:
            v === "none"
              ? "block"
              : v === "full"
                ? "check_circle"
                : v === "read"
                  ? "visibility"
                  : v === "asg"
                    ? "co_present"
                    : "edit_note",
          op: v === "none" ? ".55" : "1",
        };
      });
      const ed = S.pfEd;
      pf = {
        own,
        other: !own,
        google: true,
        name: u.name,
        email: u.email,
        photo: own ? me.photo : null,
        phone: u.phone || "—",
        ini: this.ini(u.name),
        avBg: av[0],
        avFg: av[1],
        stL: USt[u.status][0],
        stBg: USt[u.status][1],
        stFg: USt[u.status][2],
        authL: "Google",
        authSub:
          "Inicia sessão com a conta Google " +
          u.email +
          " · palavra-passe gerida pela Google",
        mfaL: "Gerida pela Google",
        mfaFg: "#1E6B43",
        rows: [
          ["Conta criada", u.created],
          ...(instantLabel(u.last)
            ? [["Último login", instantLabel(u.last)]]
            : []),
          ["Email verificado", "Sim · via Google"],
        ].map(([k, v]) => ({ k, v })),
        role: r.name + (this.managerTeaches(u, curS) ? " · Professor" : ""),
        roleDesc: r.desc,
        rBg: pc[0],
        rFg: pc[1],
        centre: tn.city,
        // Nobody has access to an archived centre.
        cens: Object.entries(u.cen)
          .filter(([sl]) => tnBy(sl)?.status !== "archived")
          .map(([sl, id]) => {
            const rr = roleOf(id),
              cc = rCol(rr),
              t = tnBy(sl);
            return {
              name: t ? t.city : sl,
              slug: sl,
              role:
                rr.name + (this.managerTeaches(u, sl) ? " · Professor" : ""),
              bg: cc[0],
              fg: cc[1],
              cur: sl === curS,
            };
          }),
        perms,
        hasT: hasAsg || ts.length > 0,
        turmas: ts.map((t) => ({
          name: t.name,
          sub: t.days + " · " + t.time + " · " + t.room,
          n: t.n + "/" + t.cap + " alunos",
          course: this.course(t.course).name,
        })),
        noT: !ts.length,
        tN: ts.length + (ts.length === 1 ? " turma" : " turmas"),
        editing: !!ed,
        notEditing: !ed,
        ed: ed || {},
        onEdit: () =>
          this.setState({ pfEd: { name: u.name, phone: u.phone || "" } }),
        onEdPhone: (e) => {
          const v = e.target.value;
          this.setState((st) => ({ pfEd: { ...st.pfEd, phone: v } }));
        },
        cancelEd: () => this.setState({ pfEd: null }),
        saveEd: () => {
          const edError = phoneError("Telefone", ed.phone, IR.userPhone);
          if (edError) {
            this.say(edError);
            return;
          }
          u.phone = ed.phone.trim();
          this.setState({ pfEd: null });
          aBump("Perfil actualizado");
        },
        onManage: () => this.setState({ pfU: null, uDet: u.id }),
      };
    }
    const T = {
      dash: [
        "Bom dia, " + String(me.name || "").split(" ")[0],
        new Intl.DateTimeFormat("pt-PT", { dateStyle: "full" })
          .format(new Date())
          .replace(/^./, (char) => char.toUpperCase()) +
          " · " +
          (tn.city || tn.name || tn.slug),
      ],
      students: [
        isProf ? "Os meus estudantes" : "Estudantes",
        visStu.length +
          " estudantes" +
          (isProf ? " nas suas turmas" : " neste centro"),
      ],
      student: [s.name, s.code],
      newStudent: [
        "Registar estudante",
        "Digitalize o BI para preencher automaticamente",
      ],
      courses: [
        isProf ? "As minhas turmas" : "Turmas",
        isProf
          ? myT.length +
            (myT.length === 1 ? " turma atribuída" : " turmas atribuídas")
          : D.courses.length +
            " cursos · " +
            D.turmas.length +
            " turmas · presenças, avaliações e certificados",
      ],
      payments: [
        "Mensalidades",
        "Taxa de inscrição anual " +
          fmt(this.enrolmentFee()) +
          " · mensalidades vencem a dia " +
          tuitionRules(S.cs).dueDay,
      ],
      expenses: ["Despesas", "Pagamentos, compras, salários e serviços"],
      reports: ["Relatórios", tn.name + " · " + tn.city],
      settings: [
        "Definições",
        "Utilizadores, papéis, professores, cursos e salas · " + tn.name,
      ],
    }[S.screen];

    // Home: one tile per module, with a badge when something needs action.
    const MA = DB.module_alerts || {};
    const alertsFor = {
      payments: MA.payments,
      // Classes without today's attendance, students awaiting an exam or a
      // resit and (for managers) classes without a teacher.
      courses:
        (isProf
          ? (TD.tasks || []).filter((t) => t.kind === "attendance").length +
            (Number(TD.pending_grade_count) || 0)
          : (Number(MA.attendance) || 0) +
            (Number(MA.grades) || 0) +
            (Number(MA.courses) || 0)) || 0,
      expenses: MA.expenses,
      settings: MA.settings,
    };
    const MODULES: [string, string | null, string, string, string, string][] = [
      [
        "students",
        "students",
        "Estudantes",
        isProf
          ? "Os estudantes das suas turmas"
          : "Inscrever estudantes e gerir inscrições",
        "person_add",
        "",
      ],
      [
        "payments",
        "payments",
        "Mensalidades",
        "Pagamentos e mensalidades em atraso",
        "payments",
        "estudantes com mensalidades em atraso",
      ],
      [
        "courses",
        "courses",
        "Turmas",
        isProf
          ? "Presenças, notas e certificados das suas turmas"
          : "Presenças, avaliações e certificados por turma",
        "school",
        "tarefas pendentes nas turmas",
      ],
      [
        "expenses",
        "expenses",
        "Despesas",
        "Compras, salários e serviços",
        "receipt_long",
        "despesas por pagar",
      ],
      [
        "reports",
        "reports",
        "Relatórios",
        "Todos os relatórios num só lugar",
        "monitoring",
        "",
      ],
      [
        "settings",
        "settings",
        "Definições",
        "Utilizadores e notificações por email e WhatsApp",
        "settings",
        "convites pendentes",
      ],
    ];
    const modules = MODULES.filter(
      ([, screen]) => !screen || canAccessScreen(screen, S.role),
    ).map(([id, screen, label, desc, icon, alertLabel]) => {
      const count = Number(alertsFor[id]) || 0;
      return {
        id,
        label,
        desc,
        icon,
        soon: !screen,
        count,
        countLabel: count > 99 ? "99+" : String(count),
        alert: count ? count + " " + alertLabel : "",
        active: !!screen && scr === screen,
        onClick: screen ? () => this.go(screen) : undefined,
      };
    });
    const alertTotal = modules.filter((m) => m.count).length;

    const authV = this.authVals();
    // Assessment plan of a course (Definições → Cursos, or the course page).
    const openTests = (course) =>
      course && this.setState({ planEdit: course.id });
    const planCourse = S.planEdit && D.courses.find((c) => c.id === S.planEdit);
    const planEditor = planCourse
      ? {
          course: planCourse.name,
          plan: planOf(planCourse),
          own: !!planCourse.assessment,
          canEdit: this.classPermissions().manage,
          graded: Object.keys(S.grades || {}).some((key) =>
            [...D.turmas, ...(D.pastTurmas || [])].some(
              (t) => t.course === planCourse.id && key.startsWith(t.id),
            ),
          ),
          onClose: () => this.setState({ planEdit: null }),
          onSave: (plan) => {
            const error = planError(plan);
            if (error) {
              this.say(error);
              return false;
            }
            planCourse.assessment = {
              types: plan.types.map((t) => ({
                id: t.id,
                name: t.name.trim(),
                count: t.count,
              })),
              exam: plan.exam,
              resit: plan.exam && plan.resit,
              examWeight: plan.exam ? plan.examWeight : DEFAULT_EXAM_WEIGHT,
            };
            delete planCourse.tests;
            this.setState({ planEdit: null });
            this.say("Plano de avaliação de " + planCourse.name + " guardado");
            return true;
          },
        }
      : null;
    // Courses screen and class dialogs: built only when the courses screen or a
    // class dialog (edit, detail, form) is open.
    const coursesVals =
      S.screen === "courses" || !!S.tEdit || !!S.tDetail || !!S.turmaOpen
        ? coursesView.call(this, {
            D,
            S,
            availableProfessors,
            curS,
            isProf,
            myT,
            openCatalog,
            openTests,
            perms: this.classPermissions(),
          })
        : null;
    // Student list: built only when the student list is open.
    const studentsVals =
      S.screen === "students"
        ? studentsView.call(this, {
            D,
            S,
            allTurmas,
            isProf,
            myIds,
            myT,
            visStu,
          })
        : null;
    // Expenses screen and expense dialogs: built only when the expenses screen
    // or an expense dialog is open.
    const expensesVals =
      S.screen === "expenses" ||
      !!S.expOpen ||
      !!S.xH ||
      !!S.xDet ||
      !!S.xPay ||
      !!S.xCan
        ? expensesView.call(this, {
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
          })
        : null;
    // Reports screen: built only when the reports screen is open. The payments
    // screen shows the same tabs.
    const reportsVals =
      S.screen === "reports"
        ? reportsView.call(this, {
            D,
            S,
            XC,
            XL,
            XMN,
            XMS,
            XR,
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
          })
        : S.screen === "payments"
          ? { repTabs: reportTabs.call(this, S) }
          : null;
    // Settings screen and administration dialogs: built only when the settings
    // screen or an administration dialog is open.
    const settingsVals =
      S.screen === "settings" ||
      !!S.inv ||
      !!S.uDet ||
      !!S.rmUser ||
      !!S.tAs ||
      !!S.catalogForm
        ? settingsView.call(this, {
            AD,
            D,
            LV,
            ME,
            MODS,
            S,
            USt,
            aBump,
            availableProfessors,
            curS,
            me,
            profT,
            rCol,
            roleOf,
            tn,
            tnBy,
            xfd,
          })
        : null;
    // Dashboard: built only when the dashboard is open or one of its receipts
    // is shown.
    const dashboardVals =
      S.screen === "dash" || S.rcpt != null
        ? dashboardView.call(this, {
            DB,
            LONG_MONTHS,
            S,
            TD,
            amountOf,
            dayLabel,
            fmt,
            monthLong,
            monthShort,
          })
        : null;
    // Payments screen and charge dialogs: built only when the payments screen,
    // a charge, the payment dialog or a charge receipt is open.
    const paymentsVals =
      S.screen === "payments" ||
      !!S.cView ||
      !!S.payModal ||
      (!!S.rcCh && S.screen !== "students")
        ? paymentsView.call(this, { D, MI, MN, S, fmt, meUser, tn })
        : null;
    // Student profile sheet and its dialogs: built only when the student sheet,
    // one of its dialogs or one of its receipts is open.
    const studentProfileVals =
      S.sheet === "student" ||
      !!S.act ||
      !!S.photoOpen ||
      !!S.editOpen ||
      !!S.docOpen ||
      !!S.profileReceipt ||
      (S.screen === "students" && !!S.rcCh)
        ? studentProfileView.call(this, { D, S, curTurmaIds, fmt, isProf, s })
        : null;

    // One receipt dialog for every place that opens one: the student's own
    // charge wins over a tuition charge, which wins over a dashboard payment.
    // The receipt of an enrolment just registered wins over all of them.
    const rcBase =
      this.enrolmentReceiptView() ??
      studentProfileVals?.rcProfile ??
      paymentsVals?.rcPay ??
      dashboardVals?.rcDash ??
      {};
    const rc = rcBase.rows ? this.receiptView(rcBase) : rcBase;
    this._rc = rcBase.rows ? rcBase : null;
    // Enrolment wizard: built only while it is open.
    const newStudentVals = S.newOpen
      ? newStudentView.call(this, { D, S, fmt, s })
      : null;
    const classUnused = (turma) =>
      !!turma &&
      !(+turma.n > 0) &&
      !D.students.some((st) => (st.turmas || []).includes(turma.id)) &&
      !Object.values(S.enr || {}).some(
        (list) =>
          Array.isArray(list) && list.some((entry) => entry?.id === turma.id),
      );
    return {
      ...newStudentVals,
      ...studentProfileVals,
      ...paymentsVals,
      ...dashboardVals,
      ...settingsVals,
      ...reportsVals,
      ...expensesVals,
      ...studentsVals,
      ...coursesVals,
      planEditor,
      ...authV,
      mobile,
      desktop: !mobile,
      asideDisplay: mobile ? "none" : "flex",
      asideW: S.collapsed ? "67px" : "224px",
      drawerBackdrop: mobile && S.drawer,
      expanded: ex,
      isCollapsed: !mobile && S.collapsed,
      toggleCollapse: () =>
        this.setState({ collapsed: !S.collapsed, userOpen: false }),
      navGroups,
      topNavGroups,
      navItems,
      modules,
      moduleCount: modules.filter((m) => !m.soon).length,
      alertTotal,
      homeActive: S.screen === "dash",
      goHome: () => this.go("dash"),
      modulesOpen: !!S.modulesOpen,
      toggleModules: () =>
        this.setState({
          modulesOpen: !S.modulesOpen,
          userOpen: false,
          newMenu: false,
        }),
      closeModules: () => this.setState({ modulesOpen: false }),
      canAdmin: !isProf,
      adminActive: scr === "settings",
      goAdmin: () => this.go("settings", { userOpen: false }),
      // Only users with more than one centre can switch.
      canSwitchCentre: tenants.length > 1,
      switchCentre: () =>
        tenants.length > 1 &&
        this.setState({ tenantOpen: true, userOpen: false, newMenu: false }),
      canPlatformAdmin: !!S.platformAdmin,
      goPlatformAdmin: () => {
        this.setState({ userOpen: false });
        this.props.navigate(ADMIN_PATH);
      },
      canCreate: !isProf,
      newMenuOpen: !!S.newMenu,
      toggleNewMenu: () =>
        this.setState({
          newMenu: !S.newMenu,
          userOpen: false,
          modulesOpen: false,
        }),
      closeNewMenu: () => this.setState({ newMenu: false }),
      mobileTabs,
      spotOpen: !!S.spot,
      spotKey: /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K",
      openSpot: () =>
        this.setState({ spot: true, sq: "", si: 0, drawer: false }),
      closeSpot: () => this.setState({ spot: false }),
      sq: S.sq || "",
      onSpotInput: (e) => this.setState({ sq: e.target.value, si: 0 }),
      onSpotKey: (e) => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          this.setState({ si: Math.min(si + 1, spotTotal - 1) });
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          this.setState({ si: Math.max(si - 1, 0) });
        } else if (e.key === "Enter") {
          if (spotSrc[si]) openStu(spotSrc[si]);
          else if (spotClassSrc[si - spotSrc.length])
            openClass(spotClassSrc[si - spotSrc.length]);
        }
      },
      spotRows,
      spotClassRows: spotClassSrc.map((t, k) => {
        const i = spotSrc.length + k;
        return {
          name: t.name,
          sub: [t.time, t.days, t.room, t.prof].filter(Boolean).join(" · "),
          bg: i === si ? "#F6F2F3" : "transparent",
          arrow: i === si ? "#8A8083" : "transparent",
          onClick: () => openClass(t),
          onHover: () => {
            if ((this.state.si || 0) !== i) this.setState({ si: i });
          },
        };
      }),
      spotQuick,
      spotHeading: spotQ
        ? spotSrc.length
          ? "Estudantes"
          : ""
        : "Registados recentemente",
      spotEmpty: !!spotQ && !spotTotal,
      spotActions: !spotQ,
      spotCount: spotQ
        ? spotTotal + " resultado" + (spotTotal === 1 ? "" : "s")
        : spotVis.length + " estudantes",
      closeTenant: () => this.setState({ tenantOpen: false }),
      openDrawer: () => this.setState({ drawer: true }),
      closeDrawer: () =>
        this.setState({ drawer: false, tenantOpen: false, userOpen: false }),
      tenant: tn,
      tenants,
      tenantOpen: S.tenantOpen,
      toggleTenant: () =>
        this.setState({
          tenantOpen: !S.tenantOpen,
          userOpen: false,
          drawer: false,
        }),
      goSettingsCentres: () => this.go("settings", { setTab: "centres" }),
      pfOpen: !!pfUser,
      pf,
      closePf: () => this.setState({ pfU: null, pfEd: null }),
      openMyProfile: () => {
        const u = this.aData().users.find((x) => x.name === me.name);
        this.setState({ userOpen: false, pfU: u ? u.id : null });
      },
      nav,
      me,
      userOpen: S.userOpen,
      toggleUser: () =>
        this.setState({
          userOpen: !S.userOpen,
          tenantOpen: false,
          newMenu: false,
          modulesOpen: false,
        }),
      isGestor: !isProf,
      title: T[0],
      subtitle: T[1],
      hasBack: S.screen === "student" || S.screen === "newStudent",
      newLabel: S.w < 1180 ? "Novo" : "Novo estudante",
      // The box shows every keystroke at once (qLive); the search itself (q:
      // filtering, URL and the list request) waits until typing pauses.
      q: S.qLive ?? S.q,
      onSearch: (e) => {
        const v = e.target.value;
        this.setState({ qLive: v });
        clearTimeout(this._qT);
        this._qT = setTimeout(
          () =>
            this.setState((st) => ({
              q: v,
              qLive: null,
              screen:
                st.screen === "students"
                  ? "students"
                  : v
                    ? "students"
                    : st.screen,
            })),
          SEARCH_DEBOUNCE_MS,
        );
      },
      goNew: () => this.openEnrolment(),
      closeNew: () => this.setState({ newOpen: false }),
      closeSheet: () => this.setState({ sheet: null }),
      goStudents: () => this.go("students"),
      goPayments: (e) => {
        e.preventDefault();
        this.go("payments");
      },
      goAttendance: (e) => {
        e.preventDefault();
        this.go("courses");
      },
      hdrStu: ["Geral", "Académico"].includes(grp[scr]),
      isDashG: S.screen === "dash" && !isProf,
      isDashP: S.screen === "dash" && isProf,
      dashboardLoading: !DB.kpis && !this._remote.dashboard?.error,
      dashboardError: this._remote.dashboard?.error,
      retryDashboard: () => {
        delete this._remote.dashboard.requested;
        this.setState((st) => ({ remoteV: (st.remoteV || 0) + 1 }));
      },
      isStudents: S.screen === "students",
      isStudent: S.sheet === "student",
      isNew: S.newOpen,
      isPayments: S.screen === "payments",
      isExpenses: S.screen === "expenses",
      isReports: S.screen === "reports",
      isSettings: S.screen === "settings",
      rc,
      rcOpen:
        !!rc.rows &&
        (S.rcpt != null || !!S.rcCh || !!S.profileReceipt || !!S.enrolReceipt),
      closeRc: () =>
        this.setState({
          rcpt: null,
          rcCh: null,
          profileReceipt: null,
          enrolReceipt: null,
        }),
      receiptDeliveryNote: this.receiptDeliveryNote(),
      stuStatus: S.stuFilter || "all",
      stuStatusBd: (S.stuFilter || "all") === "all" ? "transparent" : "#1F1A1C",
      onStuStatus: (e) => this.setState({ stuFilter: e.target.value }),
      onStuTurma: (e) => this.setState({ stuTurma: e.target.value }),
      clearStuFilters: () =>
        this.setState({
          stuTurma: "all",
          stuYear: "all",
          stuFrom: "",
          stuTo: "",
          stuFilter: "all",
        }),
      closePrDot: () => this.setState({ prDot: null }),
      tabResumo: S.tab === "resumo",
      tabPag: S.tab === "pagamentos" && !isProf,
      tabPres: S.tab === "presencas",
      tabAval: S.tab === "avaliacoes",
      tabDocs: S.tab === "documentos",
      openAddDoc: () =>
        this.setState({
          docOpen: { mode: "add" },
          dm: {
            type: "Certificado de habilitações",
            desc: "",
            cap: false,
            valid: "",
          },
        }),
      actOpen: !!S.act,
      closeAct: () => this.setState({ act: null }),
      onActReason: (e) => this.setState({ actReason: e.target.value }),
      actNote: S.actNote || "",
      onActNote: (e) => this.setState({ actNote: e.target.value }),
      photoOpen: !!S.photoOpen,
      openPhoto: () => this.setState({ photoOpen: true }),
      closePhoto: () => this.setState({ photoOpen: false }),
      pFlash: !!S.pflash,
      profileLoading: !!S.profileLoading,
      // First load of this student's remote data (photo, history, charges,
      // attendance, documents): the sheet shows placeholders instead of empty
      // states. Later reloads keep the current content and only show the bar.
      profilePending:
        !!this.props.authenticated &&
        !!this.props.centre &&
        (S.profileData?.key !== `${this.props.centre}:${s.id}` ||
          !S.profileData?.loaded),
      profileError: S.profileError || "",
      retryProfile: () => this.loadStudentProfile(true),
      profileImageBusy: !!S.profileImageBusy,
      uploadPhoto: () =>
        document.getElementById("student-profile-photo-file")?.click(),
      onProfilePhotoFile: (event) => this.captureProfileImage("photo", event),
      onProfileDocumentFile: (event) =>
        this.captureProfileImage("document", event),
      removePhoto: () => this.removeStudentPhoto(),
      editOpen: !!S.editOpen,
      closeEdit: () => this.setState({ editOpen: false }),
      docOpen: !!S.docOpen,
      closeDoc: () => this.setState({ docOpen: null }),
      docTitle: S.docOpen
        ? {
            add: "Adicionar documento",
            update: "Actualizar documento",
            upload: "Carregar documento",
          }[S.docOpen.mode]
        : "",
      docIsAdd: !!S.docOpen && S.docOpen.mode === "add",
      docIsEdit: !!S.docOpen && S.docOpen.mode !== "add",
      docTypeOpts: [
        "Certificado de habilitações",
        "Declaração escolar",
        "Atestado médico",
        "Comprovativo de residência",
        "BI · frente",
        "BI · verso",
        "Outro",
      ],
      onDmType: (e) => {
        const v = e.target.value;
        this.setState((st) => ({ dm: { ...st.dm, type: v } }));
      },
      onDmDesc: (e) => {
        const v = e.target.value;
        this.setState((st) => ({ dm: { ...st.dm, desc: v } }));
      },
      onDmValid: (e) => {
        const v = e.target.value;
        this.setState((st) => ({ dm: { ...st.dm, valid: v } }));
      },
      dmCamera: () =>
        document.getElementById("student-profile-document-camera")?.click(),
      dmFile: () =>
        document.getElementById("student-profile-document-file")?.click(),
      dmRedo: () =>
        this.setState((st) => ({ dm: { ...st.dm, cap: false, image: "" } })),
      ocrScanning: S.ocr === 1,
      ocrDone: S.ocr === 2,
      ocrFailed: S.ocr === 3,
      ocrErr: S.ocrErr || "",
      ocrPctL: S.ocrPct + "%",
      ocrLine: S.ocrPct + "%",
      retryScan: () => this.scanDocument(),
      onPhotoFile: (e) => this.captureImage("photo", e),
      clearNewPhoto: () =>
        this.setState((st) => ({
          photo: null,
          docs: { ...st.docs, foto: false },
        })),
      newEnrolmentFee: fmt(this.enrolmentFee()),
      // Enrolment wizard (see the step definitions above).
      wzExisting: wzMode === "existing",
      wzClassOnly,
      // A class enrolment from the profile has a fixed student and no year.
      wzModes: (wzClassOnly
        ? []
        : [
            ["new", "Novo estudante", "person_add"],
            ["existing", "Estudante existente", "how_to_reg"],
          ].map(([id, label, icon]) => ({
            id,
            label,
            icon,
            on: wzMode === id,
            pick: () => {
              if (wzMode === id) return;
              this.setState((st) => ({
                wzMode: id,
                wz: 0,
                wzDir: "wzNext",
                renewSid: null,
                renewQ: "",
                ed: null,
                newTurma: id === "existing" ? "" : st.newTurma,
              }));
            },
          }))) as any[],
      wzYear,
      wzYearChoice: !wzClassOnly && wzYearOpts.years.length > 1,
      wzYears: wzYearOpts.years.map((y) => ({
        label: String(y),
        sub:
          y === wzYearOpts.preferred && wzYearOpts.years.length > 1
            ? "Próximo ano lectivo"
            : "Ano em curso",
        on: y === wzYear,
        // A student is never enrolled twice for the same year.
        taken: !!wzStudent && isEnrolledFor(wzStudent, y),
        pick: () =>
          this.setState((st) => {
            const cur = D.students.find((x) => x.id === st.renewSid);
            return {
              enrolYear: y,
              // A student already enrolled for the new year is unselected.
              renewSid: cur && isEnrolledFor(cur, y) ? null : st.renewSid,
            };
          }),
      })),
      wzYearNote: wzClassOnly
        ? "Cada mês em que a turma decorre gera uma mensalidade. No passo seguinte escolhe as mensalidades a pagar já com a inscrição."
        : "Cada mês em que a turma decorre gera uma mensalidade. No passo seguinte escolhe as mensalidades a pagar já com a matrícula.",
      wzStudentName: wzStudent ? wzStudent.name : "",
      renewQ: S.renewQ || "",
      onRenewQ: (e) => this.setState({ renewQ: e.target.value }),
      renewList,
      renewEmpty: renewList.length === 0,
      renewPendingL:
        renewPending === 1
          ? "1 estudante por matricular em " + wzYear
          : renewPending + " estudantes por matricular em " + wzYear,
      wz0: wzKey === "doc",
      wz1: wzKey === "personal",
      wz2: wzKey === "contact",
      wz3: wzKey === "class",
      wz4: wzKey === "review",
      wzPick: wzKey === "student",
      wzSteps,
      wzReview,
      wzAnim: S.wzDir || "wzNext",
      wzName: WZ[wz],
      wzTitle: wzClassOnly
        ? "Nova inscrição" + (wzStudent ? " · " + wzStudent.name : "")
        : wzMode === "existing"
          ? wzStudent
            ? "Matrícula " + wzYear + " · " + wzStudent.name
            : "Matrícula " + wzYear
          : "Nova matrícula " + wzYear,
      wzCounter: "Passo " + (wz + 1) + " de " + WZ.length,
      wzBackLabel: wz === 0 ? "Cancelar" : "Voltar",
      wzBackIcon: wz === 0 ? "close" : "arrow_back",
      wzBack: () =>
        wz === 0 ? this.setState({ newOpen: false }) : toStep(wz - 1),
      wzNextLabel:
        wzKey === "review"
          ? wzClassOnly
            ? "Confirmar inscrição"
            : wzMode === "existing"
              ? "Confirmar matrícula"
              : "Matricular estudante"
          : wzKey === "doc" && !Object.keys(S.cap || {}).length
            ? "Continuar sem documento"
            : wzKey === "doc" && !S.docs.foto
              ? "Continuar sem fotografia"
              : wzKey === "class" && !wzTurma && !wzClassOnly
                ? wzMode === "existing"
                  ? "Manter turmas"
                  : "Saltar"
                : "Continuar",
      wzNextIcon: wzKey === "review" ? "check" : "arrow_forward",
      wzNext: () => {
        if (
          wzKey === "personal" &&
          (!(S.form || {}).first || !(S.form || {}).last)
        ) {
          this.say("Preencha pelo menos o nome e o apelido");
          return;
        }
        if (wzKey === "personal" && this.duplicateStudent(S.form || {})) {
          this.say(
            this.duplicateMessage(this.duplicateStudent(S.form || {}), wzYear),
          );
          return;
        }
        if (wzKey === "contact" && guardianError(S.form || {})) {
          this.say(guardianError(S.form || {}));
          return;
        }
        if (wzKey === "student" && !wzStudent) {
          this.say("Seleccione o estudante a matricular");
          return;
        }
        if (wzKey === "class" && wzClassOnly && !wzTurma) {
          this.say("Seleccione a turma em que o estudante vai ser inscrito");
          return;
        }
        if (wzKey === "review") {
          if (wzClassOnly) this.enrolInClass();
          else if (wzMode === "existing") this.renewEnrolment();
          else this.registerStudent();
          return;
        }
        toStep(wz + 1);
      },
      registerStudent: () => {
        this.registerStudent();
      },
      // Live camera capture of a document side or of the student's photo.
      camOpen: !!S.camOpen,
      camTarget: S.camOpen?.target || "",
      camPhoto: S.camOpen?.target === "photo",
      camTitle:
        S.camOpen?.target === "photo"
          ? "Fotografia do estudante"
          : S.camOpen?.target === "back"
            ? "Verso do documento"
            : documentSides(S.docType || "bi").length > 1
              ? "Frente do documento"
              : "Documento",
      openCam: (target) => this.setState({ camOpen: { target } }),
      closeCam: () => this.setState({ camOpen: null }),
      onCamFile: (file) => {
        const target = S.camOpen?.target;
        this.setState({ camOpen: null });
        if (target) this.captureImage(target, { target: { files: [file] } });
      },
      tEditOpen: !!S.tEdit,
      closeTEdit: () => this.setState({ tEdit: null, tEditFor: null }),
      backCourses: () => this.setState({ courseSel: null }),
      onTfFrom: (e) => {
        const v = e.target.value;
        this.setState((st) => ({
          tfFrom: v,
          tfTo:
            v !== "all" && st.tfTo && st.tfTo !== "all" && +st.tfTo < +v
              ? v
              : st.tfTo,
        }));
      },
      onTfTo: (e) => {
        const v = e.target.value;
        this.setState((st) => ({
          tfTo: v,
          tfFrom:
            v !== "all" && st.tfFrom && st.tfFrom !== "all" && +st.tfFrom > +v
              ? v
              : st.tfFrom,
        }));
      },
      tCancelOpen: !!S.tCancel,
      tcName: S.tCancel
        ? ((t) => t.name + " · " + t.days + " · " + t.time.slice(0, 5))(
            D.turmas.find((t) => t.id === S.tCancel),
          )
        : "",
      tcDeletes: classUnused(D.turmas.find((t) => t.id === S.tCancel)),
      closeTCancel: () => this.setState({ tCancel: null }),
      confirmTCancel: () => {
        const id = S.tCancel;
        const turma = D.turmas.find((t) => t.id === id);
        if (!turma) {
          this.setState({ tCancel: null });
          return;
        }
        if (classUnused(turma)) {
          D.turmas.splice(D.turmas.indexOf(turma), 1);
          this.setState((st) => {
            const { [id]: _removed, ...cancelledT } = st.cancelledT || {};
            return {
              cancelledT,
              tCancel: null,
              tDetail: st.tDetail === id ? null : st.tDetail,
            };
          });
          this.say("Turma sem inscritos eliminada · horário libertado");
          return;
        }
        this.setState((st) => ({
          cancelledT: { ...st.cancelledT, [id]: true },
          tCancel: null,
        }));
        this.say("Turma anulada · horário libertado");
      },
      closeTd: () => this.setState({ tDetail: null, tdRoster: null }),
      clearTf: () =>
        this.setState({
          tfSt: "all",
          tfFrom: "all",
          tfTo: "all",
          tfOwn: false,
        }),
      turmasTitle: isProf ? "Turmas atribuídas" : "Todas as turmas",
      turmaOpen: S.turmaOpen && S.turmaForm?.centre === curS,
      turmaForm: S.turmaForm || {},
      turmaTitle: S.turmaForm?.id ? "Editar turma" : "Nova turma",
      turmaSaveL: S.turmaForm?.id ? "Guardar alterações" : "Criar turma",
      turmaCourseLocked:
        !!S.turmaForm?.id &&
        D.students.some((x) => x.turmas.includes(S.turmaForm.id)),
      onTurmaField: (field) => (event) =>
        this.setState((state) => {
          const form = { ...state.turmaForm, [field]: event.target.value };
          // The end date follows the course duration until it is set by hand.
          if (field === "sd" || field === "course") {
            const months = this.course(form.course)?.months;
            const end = months && form.sd ? periodEnd(form.sd, months) : "";
            if (end && (!form.ed || form.edAuto)) {
              form.ed = end;
              form.edAuto = true;
            }
          } else if (field === "ed") form.edAuto = false;
          return { turmaForm: form };
        }),
      closeTurma: () => this.setState({ turmaOpen: false, turmaForm: null }),
      turmaRecMonths: ((months) =>
        months
          ? "Duração recomendada pelo curso: " +
            months +
            (months === 1 ? " mês" : " meses")
          : "")(this.course(S.turmaForm?.course)?.months),
      dayChips,
      courseOpts: D.courses.map((course) => ({
        id: course.id,
        name: course.name,
      })),
      roomOpts: D.rooms || [],
      profOpts: ((turma) =>
        turma?.profId &&
        !availableProfessors.some((user) => user.id === turma.profId)
          ? [
              ...availableProfessors,
              { id: turma.profId, name: turma.prof, email: "—" },
            ]
          : availableProfessors)(
        S.turmaForm?.id && D.turmas.find((t) => t.id === S.turmaForm.id),
      ),
      closeAttReport: () => this.setState({ attRep: null }),
      openClassReport: () => this.setState({ attRep: { kind: "class" } }),
      openStudentReport: (id) =>
        this.setState({ attRep: { kind: "student", id } }),
      onAttDate: (event) =>
        isIsoDate(event.target.value) &&
        this.setState({ attDate: event.target.value }),
      pqV: S.pq,
      pCourseV: S.pCourse,
      payCourseOpts: D.courses.map((c) => ({ id: c.id, label: c.name })),
      pCourseBd: S.pCourse === "all" ? "#E3DCDE" : "#1F1A1C",
      onPFrom: (e) => {
        const v = String(e.target.value);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
        this.setState((st) => ({
          pFrom: v,
          pTo: st.pTo < v ? v : st.pTo,
          pPage: 0,
        }));
      },
      onPTo: (e) => {
        const v = String(e.target.value);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
        this.setState((st) => ({
          pTo: v,
          pFrom: st.pFrom > v ? v : st.pFrom,
          pPage: 0,
        }));
      },
      onPq: (e) => this.setState({ pq: e.target.value, pPage: 0 }),
      clearPq: () => this.setState({ pq: "", pPage: 0 }),
      pqHas: !!S.pq,
      onPCourse: (e) => this.setState({ pCourse: e.target.value, pPage: 0 }),
      onPSize: (e) => this.setState({ pSize: +e.target.value, pPage: 0 }),
      payHasFilter: !!S.pq || S.pCourse !== "all",
      clearPayFilters: () =>
        this.setState({ pq: "", pCourse: "all", pPage: 0 }),
      closeCv: () => this.setState({ cView: null }),
      payOpen: !!S.payModal,
      closePay: () => this.setState({ payModal: null, pd: null }),
      xToday: () => this.setState({ xMonth: currentMonth(), xMonthTo: "" }),
      goRec: () => this.setState({ xTab: "rec" }),
      goRep: () => this.go("reports", { repTab: "desp" }),
      toggleAllCats: () => this.setState((s) => ({ xAllCats: !s.xAllCats })),
      xqV: S.xq || "",
      onXq: (e) =>
        this.setState((s) => ({
          xq: e.target.value,
          pgs: { ...s.pgs, xl: { ...((s.pgs || {}).xl || {}), p: 0 } },
        })),
      xqHas: !!S.xq,
      clearXq: () => this.setState({ xq: "" }),
      xCatOpts: XCATS.map((c) => ({ id: c.id, label: c.label })),
      xFOpen: !!S.xFOpen,
      toggleXF: () => this.setState((s) => ({ xFOpen: !s.xFOpen })),
      clearXF: () => this.setState({ xF: {}, xq: "" }),
      xRecTot: fmt(xSum(XR.filter((r) => r.active))),
      xRecN:
        XR.filter((r) => r.active).length +
        " activas" +
        (XR.some((r) => !r.active)
          ? " · " + XR.filter((r) => !r.active).length + " pausadas"
          : ""),
      onXRCat: (e) => this.setState({ xRCat: e.target.value }),
      xhOpen: !!S.xH,
      closeXH: () => this.setState({ xH: null }),
      closeXD: () => this.setState({ xDet: null }),
      closeXP: () => this.setState({ xPay: null }),
      xcReasons: [
        "Serviço não prestado",
        "Registo duplicado",
        "Valor incorrecto",
        "Fornecedor cancelou",
        "Despesa adiada",
        "Outro",
      ],
      onXcReason: (ev) => {
        const v = ev.target.value;
        this.setState((s) => ({ xCan: { ...s.xCan, reason: v } }));
      },
      onXcNote: (ev) => {
        const v = ev.target.value;
        this.setState((s) => ({ xCan: { ...s.xCan, note: v } }));
      },
      closeXC: () => this.setState({ xCan: null }),
      expOpen: S.expOpen,
      openExp: () => this.setState({ expOpen: true, xn: XN0 }),
      newExpense: () =>
        this.go("expenses", { newMenu: false, expOpen: true, xn: XN0 }),
      newClass: () =>
        this.go("courses", {
          newMenu: false,
          turmaOpen: true,
          turmaForm: null,
        }),
      openExpRec: () =>
        this.setState({
          expOpen: true,
          xn: { ...XN0, rec: true, state: "due", cat: "net" },
        }),
      closeExp: () => this.setState({ expOpen: false }),
      xCatOpts2: XCATS.map((c) => ({ id: c.id, label: c.label })),
      repRangeOpen: !!S.repRangeOpen,
      closeRepRange: () => this.setState({ repRangeOpen: false }),
      onRepDraft: (field) => (event) =>
        this.setState((st) => ({
          repDraft: { ...(st.repDraft || {}), [field]: event.target.value },
        })),
      curCity: tn.city,
      curSlug: curS,
      sUqV: S.sUq || "",
      onSUq: (e) => this.setState({ sUq: e.target.value }),
      onSUr: (e) => this.setState({ sUr: e.target.value }),
      onSUc: (e) => this.setState({ sUc: e.target.value }),
      roleOpts: AD.roles.map((r) => ({ id: r.id, name: r.name })),
      ivOpen: !!S.inv,
      closeInv: () => this.setState({ inv: null }),
      closeUd: () => this.setState({ uDet: null }),
      taOpen: !!S.tAs,
      closeTa: () => this.setState({ tAs: null }),
      catalogCourses: D.courses.map((course) => ({
        id: course.id,
        name: course.name,
        detail: [
          fmt(course.price || 0) + "/mês",
          course.months
            ? course.months +
              (course.months === 1 ? " mês" : " meses") +
              " (recomendado)"
            : course.dur || "",
          course.levels,
        ]
          .filter(Boolean)
          .join(" · "),
        tests: planSummary(planOf(course)),
        configureTests: () => openTests(course),
        canDelete: ![...D.turmas, ...(D.pastTurmas || [])].some(
          (turma) => turma.course === course.id,
        ),
      })),
      catalogRooms: (D.rooms || []).map((room) => ({
        id: room.id,
        name: room.name,
        capacity: room.capacity,
      })),
      catalogCentre: tn.city || tn.name,
      addCourse: () => openCatalog("course"),
      addRoom: () => openCatalog("room"),
      editCatalogCourse: (id) => openCatalog("course", id),
      editCatalogRoom: (id) => openCatalog("room", id),
      deleteCatalogCourse: (id) => {
        if (
          [...D.turmas, ...(D.pastTurmas || [])].some(
            (turma) => turma.course === id,
          )
        ) {
          this.say("Não é possível eliminar um curso com turmas");
          return;
        }
        const course = D.courses.find((item) => item.id === id);
        if (!course || !window.confirm(`Eliminar o curso ${course.name}?`))
          return;
        D.courses.splice(D.courses.indexOf(course), 1);
        this.setState({ courseSel: S.courseSel === id ? null : S.courseSel });
        aBump("Curso eliminado");
      },
      onCatalogField: (field) => (event) =>
        this.setState((state) => ({
          catalogForm: { ...state.catalogForm, [field]: event.target.value },
        })),
      closeCatalog: () => this.setState({ catalogForm: null }),
      hasToast: !!S.toast,
      toast: S.toast,
    };
  }
}

/** "01/12/2026, 10:30" from an ISO instant (or the text as it is). */
function sentLabel(at: string | undefined) {
  if (!at) return "";
  const time = Date.parse(at);
  return Number.isNaN(time)
    ? at
    : new Date(time).toLocaleString("pt-PT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}
