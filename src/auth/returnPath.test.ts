import assert from "node:assert/strict";
import { test } from "node:test";
import { leaveForSignIn, takeReturnPath } from "./returnPath.ts";

function fakeStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
}

test("the sign-in returns to the bare address and then to the page left", () => {
  const storage = fakeStorage();
  const page = { origin: "http://localhost:5173", pathname: "/administrator" };
  // Exactly as listed in the project's redirect URLs: no path, no final slash.
  assert.equal(leaveForSignIn(page, storage), "http://localhost:5173");
  assert.equal(takeReturnPath(storage), "/administrator");
  assert.equal(takeReturnPath(storage), "/");
});

test("only a path of the app is accepted as the page to return to", () => {
  const storage = fakeStorage();
  for (const pathname of ["//example.com", "https://example.com", ""]) {
    leaveForSignIn({ origin: "http://localhost:5173", pathname }, storage);
    assert.equal(takeReturnPath(storage), "/");
  }
});
