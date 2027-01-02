import assert from "node:assert/strict";
import { test } from "node:test";
import { INSTALL_SNOOZE_MS, isIos, isSnoozed, snooze } from "./install.ts";

test("declining the installation keeps the prompt away for two weeks", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
  const now = Date.UTC(2026, 11, 29);
  assert.equal(isSnoozed(now, storage), false);
  snooze(now, storage);
  assert.equal(isSnoozed(now + 1000, storage), true);
  assert.equal(isSnoozed(now + INSTALL_SNOOZE_MS, storage), false);
  // Without storage (private browsing) the prompt simply shows again.
  assert.equal(isSnoozed(now, undefined), false);
});

test("iPhones and iPads get instructions, Macs do not", () => {
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15";
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)";
  assert.equal(isIos({ userAgent: iphone, maxTouchPoints: 5 }), true);
  assert.equal(isIos({ userAgent: mac, maxTouchPoints: 5 }), true);
  assert.equal(isIos({ userAgent: mac, maxTouchPoints: 0 }), false);
});
