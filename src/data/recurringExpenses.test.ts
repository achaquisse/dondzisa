import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createMockCredential } from "../auth/googleIdentity.ts";
import { createMockServer } from "./mockServer.ts";
import { assemble, diffManagementData } from "./resources.ts";
import type { WireItem } from "./resources.ts";
import { createSupabaseServer } from "./supabase/server.ts";
import { DEMO_TODAY, fixToday } from "./today.ts";

const CENTRE = "omniscience-matola";

beforeEach(() => fixToday(DEMO_TODAY));
afterEach(() => fixToday(DEMO_TODAY));

/** The demonstration API as one user sees it. */
function demo() {
  const server = createMockServer();
  const call = (
    method: string,
    path: string,
    body?: unknown,
    email = "americo@omniscience.co.mz",
  ) => {
    const response = server.handle({
      method,
      url: `/api/centres/${CENTRE}/${path}`,
      headers: {
        Authorization: `Bearer ${createMockCredential({ sub: email, email, name: "Teste" })}`,
      },
      body: body === undefined ? null : JSON.stringify(body),
    });
    assert.ok(response.status < 300, JSON.stringify(response.body));
    return response.body as any;
  };
  const register = (day: number, due: string | null, active = true) => {
    const fields = {
      title: "Renda da sala",
      category: "ren",
      supplier: "Imobiliária",
      amount: { amount: 15000, currency: "MZN" },
    };
    const recurring = call("POST", "recurring-expenses", {
      ...fields,
      day_of_month: day,
      payment_method: "Transferência",
      variable_amount: false,
      start_month: 8,
      active,
    }) as WireItem;
    if (due)
      call("POST", "expenses", {
        ...fields,
        due_date: due,
        paid_date: due,
        payment_method: "Transferência",
        reference: "",
        recurring_expense_id: recurring.id,
        status: "paid",
        reason: "",
        note: "",
        notes: "",
        documents: [],
      });
    return recurring;
  };
  const of = (id: string, email?: string) =>
    (
      call(
        "GET",
        `expenses?limit=100&recurring_expense_id=${id}&sort=reference_date`,
        undefined,
        email,
      ).items as WireItem[]
    ).map((item) => `${item.due_date} ${item.status}`);
  return { call, register, of };
}

test("a recurring expense is registered every month since it started", () => {
  const { register, of, call } = demo();
  const rent = register(5, "2026-08-05");
  const expected = ["2026-08-05 paid", "2026-09-05 expected"];
  assert.deepEqual(of(rent.id), [...expected, "2026-10-05 expected"]);
  // Reading again adds nothing; the next month adds one.
  assert.equal(of(rent.id).length, 3);
  fixToday("2026-11-02");
  assert.deepEqual(of(rent.id).slice(2), [
    "2026-10-05 expected",
    "2026-11-05 expected",
  ]);
  const made = call(
    "GET",
    `expenses?recurring_expense_id=${rent.id}&status=expected`,
  ).items[0];
  assert.equal(made.title, "Renda da sala");
  assert.deepEqual(made.amount, { amount: 15000, currency: "MZN" });
  assert.equal(made.paid_date, null);
});

test("the demonstration data already has its recurring expenses", () => {
  const { call } = demo();
  assert.equal(call("GET", "expenses?limit=1").total, 154);
});

test("day 31 is the last day of shorter months, and a year is the most", () => {
  const { register, of } = demo();
  fixToday("2027-03-10");
  const rent = register(31, "2025-01-31");
  const days = of(rent.id).map((item) => item.slice(0, 10));
  assert.equal(days.length, 13);
  assert.deepEqual(days.slice(0, 2), ["2025-01-31", "2026-04-30"]);
  assert.deepEqual(days.slice(-2), ["2027-02-28", "2027-03-31"]);
});

test("a cancelled month is not registered again", () => {
  const { register, of, call } = demo();
  const rent = register(5, "2026-09-05");
  const [made] = call(
    "GET",
    `expenses?recurring_expense_id=${rent.id}&status=expected`,
  ).items;
  call("PUT", `expenses/${made.id}`, { ...made, status: "cancel" });
  assert.deepEqual(of(rent.id), ["2026-09-05 paid", "2026-10-05 cancel"]);
});

test("a paused one skips its months; resumed, it starts again that month", () => {
  const { register, of, call } = demo();
  const rent = register(5, "2026-10-01");
  assert.equal(of(rent.id).length, 1);
  call("PUT", `recurring-expenses/${rent.id}`, { ...rent, active: false });
  fixToday("2027-01-02");
  assert.equal(of(rent.id).length, 1);
  call("PUT", `recurring-expenses/${rent.id}`, { ...rent, active: true });
  assert.deepEqual(of(rent.id), ["2026-10-01 paid", "2027-01-05 expected"]);
});

