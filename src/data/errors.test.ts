import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { ApiError } from "./api.ts";
import { errorCause, logError } from "./errors.ts";
import translations from "../locales/pt-MZ.json" with { type: "json" };

afterEach(() => mock.restoreAll());

test("a sign-in refused by Google names the setting to check", () => {
  // As Supabase Auth reports it on the return to the app.
  const error = Object.assign(
    new Error("Unable to exchange external code: 4/0A"),
    { details: { error: "server_error", code: "unexpected_failure" } },
  );
  const cause = errorCause(error);
  assert.match(cause.reason, /segredo do cliente Google/);
  assert.equal(
    cause.detail,
    "Unable to exchange external code: 4/0A (unexpected_failure · server_error)",
  );
});

test("known codes are explained and the others keep the original message", () => {
  const problem = (code: string, status: number) =>
    new ApiError("Original message", status, { code, status });
  for (const [code, reason] of [
    ["access_denied", /cancelado/],
    ["pkce_code_verifier_not_found", /noutro navegador/],
    ["PGRST202", /migrações pendentes/],
    ["ERR_NETWORK", /não respondeu/],
    ["P0001", /^$/],
  ] as const) {
    const cause = errorCause(problem(code, 404));
    assert.match(cause.reason, reason, code);
    assert.equal(cause.detail, `Original message (${code} · HTTP 404)`);
    if (cause.reason) assert.ok(cause.reason in translations, cause.reason);
  }
  assert.deepEqual(errorCause("plain text"), {
    reason: "",
    detail: "plain text",
  });
});

test("an error is logged once, with what was being done, its codes and hint", () => {
  const lines: unknown[][] = [];
  mock.method(console, "error", (...line: unknown[]) => lines.push(line));
  const error = new ApiError("No function", 404, {
    code: "PGRST202",
    status: 404,
    hint: "Reload the schema.",
  });
  logError("GET /users/self", error);
  logError("Signing in", error);
  assert.deepEqual(lines, [
    [
      "[Dondzisa] GET /users/self: No function (PGRST202 · HTTP 404) Hint: Reload the schema.",
      error,
    ],
  ]);
});
