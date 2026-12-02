import assert from "node:assert/strict";
import { test } from "node:test";
import {
  adminTabFromPath,
  authFromPath,
  authPaths,
  canAccessScreen,
  isAdminPath,
  screenFromPath,
  screenPaths,
} from "./paths.ts";

test("every app path resolves to its screen", () => {
  for (const [screen, path] of Object.entries(screenPaths)) {
    assert.equal(screenFromPath(path), screen);
  }
  assert.equal(screenFromPath("/unknown"), undefined);
  for (const [path, screen] of [
    ["/students/new", "students"],
    ["/students/s1", "students"],
    ["/courses/c1", "courses"],
    ["/courses/classes/t1", "courses"],
    // Older attendance and grades links open the class.
    ["/attendance", "courses"],
    ["/attendance/t1", "courses"],
    ["/grades/t1", "courses"],
    ["/reports/acad", "reports"],
    ["/settings/roles", "settings"],
  ])
    assert.equal(screenFromPath(path), screen);
  assert.equal(screenFromPath("/students/s1/unknown"), undefined);
});

test("every authentication path resolves to its view", () => {
  for (const [auth, path] of Object.entries(authPaths)) {
    assert.equal(authFromPath(path), auth);
  }
  assert.equal(authFromPath("/convite/i123"), "login");
  assert.equal(authFromPath("/convite/"), undefined);
  assert.equal(authFromPath("/dashboard"), undefined);
});

test("professors cannot access finance or administration screens", () => {
  for (const screen of Object.keys(screenPaths)) {
    assert.equal(canAccessScreen(screen, "gestor"), true);
    assert.equal(
      canAccessScreen(screen, "prof"),
      !["payments", "expenses", "reports", "settings"].includes(screen),
    );
  }
});

test("the administration area lives under /administrator, outside the app screens", () => {
  assert.equal(adminTabFromPath("/administrator"), "centres");
  assert.equal(adminTabFromPath("/administrator/audit"), "audit");
  assert.equal(adminTabFromPath("/administrator/sign-ins"), "sign-ins");
  assert.equal(adminTabFromPath("/administrator/unknown"), null);
  assert.equal(adminTabFromPath("/administratorx"), null);
  assert.equal(isAdminPath("/administrator/audit"), true);
  assert.equal(isAdminPath("/settings"), false);
  assert.equal(screenFromPath("/administrator"), undefined);
  assert.equal(authFromPath("/administrator"), undefined);
});