test("it waits for the first expense, and for who registers expenses", () => {
  const { register, of } = demo();
  const late = register(5, null);
  assert.deepEqual(of(late.id), []);
  const rent = register(5, "2026-09-05");
  assert.equal(of(rent.id, "valter@omniscience.co.mz").length, 1);
  assert.equal(of(rent.id).length, 2);
});

test("a recurring expense is saved before the expense that names it", () => {
  const before = assemble({});
  const local = { cat: "ren", title: "Renda", supplier: "", amt: 10 };
  const operations = diffManagementData(
    before,
    {
      finance: {
        L: [{ ...local, id: "n1", due: "2026-10-01", recId: "r17", docs: [] }],
        R: [{ ...local, id: "r17", day: 5, active: true }],
      } as unknown as (typeof before)["finance"],
    },
    CENTRE,
  );
  assert.deepEqual(
    operations.map((item) => "localId" in item && item.localId),
    ["r17", "n1"],
  );
});

// --------------------------------------------------------------------------
// The adapter over Supabase
// --------------------------------------------------------------------------

/** A Supabase client that has no rows and notes what it is asked. */
function supabase(role: string, answer: () => { error: unknown }) {
  const log: string[] = [];
  const rows = { data: [], error: null, status: 200, count: 0 };
  const query = (table: string) => {
    const chain: any = new Proxy(
      {},
      {
        get: (_, name) =>
          name === "then"
            ? (done: (value: unknown) => void) => {
                log.push(table);
                done(
                  table === "recurring_expenses!"
                    ? { ...rows, data: [{ id: "r1" }] }
                    : rows,
                );
              }
            : name === "update"
              ? () => query(table + "!")
              : () => chain,
      },
    );
    return chain;
  };
  const client = {
    auth: {
      getSession: async () => ({ data: { session: {} }, error: null }),
    },
    from: query,
    rpc: async (name: string, args: unknown) => {
      if (name === "session_self")
        return {
          data: {
            id: "u1",
            centres: [{ id: "c1", name: "C", city: "", role }],
          },
          error: null,
        };
      log.push(`${name} ${JSON.stringify(args)}`);
      await new Promise((resolve) => setTimeout(resolve, 5));
      log.push("registered");
      return answer();
    },
  } as unknown as SupabaseClient;
  const server = createSupabaseServer(client);
  const get = async (path: string) => {
    const response = await server.handle({
      method: "GET",
      url: "/centres/c1/" + path,
    });
    assert.equal(response.status, 200, JSON.stringify(response.body));
  };
  const calls = () => log.filter((line) => line.startsWith("generate")).length;
  return { server, get, log, calls };
}

const RECURRING = {
  title: "Renda",
  category: "ren",
  supplier: "",
  amount: { amount: 10, currency: "MZN" },
  day_of_month: 5,
  payment_method: "Transferência",
  variable_amount: false,
  start_month: 1,
  active: true,
};

test("Supabase registers the month's ones before the expenses are read", async () => {
  const { server, get, log, calls } = supabase("gestor", () => ({
    error: null,
  }));
  await Promise.all([get("dashboard"), get("expenses"), get("students")]);
  assert.equal(calls(), 1);
  assert.ok(
    log.includes('generate_recurring_expenses {"p_centre":"c1"}'),
    log.join(),
  );
  assert.ok(log.indexOf("registered") < log.indexOf("expenses"));
  // Once a month, and again when a recurring expense changes.
  const put = () =>
    server.handle({
      method: "PUT",
      url: "/centres/c1/recurring-expenses/r1",
      body: RECURRING,
    });
  assert.equal((await put()).status, 200);
  await get("expenses");
  assert.equal(calls(), 2);
  await get("reports/financial");
  assert.equal(calls(), 2);
  fixToday("2026-11-01");
  server.reset();
  await get("expenses");
  assert.equal(calls(), 3);
});

test("Supabase: teachers only read, and a failure does not stop the reading", async (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  const teacher = supabase("professor", () => ({ error: null }));
  await teacher.get("expenses");
  assert.equal(teacher.calls(), 0);
  const failing = supabase("secretaria", () => ({
    error: { code: "PGRST202", message: "missing" },
  }));
  await failing.get("expenses");
  assert.ok(failing.log.includes("expenses"));
  assert.equal(warn.mock.callCount(), 1);
});
