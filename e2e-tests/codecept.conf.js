import { setHeadlessWhen } from "@codeceptjs/configure";
import { MOCK_URL, startServers, stopServers } from "./support/servers.js";

setHeadlessWhen(process.env.HEADLESS !== "false");

/** @type {CodeceptJS.MainConfig} */
export const config = {
  name: "omniscience-management-e2e",
  output: "./output",
  helpers: {
    Playwright: {
      url: MOCK_URL,
      browser: process.env.BROWSER || "chromium",
      show: process.env.HEADLESS === "false",
      restart: "context",
      windowSize: "1440x900",
      locale: "pt-PT",
      timezoneId: "Africa/Maputo",
      waitForNavigation: "load",
      waitForTimeout: 10_000,
      timeout: 15_000,
      video: process.env.E2E_VIDEO === "true",
      trace: process.env.E2E_TRACE === "true",
      keepTraceForPassedTests: false,
      keepVideoForPassedTests: false,
    },
    UiHelper: {
      require: "./support/UiHelper.js",
    },
  },
  include: {
    I: "./steps_file.js",
    loginPage: "./pages/LoginPage.js",
    shell: "./pages/AppShell.js",
    studentsPage: "./pages/StudentsPage.js",
    enrolmentWizard: "./pages/EnrolmentWizard.js",
    attendancePage: "./pages/AttendancePage.js",
    gradesPage: "./pages/GradesPage.js",
    paymentsPage: "./pages/PaymentsPage.js",
    expensesPage: "./pages/ExpensesPage.js",
    searchPalette: "./pages/SearchPalette.js",
    settingsPage: "./pages/SettingsPage.js",
    coursesPage: "./pages/CoursesPage.js",
  },
  gherkin: {
    features: "./features/**/*.feature",
    steps: [
      "./step_definitions/common.steps.js",
      "./step_definitions/auth.steps.js",
      "./step_definitions/students.steps.js",
      "./step_definitions/operations.steps.js",
      "./step_definitions/resilience.steps.js",
      "./step_definitions/flows.steps.js",
    ],
  },
  plugins: {
    screenshot: { enabled: true },
    retryFailedStep: { enabled: true, retries: 2 },
  },
  async bootstrap() {
    await startServers();
  },
  async teardown() {
    await stopServers();
  },
};
