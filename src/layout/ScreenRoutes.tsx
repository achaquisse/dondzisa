import { lazy } from "react";
import type { ComponentType } from "react";
import { Route, Routes, Navigate } from "react-router-dom";
import { authPaths } from "../router/paths.ts";

type PageProps = { v: any };

function lazyPage<K extends string>(
  load: () => Promise<Record<K, ComponentType<PageProps>>>,
  name: K,
) {
  return lazy(() => load().then((module) => ({ default: module[name] })));
}

const DashboardPage = lazyPage(
  () => import("../pages/DashboardPage.tsx"),
  "DashboardPage",
);
const StudentsPage = lazyPage(
  () => import("../pages/StudentsPage.tsx"),
  "StudentsPage",
);
const CoursesPage = lazyPage(
  () => import("../pages/CoursesPage.tsx"),
  "CoursesPage",
);
const AttendancePage = lazyPage(
  () => import("../pages/AttendancePage.tsx"),
  "AttendancePage",
);
const GradesPage = lazyPage(
  () => import("../pages/GradesPage.tsx"),
  "GradesPage",
);
const PaymentsPage = lazyPage(
  () => import("../pages/PaymentsPage.tsx"),
  "PaymentsPage",
);
const ExpensesPage = lazyPage(
  () => import("../pages/ExpensesPage.tsx"),
  "ExpensesPage",
);
const ReportsPage = lazyPage(
  () => import("../pages/ReportsPage.tsx"),
  "ReportsPage",
);
const SettingsPage = lazyPage(
  () => import("../pages/SettingsPage.tsx"),
  "SettingsPage",
);

const routes: [path: string, Page: ComponentType<PageProps>][] = [
  ["/dashboard", DashboardPage],
  ["/students", StudentsPage],
  ["/students/new", StudentsPage],
  ["/students/:studentId", StudentsPage],
  ["/courses", CoursesPage],
  ["/courses/:courseId", CoursesPage],
  ["/courses/classes/:classId", CoursesPage],
  ["/attendance", AttendancePage],
  ["/attendance/:classId", AttendancePage],
  ["/grades", GradesPage],
  ["/grades/:classId", GradesPage],
  ["/payments", PaymentsPage],
  ["/expenses", ExpensesPage],
  ["/reports", ReportsPage],
  ["/reports/:reportTab", ReportsPage],
  ["/settings", SettingsPage],
  ["/settings/:settingsTab", SettingsPage],
];

export function ScreenRoutes({ v }: PageProps) {
  return (
    <Routes>
      {routes.map(([path, Page]) => (
        <Route key={path} path={path} element={<Page v={v} />} />
      ))}
      {Object.values(authPaths).map((path) => (
        <Route key={path} path={path} element={null} />
      ))}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
