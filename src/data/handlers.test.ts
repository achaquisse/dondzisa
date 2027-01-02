import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { createMockApi, handlers, resetMockData } from "./handlers.ts";
import {
  api,
  ApiError,
  applyOperation,
  fetchCollection,
  fetchManagementData,
  getAccessToken,
  onUnauthorized,
  saveLastCentre,
  scanDocument,
  setAccessToken,
  signInWithGoogle,
  signOut,
} from "./api.ts";
import {
  assemble,
  CENTRE_COLLECTIONS,
  diffManagementData,
  disassemble,
  ORGANISATION_COLLECTIONS,
} from "./resources.ts";
import { createInitialStore, MOCK_STORAGE_KEY } from "./mockServer.ts";
import { COLLECTION_SCHEMAS, schemaViolations } from "./fieldRules.ts";
import { createMockCredential } from "../auth/googleIdentity.ts";

const server = setupServer(...handlers);
const BASE = "http://localhost/api";
const HOME = "omniscience-matola";
const C = `/centres/${HOME}`;

const googleCredential = (email: string, name = "Test User") =>
  createMockCredential({ sub: email, email, name });

const MANAGER = googleCredential("americo@omniscience.co.mz");

const call = (
  path: string,
  {
    method = "GET",
    token = MANAGER as string | null,
    body,
    headers = {},
  }: {
    method?: string;
    token?: string | null;
    body?: unknown;
    headers?: Record<string, string>;
  } = {},
) =>
  fetch(BASE + path, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    body:
      body === undefined
        ? undefined
        : typeof body === "string"
          ? body
          : JSON.stringify(body),
  });

before(() => {
  server.listen({ onUnhandledFrame: "error" });
  api.defaults.baseURL = BASE;
});
after(() => server.close());
beforeEach(() => {
  resetMockData();
  setAccessToken(null);
});

test("every collection requires a bearer token and answers with problem JSON", async () => {
  for (const path of [
    ...ORGANISATION_COLLECTIONS.map((item) => `/${item.name}`),
    ...CENTRE_COLLECTIONS.map((item) => `${C}/${item.name}`),
    "/users/self",
  ]) {
    for (const token of [null, "forged"]) {
      const response = await call(path, { token });
      assert.equal(response.status, 401, path);
      assert.match(
        response.headers.get("Content-Type") ?? "",
        /application\/problem\+json/,
      );
      assert.match(response.headers.get("WWW-Authenticate") ?? "", /^Bearer/);
      const problem = await response.json();
      assert.equal(problem.status, 401);
      assert.equal(problem.type, "/problems/invalid-credential");
      assert.equal(typeof problem.title, "string");
    }
  }
});

test("accounts without an associated centre are forbidden", async () => {
  for (const email of ["ana.macamo@gmail.com", "pedro@omniscience.co.mz"]) {
    const response = await call(`${C}/students`, {
      token: googleCredential(email),
    });
    assert.equal(response.status, 403);
    const problem = await response.json();
    assert.equal(problem.type, "/problems/user-not-associated");
    assert.equal(problem.email, email);
  }
});

test("a verified invited email accepts its invitation on login and persists its picture", async () => {
  const email = "new.teacher@example.com";
  const created = await call(`${C}/user-invitations`, {
    method: "POST",
    body: { email, name: "New Teacher", role_id: "professor", centre_id: HOME },
  });
  assert.equal(created.status, 201);
  const invitation = await created.json();
  const stranger = await call("/users/self", {
    token: googleCredential("other@example.com"),
  });
  assert.equal(stranger.status, 403);
  const photo = "https://example.com/photo.png";
  const credential = createMockCredential({
    sub: email,
    email: email.toUpperCase(),
    name: "New Teacher",
    picture: photo,
  });
  const signedIn = await call("/users/self", { token: credential });
  assert.equal(signedIn.status, 200);
  const self = await signedIn.json();
  assert.equal(self.picture, undefined);
  assert.equal(self.centres[0].role, "professor");
  const users = await (await call("/users")).json();
  assert.equal(
    users.items.find((item: { email: string }) => item.email === email).picture,
    photo,
  );
  const invitations = await (await call(`${C}/user-invitations`)).json();
  assert.equal(
    invitations.items.some((item: { id: string }) => item.id === invitation.id),
    false,
  );
  assert.equal((await call("/users/self", { token: credential })).status, 200);
});

test("classes assigned to a pending invitation go to whoever accepts it", async () => {
  const email = "convidada@example.com";
  const invitation = await (
    await call(`${C}/user-invitations`, {
      method: "POST",
      body: { email, name: "Convidada", role_id: "professor", centre_id: HOME },
    })
  ).json();
  const getClass = async (id: string) =>
    (await call(`${C}/classes/${id}`)).json();
  const assign = async (id: string) =>
    call(`${C}/classes/${id}`, {
      method: "PUT",
      body: {
        ...(await getClass(id)),
        teacher_id: invitation.id,
        teacher_name: "Convidada",
      },
    });
  assert.equal((await assign("t1")).status, 200);
  assert.equal((await getClass("t1")).teacher_id, invitation.id);

  const self = await (
    await call("/users/self", {
      token: googleCredential(email, "Convidada S."),
    })
  ).json();
  const teacher = async (id: string) => {
    const { teacher_id, teacher_name } = await getClass(id);
    return { teacher_id, teacher_name };
  };
  const accepted = { teacher_id: self.id, teacher_name: "Convidada S." };
  assert.deepEqual(await teacher("t1"), accepted);

  // A browser still showing the invitation as pending saves its classes.
  assert.equal((await assign("t1")).status, 200);
  assert.equal((await assign("t2")).status, 200);
  assert.deepEqual(await teacher("t1"), accepted);
  assert.deepEqual(await teacher("t2"), accepted);
});

test("withdrawing an invitation leaves its classes without a teacher", async () => {
  const invitation = await (
    await call(`${C}/user-invitations`, {
      method: "POST",
      body: {
        email: "desistente@example.com",
        role_id: "professor",
        centre_id: HOME,
      },
    })
  ).json();
  const cls = await (await call(`${C}/classes/t1`)).json();
  await call(`${C}/classes/t1`, {
    method: "PUT",
    body: {
      ...cls,
      teacher_id: invitation.id,
      teacher_name: "desistente@example.com",
    },
  });
  const removed = await call(`${C}/user-invitations/${invitation.id}`, {
    method: "DELETE",
  });
  assert.equal(removed.status, 204);
  const after = await (await call(`${C}/classes/t1`)).json();
  assert.equal(after.teacher_id, "");
  assert.equal(after.teacher_name, "Sem professor");
});

test("users have a last login only once they have signed in", async () => {
  const lastLogin = async (id: string) =>
    (await (await call(`/users/${id}`)).json()).last_login_at;
  assert.equal(await lastLogin("u4"), undefined);
  // Nobody can write it: it follows the sign-ins.
  const user = await (await call("/users/u4")).json();
  const saved = await call("/users/u4", {
    method: "PUT",
    body: { ...user, last_login_at: "2020-01-01T00:00:00Z" },
  });
  assert.equal(saved.status, 200);
  assert.equal(await lastLogin("u4"), undefined);
  const before = Date.now() - 1000;
  await call("/users/self", { token: googleCredential(user.email, user.name) });
  assert.ok(Date.parse(await lastLogin("u4")) >= before);
});

test("the self resource lists every associated active centre", async () => {
  const response = await call("/users/self", {
    token: googleCredential("celeste@omniscience.co.mz"),
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.id, "u8");
  assert.equal(body.email, "celeste@omniscience.co.mz");
  assert.deepEqual(
    body.centres.map((centre: { id: string }) => centre.id),
    ["omniscience-matola", "omniscience-maputo"],
  );
});

test("collections are paginated with offset links, total and snake_case items", async () => {
  const first = await call(`${C}/expenses?limit=100`);
  assert.equal(first.status, 200);
  const page = await first.json();
  assert.equal(page.items.length, 100);
  assert.equal(page.offset, 0);
  assert.equal(page.limit, 100);
  assert.ok(page.total > 100);
  assert.equal(page.prev, undefined);
  assert.equal(page.self, `${BASE}${C}/expenses?limit=100&offset=0`);
  assert.equal(page.first, `${BASE}${C}/expenses?limit=100&offset=0`);
  assert.equal(page.next, `${BASE}${C}/expenses?limit=100&offset=100`);
  const lastOffset = Math.floor((page.total - 1) / 100) * 100;
  assert.equal(
    page.last,
    `${BASE}${C}/expenses?limit=100&offset=${lastOffset}`,
  );
  const second = await (await call(page.next.slice(BASE.length))).json();
  assert.equal(second.offset, 100);
  assert.equal(second.items.length, Math.min(100, page.total - 100));
  assert.equal(second.prev, `${BASE}${C}/expenses?limit=100&offset=0`);
  assert.notEqual(second.items[0].id, page.items[0].id);
  const beyond = await (
    await call(`${C}/expenses?offset=${page.total}`)
  ).json();
  assert.deepEqual(beyond.items, []);
  assert.equal(beyond.total, page.total);

  const expense = page.items[0];
  assert.deepEqual(expense.amount, { amount: 15000, currency: "MZN" });
  for (const items of [page.items, second.items])
    for (const item of items)
      for (const key of Object.keys(item))
        assert.match(key, /^[a-z][a-z0-9_]*$/, key);

  for (const query of [
    "limit=0",
    "limit=5000",
    "limit=abc",
    "offset=-1",
    "offset=abc",
    "sort=unknown",
    "sort=name",
    "colour=red",
  ])
    assert.equal((await call(`${C}/expenses?${query}`)).status, 400, query);
  assert.equal((await call("/centres?q=abc")).status, 400);
});

test("list views filter, search and sort on the server", async () => {
  const sorted = await (
    await call(`${C}/students?sort=-name&class_id=t1,t5&limit=500`)
  ).json();
  const names = sorted.items.map((item: { name: string }) => item.name);
  assert.ok(names.length > 1);
  assert.deepEqual(
    names,
    [...names].sort((a: string, b: string) => b.localeCompare(a, "pt")),
  );
  for (const item of sorted.items)
    assert.ok(
      item.class_ids.some((id: string) => id === "t1" || id === "t5"),
      item.id,
    );

  const late = await (await call(`${C}/students?status=late`)).json();
  assert.ok(late.total > 0);
  for (const item of late.items) assert.equal(item.status, "late");

  const searched = await (await call(`${C}/students?q=STU00751`)).json();
  assert.deepEqual(
    searched.items.map((item: { id: string }) => item.id),
    ["s1"],
  );

  const paged = await (await call(`${C}/expenses?sort=-amount&limit=5`)).json();
  const amounts = paged.items.map(
    (item: { amount: { amount: number } }) => item.amount.amount,
  );
  assert.deepEqual(
    amounts,
    [...amounts].sort((a, b) => b - a),
  );
  const filtered = await (
    await call(`${C}/expenses?status=paid&amount_min=10000&sort=+amount`)
  ).json();
  for (const item of filtered.items) {
    assert.equal(item.status, "paid");
    assert.ok(item.amount.amount >= 10000);
  }
});

test("tuition charges are a read-only derived collection", async () => {
  const page = await (
    await call(`${C}/tuition-charges?status=late&sort=+student_name&limit=500`)
  ).json();
  assert.ok(page.total > 0);
  assert.equal(page.items.length, page.total);
  for (const item of page.items) {
    assert.equal(item.status, "late");
    assert.equal(item.amount.currency, "MZN");
    assert.ok(item.due_month >= 1 && item.due_month <= 12);
  }
  const charge = page.items[0];
  const single = await call(`${C}/tuition-charges/${charge.id}`);
  assert.equal(single.status, 200);
  assert.deepEqual(await single.json(), charge);
  assert.equal((await call(`${C}/tuition-charges/unknown`)).status, 404);
  const put = await call(`${C}/tuition-charges/${charge.id}`, {
    method: "PUT",
    body: charge,
  });
  assert.equal(put.status, 405);
  assert.equal(put.headers.get("Allow"), "GET");
  const months = await (
    await call(`${C}/tuition-charges?due_month_from=10&due_month_to=10`)
  ).json();
  for (const item of months.items) assert.equal(item.due_month, 10);
});

test("class students expose attendance and grade summaries", async () => {
  const response = await call(`${C}/classes/t1/students?sort=+name`);
  assert.equal(response.status, 200);
  const page = await response.json();
  assert.ok(page.total > 0);
  for (const item of page.items) {
    // Nothing is marked by default; the rate needs marks too.
    assert.equal(item.attendance_mark, null);
    assert.equal(item.attendance_rate, null);
    // No grades yet: the assessment is still open.
    assert.equal(item.result, "in_progress");
    assert.equal(item.final_score, null);
  }
  const student = page.items[0].id;
  // The class's course (Inglês) has two written tests, an oral test and the
  // exam: tests 13, oral 16 → average 14,5; with the exam 15 → 14,8.
  const graded = await call(`${C}/grade-entries`, {
    method: "POST",
    body: {
      id: `t1${student}`,
      scores: {
        "teste-escrito.1": 12,
        "teste-escrito.2": 14,
        "teste-oral.1": 16,
        exam: 15,
      },
    },
  });
  assert.equal(graded.status, 201);
  const results = await (
    await call(`${C}/classes/t1/students?sort=+name`)
  ).json();
  const result = results.items.find((item) => item.id === student);
  assert.equal(result.average_score, 14.5);
  assert.equal(result.final_score, 14.8);
  assert.equal(result.result, "passed");
  const marked = await call(`${C}/attendance-marks`, {
    method: "POST",
    body: { id: `2026-09-30:t1:${student}`, status: "F" },
  });
  assert.equal(marked.status, 201);
  const day = await (
    await call(`${C}/classes/t1/students?sort=+name&date=2026-09-30`)
  ).json();
  const row = day.items.find((item) => item.id === student);
  assert.equal(row.attendance_mark, "F");
  assert.equal(row.attendance_rate, 0);
  assert.equal((await call(`${C}/classes/unknown/students`)).status, 404);
  assert.equal(
    (await call(`${C}/classes/t1/students`, { method: "PUT", body: {} }))
      .status,
    405,
  );
  assert.equal((await call(`${C}/classes/t1/students?sort=bogus`)).status, 400);
});

test("a finished class lists its students from their enrolments", async () => {
  const page = await (await call(`${C}/classes/p1/students?sort=+name`)).json();
  const classes = await (await call(`${C}/classes`)).json();
  const p1 = classes.items.find((item) => item.id === "p1");
  assert.ok(page.total > 0, "the archived class keeps its students");
  // Its occupancy counts who completed it; a drop-out stays on the record.
  assert.equal(page.total, p1.enrolled_count + 1);
  assert.ok(page.items.some((item) => item.final_score !== null));
});

test("items are created with POST, replaced with PUT or PATCH and deleted", async () => {
  const student = {
    name: "Nova Estudante",
    code: "STU09999",
    birth_date: "2004-05-01",
    class_ids: ["t1"],
    status: "ok",
  };
  const created = await call(`${C}/students`, {
    method: "POST",
    body: { ...student, id: "ignored" },
  });
  assert.equal(created.status, 201);
  const item = await created.json();
  assert.match(item.id, /^s\d+$/);
  assert.notEqual(item.id, "ignored");
  assert.deepEqual(item, { ...student, id: item.id });
  assert.equal(
    created.headers.get("Location"),
    `${BASE}${C}/students/${item.id}`,
  );
  const path = `${C}/students/${item.id}`;

  const replaced = await call(path, {
    method: "PUT",
    body: { ...student, status: "late" },
  });
  assert.equal(replaced.status, 200);
  assert.equal((await (await call(path)).json()).status, "late");

  const patched = await call(path, {
    method: "PATCH",
    body: { phone: "84 000 0000", code: null },
    headers: { "Content-Type": "application/merge-patch+json" },
  });
  assert.equal(patched.status, 200);
  const merged = await patched.json();
  assert.equal(merged.phone, "84 000 0000");
  assert.equal(merged.status, "late");
  assert.equal("code" in merged, false);

  assert.equal((await call(path, { method: "DELETE" })).status, 204);
  assert.equal((await call(path)).status, 404);
  assert.equal((await call(path, { method: "DELETE" })).status, 404);
  for (const method of ["PUT", "PATCH"])
    assert.equal(
      (await call(path, { method, body: student })).status,
      404,
      method,
    );
});

test("rooms are registered and isolated by centre", async () => {
  const created = await call(`${C}/rooms`, {
    method: "POST",
    body: { name: "Sala Nova" },
  });
  assert.equal(created.status, 201);
  const room = await created.json();
  assert.match(room.id, /^room\d+$/);
  assert.equal(
    (await (await call(`${C}/rooms/${room.id}`)).json()).name,
    "Sala Nova",
  );
  assert.equal(
    (await call(`/centres/omniscience-maputo/rooms/${room.id}`)).status,
    404,
  );
  assert.equal(
    (await call(`${C}/rooms`, { method: "POST", body: { name: "" } })).status,
    400,
  );
});

test("natural-key items are created with POST and reject duplicates", async () => {
  const created = await call(`${C}/attendance-marks`, {
    method: "POST",
    body: { id: "t1s1", status: "F" },
  });
  assert.equal(created.status, 201);
  assert.equal(
    created.headers.get("Location"),
    `${BASE}${C}/attendance-marks/t1s1`,
  );
  const duplicate = await call(`${C}/attendance-marks`, {
    method: "POST",
    body: { id: "t1s1", status: "P" },
  });
  assert.equal(duplicate.status, 409);
  assert.equal((await duplicate.json()).status, 409);
  assert.equal(
    (
      await call(`${C}/attendance-marks`, {
        method: "POST",
        body: { status: "P" },
      })
    ).status,
    400,
  );
});

test("POST honours the Idempotency-Key header", async () => {
  const send = () =>
    call(`${C}/expenses`, {
      method: "POST",
      body: { title: "Água", amount: { amount: 500, currency: "MZN" } },
      headers: { "Idempotency-Key": "key-1" },
    });
  const first = await (await send()).json();
  const second = await send();
  assert.equal(second.status, 201);
  assert.deepEqual(await second.json(), first);
  const page = await (await call(`${C}/expenses?limit=500`)).json();
  assert.equal(
    page.items.filter((item: { id: string }) => item.id === first.id).length,
    1,
  );
});

test("invalid writes are rejected without changing data", async () => {
  for (const [path, body] of [
    [`${C}/students/s1`, "not json"],
    [`${C}/students/s1`, []],
    [`${C}/students/s1`, { id: "s2", name: "Wrong id" }],
    [`${C}/students/s1`, { code: "missing name" }],
    [`${C}/classes/t1`, { name: "missing archived flag" }],
  ] as const) {
    const response = await call(path, { method: "PUT", body });
    assert.equal(response.status, 400, JSON.stringify(body));
    assert.equal((await response.json()).status, 400);
  }
  assert.equal(
    (
      await call(`${C}/students`, {
        method: "POST",
        body: { code: "missing name" },
      })
    ).status,
    400,
  );
  assert.equal(
    (await (await call(`${C}/students/s1`)).json()).name,
    "Abdul Gafur Omar Amade",
  );
  const collectionPut = await call(`${C}/students`, {
    method: "PUT",
    body: {},
  });
  assert.equal(collectionPut.status, 405);
  assert.equal(collectionPut.headers.get("Allow"), "GET, POST");
  const itemPost = await call(`${C}/students/s1`, { method: "POST", body: {} });
  assert.equal(itemPost.status, 405);
  assert.equal(itemPost.headers.get("Allow"), "GET, PUT, PATCH, DELETE");
  assert.equal((await call("/unknown")).status, 404);
});

test("centre data is isolated per tenant", async () => {
  assert.equal((await call("/students")).status, 404);
  assert.equal((await call(`${C}/roles`)).status, 404);
  assert.equal((await call("/centres/unknown/students")).status, 404);

  const maputo = "/centres/omniscience-maputo";
  const empty = await (await call(`${maputo}/students`)).json();
  assert.equal(empty.total, 0);
  assert.equal((await call(`${maputo}/students/s1`)).status, 404);

  const created = await (
    await call(`${maputo}/students`, {
      method: "POST",
      body: { name: "Aluno Maputo", class_ids: [] },
    })
  ).json();
  const home = await (await call(`${C}/students?limit=500`)).json();
  assert.equal(
    home.items.some((item: { id: string }) => item.id === created.id),
    false,
  );
  assert.equal((await call(`${C}/students/${created.id}`)).status, 404);
  assert.equal((await call(`${maputo}/students`)).status, 200);

  const secretary = googleCredential("yolanda@omniscience.co.mz");
  const denied = await call(`${maputo}/students`, { token: secretary });
  assert.equal(denied.status, 403);
  const problem = await denied.json();
  assert.equal(problem.type, "/problems/centre-access-denied");
  assert.equal(problem.centre_id, "omniscience-maputo");
  assert.equal(
    (
      await call(`${maputo}/students/${created.id}`, {
        method: "DELETE",
        token: secretary,
      })
    ).status,
    403,
  );
  assert.equal((await call(`${C}/students`, { token: secretary })).status, 200);

  const audit = await (await call(`${maputo}/audit-events?limit=500`)).json();
  for (const item of audit.items)
    assert.equal(item.centre_id, "omniscience-maputo");
});

test("the flow id is propagated", async () => {
  const response = await call("/roles", {
    headers: { "X-Flow-ID": "flow-123" },
  });
  assert.equal(response.headers.get("X-Flow-ID"), "flow-123");
  const generated = await call("/roles");
  assert.ok(generated.headers.get("X-Flow-ID"));
});

test("audit events are read-only and recorded for every write in the centre", async () => {
  const post = await call(`${C}/audit-events`, {
    method: "POST",
    body: { action: "login" },
  });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get("Allow"), "GET");
  assert.equal(
    (await call(`${C}/audit-events/a0`, { method: "DELETE" })).status,
    405,
  );

  const created = await (
    await call(`${C}/students`, {
      method: "POST",
      body: { name: "Aluno Auditado", class_ids: [] },
    })
  ).json();
  const page = await (
    await call(`${C}/audit-events?limit=1&sort=-occurred_at`)
  ).json();
  const event = page.items[0];
  assert.equal(event.action, "create");
  assert.equal(event.module_label, "Estudantes");
  assert.equal(event.centre_id, HOME);
  assert.equal(event.description, `POST students/${created.id}`);

  const maputo = await (
    await call("/centres/omniscience-maputo/audit-events?limit=500")
  ).json();
  assert.equal(
    maputo.items.some((item: { description: string }) =>
      item.description.includes(created.id),
    ),
    false,
  );
});

test("roles are fixed and read-only", async () => {
  const roles = await (await call("/roles")).json();
  assert.deepEqual(
    roles.items.map((item: { id: string }) => item.id),
    ["gestor", "secretaria", "professor"],
  );
  for (const method of ["PUT", "PATCH", "DELETE"])
    assert.equal(
      (await call("/roles/gestor", { method, body: {} })).status,
      405,
    );
  assert.equal(
    (await call("/roles", { method: "POST", body: { name: "Novo" } })).status,
    405,
  );
});

test("successful sign-ins are recorded once per token with a fingerprint", async () => {
  const token = createMockCredential(
    {
      sub: "yolanda",
      email: "yolanda@omniscience.co.mz",
      name: "Yolanda",
    },
    1_790_000_000,
  );
  await call("/users/self", { token });
  await call(`${C}/students`, { token });
  const page = await (await call("/sign-ins?limit=500")).json();
  const mine = page.items.filter(
    (item: { token_expires_at: string }) =>
      item.token_expires_at === "2026-09-21T15:13:20Z",
  );
  assert.equal(mine.length, 1);
  assert.equal(mine[0].user_id, "u2");
  assert.equal(mine[0].token_issued_at, "2026-09-21T14:13:20Z");
  assert.match(mine[0].token_fingerprint, /^[0-9a-f]{64}$/);
  assert.equal(JSON.stringify(page).includes(token), false);
  const sorted = await (
    await call("/sign-ins?sort=-token_expires_at&limit=2")
  ).json();
  assert.equal(sorted.total, page.total);
  assert.ok(
    sorted.items[0].token_expires_at >= sorted.items[1].token_expires_at,
  );
  const yolanda = await (await call("/sign-ins?user_id=u2&limit=500")).json();
  assert.ok(
    yolanda.items.every((item: { user_id: string }) => item.user_id === "u2"),
  );
  assert.equal(
    (
      await call("/sign-ins", {
        token: googleCredential("valter@omniscience.co.mz"),
      })
    ).status,
    403,
  );
  assert.equal((await call("/sign-ins/l1", { method: "DELETE" })).status, 405);
});

test("operations are restricted to the roles of their scope", async () => {
  const teacher = googleCredential("valter@omniscience.co.mz");
  const denied = await call(`${C}/expenses`, {
    method: "POST",
    token: teacher,
    body: { description: "Papel" },
  });
  assert.equal(denied.status, 403);
  const problem = await denied.json();
  assert.equal(problem.type, "/problems/role-not-permitted");
  assert.deepEqual(problem.required_roles, ["gestor", "secretaria"]);
  assert.equal((await call(`${C}/expenses`, { token: teacher })).status, 200);
  assert.equal(
    (
      await call(`${C}/attendance-marks`, {
        method: "POST",
        token: teacher,
        body: { id: "t1:s1", status: "P" },
      })
    ).status,
    201,
  );
});

test("access to centres reflects centre changes saved through the API", async () => {
  const centre = await (await call("/centres/saber-mais-beira")).json();
  await call("/centres/saber-mais-beira", {
    method: "PUT",
    body: { ...centre, status: "archived" },
  });
  const response = await call("/users/self", {
    token: googleCredential("laura@sabermais.co.mz"),
  });
  assert.equal(response.status, 403);
});

test("Axios client signs in, stores the token and maps sign-in outcomes", async () => {
  const ok = await signInWithGoogle(
    googleCredential("AMERICO@omniscience.co.mz"),
  );
  assert.equal(ok.status, "ok");
  if (ok.status === "ok") {
    assert.equal(ok.user.id, "u1");
    assert.equal(ok.centres[0].slug, "omniscience-matola");
  }
  assert.ok(getAccessToken());

  setAccessToken(null);
  assert.deepEqual(
    await signInWithGoogle(googleCredential("ana.macamo@gmail.com")),
    { status: "not_associated", email: "ana.macamo@gmail.com" },
  );
  assert.equal(getAccessToken(), null);
  await assert.rejects(
    signInWithGoogle("forged"),
    (error: unknown) =>
      error instanceof ApiError &&
      error.status === 401 &&
      error.type === "/problems/invalid-credential",
  );
});

test("Axios client recognises a no-centre response without an email", async () => {
  server.use(
    http.get(`${BASE}/users/self`, () =>
      HttpResponse.json(
        {
          detail:
            "The account is not associated with an active learning centre.",
          status: 403,
          title: "Forbidden",
          type: "/problems/user-not-associated",
        },
        { status: 403 },
      ),
    ),
  );
  try {
    assert.deepEqual(await signInWithGoogle("google-id-token"), {
      status: "not_associated",
      email: "",
    });
    assert.equal(getAccessToken(), null);
  } finally {
    server.resetHandlers();
  }
});

test("Axios client loads organisation and centre data and applies diffed writes", async () => {
  setAccessToken(MANAGER);
  const loadData = async (centre: string | null = null) => {
    const loaded = await fetchManagementData(centre);
    const wire = disassemble(loaded.data);
    for (const name of ["expenses", "attendance-marks", "receipt-counters"])
      wire[name] = await fetchCollection(`/centres/${loaded.centre}/${name}`);
    return { centre: loaded.centre, data: assemble(wire) };
  };
  const loaded = await loadData();
  assert.equal(loaded.centre, HOME);
  const data = loaded.data;
  assert.equal(
    data.finance.L.length,
    (await fetchCollection(`${C}/expenses`)).length,
  );
  assert.ok(data.finance.L.length > 100);
  assert.ok(data.records.students.length > 0);
  assert.equal(data.records.tenants.length, 3);
  assert.equal(data.operations.rc, 1043);

  const students = data.records.students.filter((s) => s.id !== "s2");
  students[0] = { ...students[0], name: "Nome Alterado" };
  const local = { ...students[1], id: "s1759400000000", code: "STU09998" };
  students.push(local);
  const changes = {
    records: { ...data.records, students },
    operations: { ...data.operations, att: { t1s1: "F" }, rc: 1044 },
  };
  const operations = diffManagementData(data, changes, HOME);
  assert.deepEqual(
    operations.map((operation) => `${operation.method} ${operation.path}`),
    [
      `PUT ${C}/students/s1`,
      `POST ${C}/students/s1759400000000`,
      `DELETE ${C}/students/s2`,
      `POST ${C}/attendance-marks/t1s1`,
      `PUT ${C}/receipt-counters/default`,
    ],
  );
  const post = operations[1];
  assert.equal(post.method, "POST");
  if (post.method === "POST") {
    assert.equal(post.target, `${C}/students`);
    assert.equal(post.localId, "s1759400000000");
    assert.equal("id" in post.body, false);
  }
  const saved = [];
  for (const operation of operations)
    saved.push(await applyOperation(operation));
  const serverId = saved[1]?.id;
  assert.match(String(serverId), /^s\d+$/);
  await applyOperation({ method: "DELETE", path: `${C}/students/s2` });

  const reloaded = (await loadData(HOME)).data;
  const expected = students.map((student) =>
    student.id === local.id ? { ...student, id: serverId } : student,
  );
  assert.deepEqual(reloaded.records.students, expected);
  assert.deepEqual(reloaded.operations, changes.operations);

  const maputo = await fetchManagementData("omniscience-maputo");
  assert.equal(maputo.centre, "omniscience-maputo");
  assert.deepEqual(maputo.data.records.students, []);
  assert.equal(maputo.data.records.tenants.length, 3);
});

test("screen loading requests only the collections needed by that screen", async () => {
  setAccessToken(MANAGER);
  const requested: string[] = [];
  const loadCollection = async (
    collection: { name: string },
    centre: string,
  ) => {
    requested.push(`${centre}/${collection.name}`);
    return [];
  };

  await fetchManagementData(HOME, "expenses", loadCollection);
  assert.ok(requested.includes(`${HOME}/expenses`));
  assert.ok(requested.includes(`${HOME}/recurring-expenses`));
  assert.ok(!requested.includes(`${HOME}/students`));
  assert.ok(!requested.includes(`${HOME}/attendance-marks`));

  requested.length = 0;
  await fetchManagementData(HOME, "dash", loadCollection);
  assert.ok(requested.includes(`${HOME}/students`));
  assert.ok(!requested.includes(`${HOME}/expenses`));
});

test("Axios client surfaces problems as ApiError and reports 401", async () => {
  setAccessToken(MANAGER);
  await assert.rejects(
    applyOperation({
      method: "PUT",
      path: `${C}/students/s1`,
      body: { id: "s1" },
    }),
    (error: unknown) =>
      error instanceof ApiError &&
      error.status === 400 &&
      !error.retryable &&
      error.message.includes("name"),
  );

  let notified = 0;
  const unsubscribe = onUnauthorized(() => notified++);
  setAccessToken("forged");
  await assert.rejects(fetchCollection("/roles"));
  unsubscribe();
  assert.equal(notified, 1);
});

test("mock API persists accepted writes to storage and restores them", async () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  };
  const persisted = createMockApi({ storage });
  server.use(...persisted.handlers);

  const write = await call(`${C}/receipt-counters/default`, {
    method: "PUT",
    body: { next_number: 2000 },
  });
  assert.equal(write.status, 200);
  assert.ok(store.has(MOCK_STORAGE_KEY));

  server.resetHandlers();
  server.use(...createMockApi({ storage }).handlers);
  assert.deepEqual(await (await call(`${C}/receipt-counters/default`)).json(), {
    id: "default",
    next_number: 2000,
  });
  server.resetHandlers();
  persisted.reset();
  assert.equal(store.size, 0);
});

test("every seeded item satisfies the field rules of its schema", () => {
  const store = createInitialStore();
  for (const bucket of [store.organisation, ...Object.values(store.centres)])
    for (const [name, items] of Object.entries(bucket)) {
      assert.ok(COLLECTION_SCHEMAS[name], name);
      for (const item of items)
        assert.deepEqual(
          schemaViolations(COLLECTION_SCHEMAS[name], item),
          [],
          `${name}/${item.id}`,
        );
    }
});

test("writes enforce string lengths, enums and numeric ranges", async () => {
  const student = await (await call(`${C}/students/s1`)).json();
  for (const [patch, field] of [
    [{ name: "Al" }, "name"],
    [{ name: "x".repeat(121) }, "name"],
    [{ gender: "X" }, "gender"],
    [{ phone: 841234567 }, "phone"],
    [{ birth_date: "20/08/2003" }, "birth_date"],
  ] as const) {
    const response = await call(`${C}/students/s1`, {
      method: "PUT",
      body: { ...student, ...patch },
    });
    assert.equal(response.status, 400, JSON.stringify(patch));
    assert.match((await response.json()).detail, new RegExp(field));
  }
  assert.equal(
    (
      await call(`${C}/students/s1`, {
        method: "PATCH",
        headers: { "Content-Type": "application/merge-patch+json" },
        body: { birth_date: null },
      })
    ).status,
    200,
  );
  const grade = await call(`${C}/exam-grades`, {
    method: "POST",
    body: { id: "t1s1", grade: 21 },
  });
  assert.equal(grade.status, 400);
  const invitation = await call(`${C}/user-invitations`, {
    method: "POST",
    body: { email: "nova@omniscience.co.mz", role_id: "admin" },
  });
  assert.equal(invitation.status, 400);
  assert.match((await invitation.json()).detail, /role_id/);
});

test("the enrolment fee is a per-centre setting of the Gestor principal", async () => {
  const centres = await (await call("/centres")).json();
  assert.deepEqual(
    centres.items.map(
      (item: { enrolment_fee: { amount: number } }) =>
        item.enrolment_fee.amount,
    ),
    [500, 600, 450],
  );
  const before = await (await call(`${C}/reports/enrolments`)).json();
  assert.equal(before.enrolment_fee.amount, 500);
  const negative = await call(`${C}/centre-settings`, {
    method: "POST",
    body: { id: "default", enrolment_fee: { amount: -1, currency: "MZN" } },
  });
  assert.equal(negative.status, 400);
  const updated = await call(`${C}/centre-settings`, {
    method: "POST",
    body: { id: "default", enrolment_fee: { amount: 750, currency: "MZN" } },
  });
  assert.ok(updated.status < 300, `${updated.status} ${await updated.text()}`);
  const report = await (await call(`${C}/reports/enrolments`)).json();
  assert.equal(report.enrolment_fee.amount, 750);
  assert.equal(
    report.enrolment_fee_total.amount,
    750 * report.enrolment_fee_count,
  );
});

test("the dashboard is computed from the centre data", async () => {
  const response = await call(`${C}/dashboard`);
  assert.equal(response.status, 200);
  const dashboard = await response.json();
  assert.equal(dashboard.reference_date, "2026-10-01");
  assert.equal(dashboard.month, "2026-09");
  assert.equal(dashboard.monthly_totals.length, 6);
  assert.equal(dashboard.monthly_totals.at(-1).month, "2026-09");
  assert.deepEqual(
    dashboard.kpis.balance.amount,
    dashboard.kpis.income.amount - dashboard.kpis.expenses.amount,
  );
  const tuition = await (
    await call(`${C}/tuition-charges?status=late&limit=500`)
  ).json();
  assert.equal(
    dashboard.kpis.overdue.amount,
    tuition.items.reduce(
      (total: number, item: { amount: { amount: number } }) =>
        total + item.amount.amount,
      0,
    ),
  );
  assert.ok(
    dashboard.todays_classes.every((item: { status: string }) =>
      ["done", "in_progress", "upcoming"].includes(item.status),
    ),
  );
  assert.deepEqual(
    dashboard.birthdays.map(
      (item: { student_id: string; age: number; days_from_today: number }) => [
        item.student_id,
        item.age,
        item.days_from_today,
      ],
    ),
    [["s8", 22, 18]],
  );
  assert.ok(dashboard.recent_payments.length > 0);
  assert.equal(dashboard.teacher, undefined);

  await call(`${C}/students/s8`, {
    method: "PATCH",
    headers: { "Content-Type": "application/merge-patch+json" },
    body: { birth_date: "2010-10-02" },
  });
  const after = await (await call(`${C}/dashboard`)).json();
  assert.deepEqual(after.birthdays[0], {
    student_id: "s8",
    name: "Suneyde Abelardo Madime",
    birth_date: "2010-10-02",
    age: 16,
    days_from_today: 1,
  });

  const teacher = await (
    await call(`${C}/dashboard?teacher_name=Valter%20Xirinda`, {
      token: googleCredential("valter@omniscience.co.mz"),
    })
  ).json();
  assert.equal(teacher.teacher.teacher_name, "Valter Xirinda");
  assert.equal(teacher.teacher.class_count, 2);
  assert.equal((await call(`${C}/dashboard?foo=1`)).status, 400);
  assert.equal(
    (await call(`${C}/dashboard`, { method: "POST", body: {} })).status,
    405,
  );
});

test("reports are served per centre and restricted to back-office roles", async () => {
  for (const id of ["financial", "enrolments", "dropouts", "academic"]) {
    const response = await call(`${C}/reports/${id}`);
    assert.equal(response.status, 200, id);
    const report = await response.json();
    assert.equal(report.id, id);
    assert.equal(report.period_from, "2026-05");
    assert.equal(report.period_to, "2026-10");
  }
  const financial = await (await call(`${C}/reports/financial`)).json();
  assert.equal(
    financial.result.amount,
    financial.income.amount - financial.expenses.amount,
  );
  const dropouts = await (await call(`${C}/reports/dropouts`)).json();
  assert.equal(dropouts.entries[0].student_id, "s6");
  assert.equal((await call(`${C}/reports/unknown`)).status, 404);
  assert.equal(
    (
      await call(`${C}/reports/financial`, {
        token: googleCredential("valter@omniscience.co.mz"),
      })
    ).status,
    403,
  );
  const empty = await (
    await call(`/centres/omniscience-maputo/reports/financial`)
  ).json();
  assert.equal(empty.income.amount, 0);
});

test("a student's attendance and academic history are served across classes", async () => {
  const student = `${C}/students/s1`;
  for (const [id, status] of [
    ["2026-09-28:t1:s1", "P"],
    ["2026-09-30:t1:s1", "F"],
    ["2026-09-30:t1:s2", "P"],
  ])
    assert.equal(
      (
        await call(`${C}/attendance-marks`, {
          method: "POST",
          body: { id, status },
        })
      ).status,
      201,
    );
  const attendance = await call(`${student}/attendance-history`);
  assert.equal(attendance.status, 200);
  assert.deepEqual(await attendance.json(), [
    { class_id: "t1", student_id: "s1", date: "2026-09-30", status: "F" },
    { class_id: "t1", student_id: "s1", date: "2026-09-28", status: "P" },
  ]);

  const academic = await call(`${student}/academic-history`);
  assert.equal(academic.status, 200);
  const classes = await academic.json();
  const { class_ids } = await (await call(student)).json();
  for (const id of class_ids)
    assert.ok(
      classes.some((entry: any) => entry.class_id === id && entry.class_name),
    );

  for (const name of ["attendance-history", "academic-history"]) {
    const path = `${student}/${name}`;
    assert.equal((await call(path, { token: null })).status, 401);
    assert.equal((await call(`${path}?limit=1`)).status, 400);
    assert.equal((await call(path, { method: "POST", body: {} })).status, 405);
    assert.equal((await call(`${C}/students/nobody/${name}`)).status, 404);
  }
});

test("list query parameters enforce their maximum lengths", async () => {
  assert.equal((await call(`${C}/students?q=${"a".repeat(100)}`)).status, 200);
  assert.equal((await call(`${C}/students?q=${"a".repeat(101)}`)).status, 400);
  assert.equal(
    (await call(`${C}/students?class_id=${"t".repeat(121)}`)).status,
    400,
  );
  assert.equal(
    (
      await call(
        `${C}/students?class_id=${Array.from({ length: 51 }, (_, i) => "t" + i).join(",")}`,
      )
    ).status,
    400,
  );
});

const JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);
const PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const page = (side: string, bytes: Buffer, contentType = "image/jpeg") => ({
  side,
  content_type: contentType,
  data: bytes.toString("base64"),
});

test("document scans read a photographed identity document by OCR", async () => {
  const response = await call(`${C}/document-scans`, {
    method: "POST",
    body: {
      document_type: "bi",
      pages: [page("front", JPEG), page("back", PNG, "image/png")],
    },
  });
  assert.equal(response.status, 200);
  const scan = await response.json();
  assert.equal(scan.document_type, "bi");
  assert.deepEqual(scan.pages, [
    { side: "front", content_type: "image/jpeg", size_bytes: JPEG.length },
    { side: "back", content_type: "image/png", size_bytes: PNG.length },
  ]);
  assert.equal(scan.extracted_fields, 7);
  assert.ok(scan.confidence >= 0.9 && scan.confidence <= 1);
  assert.ok(Object.values(scan.fields).every((value) => value !== null));
  assert.match(scan.fields.document_number, /^\d{12}[A-Z]$/);
  assert.match(scan.fields.birth_date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(["M", "F"].includes(scan.fields.gender));

  const again = await (
    await call(`${C}/document-scans`, {
      method: "POST",
      body: { document_type: "bi", pages: [page("front", JPEG)] },
    })
  ).json();
  assert.equal(again.fields.document_number, scan.fields.document_number);
  assert.equal(again.fields.birthplace, null);
  assert.equal(again.fields.valid_until, null);
  assert.equal(again.extracted_fields, 5);

  const voter = await (
    await call(`${C}/document-scans`, {
      method: "POST",
      body: { document_type: "eleitor", pages: [page("front", JPEG)] },
    })
  ).json();
  assert.equal(voter.fields.gender, null);
  assert.equal(voter.extracted_fields, 4);

  const audit = await (
    await call(`${C}/audit-events?limit=500&sort=-occurred_at`)
  ).json();
  assert.ok(
    audit.items.every(
      (item: { resource?: string; module?: string; target?: string }) =>
        !JSON.stringify(item).includes("document-scans"),
    ),
  );
});

test("document scans validate the request and the images", async () => {
  const post = (body: unknown) =>
    call(`${C}/document-scans`, { method: "POST", body });
  const invalid = [
    "not json",
    {},
    { document_type: "passaporte", pages: [page("front", JPEG)] },
    { document_type: "bi", pages: [] },
    { document_type: "bi", pages: [page("back", JPEG)] },
    {
      document_type: "bi",
      pages: [page("front", JPEG), page("front", JPEG)],
    },
    {
      document_type: "eleitor",
      pages: [page("front", JPEG), page("back", JPEG)],
    },
    { document_type: "bi", pages: [page("front", JPEG, "application/pdf")] },
    {
      document_type: "bi",
      pages: [{ side: "front", content_type: "image/jpeg", data: "@@@" }],
    },
    { document_type: "bi", pages: [page("front", JPEG)], extra: true },
  ];
  for (const body of invalid) {
    const response = await post(body);
    assert.equal(response.status, 400, JSON.stringify(body));
    assert.equal(
      response.headers.get("Content-Type"),
      "application/problem+json",
    );
  }
  const unreadable = await post({
    document_type: "bi",
    pages: [page("front", Buffer.from("not an image"))],
  });
  assert.equal(unreadable.status, 422);
  assert.equal((await unreadable.json()).type, "/problems/unreadable-document");
  const mismatch = await post({
    document_type: "bi",
    pages: [page("front", PNG, "image/jpeg")],
  });
  assert.equal(mismatch.status, 422);
  assert.equal(
    (
      await call(`${C}/document-scans?x=1`, {
        method: "POST",
        body: { document_type: "bi", pages: [page("front", JPEG)] },
      })
    ).status,
    400,
  );
});

test("document scans are a POST-only action for front-desk roles", async () => {
  const body = { document_type: "bi", pages: [page("front", JPEG)] };
  assert.equal((await call(`${C}/document-scans`)).status, 405);
  assert.equal(
    (await call(`${C}/document-scans`, { method: "PUT", body })).status,
    405,
  );
  assert.equal(
    (await call(`${C}/document-scans`, { method: "POST", body, token: null }))
      .status,
    401,
  );
  assert.equal(
    (
      await call(`${C}/document-scans`, {
        method: "POST",
        body,
        token: googleCredential("valter@omniscience.co.mz"),
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await call(`${C}/document-scans`, {
        method: "POST",
        body,
        token: googleCredential("yolanda@omniscience.co.mz"),
      })
    ).status,
    200,
  );
  assert.equal(
    (await call("/document-scans", { method: "POST", body })).status,
    404,
  );
});

test("the API client sends document photographs for OCR", async () => {
  setAccessToken(MANAGER);
  const scan = await scanDocument(`${C}/document-scans`, {
    document_type: "carta",
    pages: [
      {
        side: "front",
        content_type: "image/jpeg",
        data: JPEG.toString("base64"),
      },
    ],
  });
  assert.equal(scan.document_type, "carta");
  assert.equal(scan.fields.birthplace, null);
  assert.ok(scan.fields.first_name);
  await assert.rejects(
    scanDocument(`${C}/document-scans`, {
      document_type: "bi",
      pages: [
        {
          side: "front",
          content_type: "image/jpeg",
          data: Buffer.from("nope").toString("base64"),
        },
      ],
    }),
    (error: unknown) => error instanceof ApiError && error.status === 422,
  );
});

test("only whitelisted platform administrators reach the administration API", async () => {
  const self = await (await call("/users/self")).json();
  assert.equal(self.admin, true);
  const laura = googleCredential("laura@sabermais.co.mz");
  assert.equal(
    (await (await call("/users/self", { token: laura })).json()).admin,
    false,
  );
  for (const path of ["/admin/centres", "/admin/audit-events", "/sign-ins"])
    assert.equal((await call(path, { token: laura })).status, 403, path);
  assert.equal((await call(`${C}/audit-events`, { token: laura })).status, 403);

  const centres = await (await call("/admin/centres")).json();
  assert.equal(centres.total, 3);
  const beira = centres.items.find(
    (item: { id: string }) => item.id === "saber-mais-beira",
  );
  assert.deepEqual(beira.managers, [
    {
      email: "laura@sabermais.co.mz",
      name: "Laura Sitoe",
      status: "active",
    },
  ]);

  const audit = await (await call("/admin/audit-events?limit=500")).json();
  const audited = new Set(
    audit.items.map((item: { centre_id: string }) => item.centre_id),
  );
  assert.ok(audited.has("omniscience-matola"));
  assert.ok(audited.has("omniscience-maputo"));
});

test("centres are created by administrators with a Gestor principal", async () => {
  const laura = googleCredential("laura@sabermais.co.mz");
  const centre = {
    id: "centre-novo",
    name: "Centro Novo",
    city: "Xai-Xai",
    status: "active",
    enrolment_fee: { amount: 300, currency: "MZN" },
  };
  assert.equal(
    (await call("/centres", { method: "POST", token: laura, body: centre }))
      .status,
    403,
  );
  assert.equal(
    (
      await call("/admin/centres", {
        method: "POST",
        body: centre,
      })
    ).status,
    400,
  );
  const created = await call("/admin/centres", {
    method: "POST",
    body: {
      ...centre,
      managers: [{ email: "Nova.Gestora@Example.com", name: "Nova Gestora" }],
    },
  });
  assert.equal(created.status, 201);
  const [invited] = (await created.json()).managers;
  const { invitation_id: invitationId, ...manager } = invited;
  assert.deepEqual(manager, {
    email: "nova.gestora@example.com",
    name: "Nova Gestora",
    status: "invited",
  });
  // A new centre has no email provider yet.
  const email = `/admin/centres/centre-novo/invitations/${invitationId}/email`;
  assert.equal((await call(email, { method: "POST" })).status, 409);

  // The invited manager signs in and gets the role.
  const nova = googleCredential("nova.gestora@example.com", "Nova Gestora");
  const self = await (await call("/users/self", { token: nova })).json();
  assert.deepEqual(self.centres, [
    { id: "centre-novo", name: "Centro Novo", city: "Xai-Xai", role: "gestor" },
  ]);

  // Someone left out of the list stays in the centre as Secretaria.
  const changed = await call("/admin/centres/centre-novo", {
    method: "PUT",
    body: { ...centre, managers: [{ email: "yolanda@omniscience.co.mz" }] },
  });
  assert.equal(changed.status, 200);
  assert.deepEqual(
    (await changed.json()).managers.map(
      (manager: { email: string; status: string }) => [
        manager.email,
        manager.status,
      ],
    ),
    [["yolanda@omniscience.co.mz", "active"]],
  );
  const users = await (await call("/users?limit=500")).json();
  const roleOf = (email: string) =>
    users.items.find((user: { email: string }) => user.email === email)
      .centre_roles["centre-novo"];
  assert.equal(roleOf("yolanda@omniscience.co.mz"), "gestor");
  assert.equal(roleOf("nova.gestora@example.com"), "secretaria");
});

test("a centre may have several Gestores principais", async () => {
  const beira = "saber-mais-beira";
  const centres = await (await call("/admin/centres")).json();
  const {
    managers: _managers,
    member_count: _count,
    ...centre
  } = centres.items.find((item: { id: string }) => item.id === beira);
  const setManagers = (managers: unknown) =>
    call(`/admin/centres/${beira}`, {
      method: "PUT",
      body: { ...centre, managers },
    });
  const LAURA = "laura@sabermais.co.mz";
  const YOLANDA = "yolanda@omniscience.co.mz";
  const NOVO = "novo.gestor@example.com";

  const saved = await setManagers([
    { email: LAURA },
    { email: YOLANDA },
    { email: NOVO, name: "Novo Gestor" },
  ]);
  assert.equal(saved.status, 200);
  assert.deepEqual(
    (await saved.json()).managers.map(
      (manager: { email: string; status: string }) =>
        `${manager.email} ${manager.status}`,
    ),
    [`${YOLANDA} active`, `${LAURA} active`, `${NOVO} invited`],
  );

  // The invitation is accepted although the centre already has managers.
  const novo = googleCredential(NOVO, "Novo Gestor");
  const self = await (await call("/users/self", { token: novo })).json();
  assert.equal(self.centres[0].role, "gestor");
  // Every one of them manages the centre.
  for (const email of [LAURA, YOLANDA, NOVO])
    assert.equal(
      (
        await call(`/centres/${beira}/user-invitations`, {
          method: "POST",
          token: googleCredential(email),
          body: { email: `por.${email}`, role_id: "secretaria" },
        })
      ).status,
      201,
      email,
    );

  // Without a list the managers stay; an empty or repeated one is refused.
  const renamed = await call(`/admin/centres/${beira}`, {
    method: "PUT",
    body: centre,
  });
  assert.equal((await renamed.json()).managers.length, 3);
  assert.equal((await setManagers([])).status, 400);
  assert.equal(
    (await setManagers([{ email: LAURA }, { email: LAURA.toUpperCase() }]))
      .status,
    400,
  );
});

test("only administrators choose the Gestores principais", async () => {
  const laura = googleCredential("laura@sabermais.co.mz");
  const users = await (await call("/users?limit=500")).json();
  const yolanda = users.items.find((user: { id: string }) => user.id === "u2");
  const beira = "saber-mais-beira";
  const promoted = {
    ...yolanda,
    centre_roles: { ...yolanda.centre_roles, [beira]: "gestor" },
  };
  const put = (body: unknown, token?: string) =>
    call("/users/u2", { method: "PUT", body, ...(token ? { token } : {}) });

  // A manager cannot promote someone to Gestor principal…
  assert.equal((await put(promoted, laura)).status, 403);
  // …nor invite one…
  const invite = await call(`/centres/${beira}/user-invitations`, {
    method: "POST",
    token: laura,
    body: { email: "outro@example.com", role_id: "gestor" },
  });
  assert.equal(invite.status, 403);
  // …but invites the other roles.
  const secretary = await call(`/centres/${beira}/user-invitations`, {
    method: "POST",
    token: laura,
    body: { email: "outro@example.com", role_id: "secretaria" },
  });
  assert.equal(secretary.status, 201);

  // Once there is a second manager, neither can demote the other, nor hand
  // over or block the other's account.
  assert.equal((await put(promoted)).status, 200);
  assert.equal((await put(yolanda, laura)).status, 403);
  assert.equal(
    (await put({ ...promoted, email: "outro@example.com" }, laura)).status,
    403,
  );
  assert.equal(
    (await put({ ...promoted, status: "suspended" }, laura)).status,
    403,
  );

  // The same goes for a pending invitation to the role.
  const centres = await (await call("/admin/centres")).json();
  const {
    managers,
    member_count: _count,
    ...centre
  } = centres.items.find((item: { id: string }) => item.id === beira);
  await call(`/admin/centres/${beira}`, {
    method: "PUT",
    body: {
      ...centre,
      managers: [
        ...managers.map(({ email }: { email: string }) => ({ email })),
        { email: "convidado@example.com" },
      ],
    },
  });
  const invitations = await (
    await call(`/centres/${beira}/user-invitations?limit=500`, { token: laura })
  ).json();
  const { id } = invitations.items.find(
    (item: { email: string }) => item.email === "convidado@example.com",
  );
  const path = `/centres/${beira}/user-invitations/${id}`;
  const taken = { email: "outro@example.com", role_id: "gestor" };
  assert.equal(
    (await call(path, { method: "PUT", token: laura, body: taken })).status,
    403,
  );
  assert.equal(
    (await call(path, { method: "DELETE", token: laura })).status,
    403,
  );
});

test("platform administrators access a centre as its Gestor principal", async () => {
  const BEIRA = "/centres/saber-mais-beira";
  const laura = googleCredential("laura@sabermais.co.mz");
  // Not before the access, and never for other accounts.
  assert.equal((await call(`${BEIRA}/students`)).status, 403);
  assert.equal(
    (
      await call("/admin/centres/omniscience-matola/access", {
        method: "POST",
        token: laura,
      })
    ).status,
    403,
  );
  assert.equal(
    (await call("/admin/centres/nao-existe/access", { method: "POST" })).status,
    404,
  );

  const started = await call("/admin/centres/saber-mais-beira/access", {
    method: "POST",
  });
  assert.equal(started.status, 200);
  assert.equal((await started.json()).centre_id, "saber-mais-beira");
  const self = await (await call("/users/self")).json();
  assert.equal(self.access.centre_id, "saber-mais-beira");
  assert.deepEqual(
    self.centres.find((item: { id: string }) => item.id === "saber-mais-beira")
      ?.role,
    "gestor",
  );
  assert.equal((await call(`${BEIRA}/students`)).status, 200);
  // Writes as the centre's Gestor principal.
  const write = await call(`${BEIRA}/centre-settings`, {
    method: "POST",
    body: { id: "default", document_capture: false },
  });
  assert.ok(write.status < 300, `${write.status} ${await write.text()}`);

  assert.equal((await call("/admin/access", { method: "DELETE" })).status, 204);
  assert.equal((await call(`${BEIRA}/students`)).status, 403);
  const after = await (await call("/users/self")).json();
  assert.equal(after.access, undefined);

  const audit = await (
    await call("/admin/audit-events?centre_id=saber-mais-beira&limit=50")
  ).json();
  const descriptions = audit.items.map(
    (item: { description: string }) => item.description,
  );
  assert.ok(descriptions.includes("Acesso de administrador iniciado"));
  assert.ok(descriptions.includes("Acesso de administrador terminado"));
});

test("the last centre is kept in the account, only for centres of the user's own", async () => {
  const LAST = "/users/self/last-centre";
  const save = (centre_id: unknown, token = MANAGER) =>
    call(LAST, { method: "PUT", token, body: { centre_id } });
  const last = async (token = MANAGER) =>
    (await (await call("/users/self", { token })).json()).last_centre;
  const celeste = googleCredential("celeste@omniscience.co.mz");

  assert.equal(await last(), undefined);
  assert.equal((await save("omniscience-maputo")).status, 204);
  assert.equal(await last(), "omniscience-maputo");
  assert.equal(await last(celeste), undefined);

  assert.equal((await save("saber-mais-beira")).status, 403);
  assert.equal((await save(undefined)).status, 400);
  assert.equal((await call(LAST)).status, 405);
  assert.equal(
    (await call(LAST, { method: "PUT", token: null, body: {} })).status,
    401,
  );
  // A centre an administrator is accessing is not their last centre.
  await call("/admin/centres/saber-mais-beira/access", { method: "POST" });
  assert.equal((await save("saber-mais-beira")).status, 403);
  assert.equal(await last(), "omniscience-maputo");
  await call("/admin/access", { method: "DELETE" });
});

test("signing in returns the last centre, which is saved only when it changes", async () => {
  const saved: string[] = [];
  const watch = ({ request }: { request: Request }) => {
    if (request.method === "PUT") saved.push(new URL(request.url).pathname);
  };
  server.events.on("request:start", watch);
  try {
    const first = await signInWithGoogle(MANAGER);
    assert.equal(first.status === "ok" && first.lastCentre, null);
    await saveLastCentre("omniscience-maputo");
    await saveLastCentre("omniscience-maputo");
    signOut();
    const again = await signInWithGoogle(MANAGER);
    assert.equal(
      again.status === "ok" && again.lastCentre,
      "omniscience-maputo",
    );
    await saveLastCentre("omniscience-maputo");
    assert.deepEqual(saved, ["/api/users/self/last-centre"]);
    // A centre that cannot be saved does not get in the user's way.
    await saveLastCentre("saber-mais-beira");
  } finally {
    server.events.removeListener("request:start", watch);
  }
});

test("receipts are sent directly only when the centre enabled the channel and saved credentials", async () => {
  const pdf = Buffer.from("%PDF-1.4 test").toString("base64");
  const delivery = (channel: string, to: string) => ({
    method: "POST",
    body: {
      channel,
      to,
      receipt_number: "2026/42",
      student_name: "Ana Macamo",
      centre_name: "Omniscience Matola",
      file_name: "recibo-2026-42.pdf",
      pdf_base64: pdf,
      message: "Recibo Nº 2026/42",
    },
  });
  // Not configured yet.
  const early = await call(
    `${C}/receipt-deliveries`,
    delivery("email", "ana@example.com"),
  );
  assert.equal(early.status, 409);

  // Credentials and senders are set up by platform administrators; the
  // centre's own API no longer writes them.
  assert.equal(
    (
      await call(`${C}/messaging-credentials/resend`, {
        method: "PUT",
        body: { api_key: "re_123456789abcd" },
      })
    ).status,
    403,
  );
  const admin = `/admin/centres/${HOME}/receipt-delivery`;
  // Only a hint comes back; secrets are validated.
  const bad = await call(`${admin}/credentials/resend`, {
    method: "PUT",
    body: { api_key: "nope" },
  });
  assert.equal(bad.status, 400);
  const saved = await call(`${admin}/credentials/resend`, {
    method: "PUT",
    body: { api_key: "re_123456789abcd" },
  });
  assert.equal(saved.status, 200);
  assert.deepEqual(
    { ...(await saved.json()), updated_at: null },
    { configured: true, hint: "…abcd", updated_at: null },
  );
  const status = await (await call(`${C}/messaging-credentials`)).json();
  assert.equal(status.resend.configured, true);
  assert.equal(status.twilio.configured, false);
  assert.ok(!JSON.stringify(status).includes("re_123456789abcd"));

  // Teachers neither read credentials nor send receipts.
  const teacher = googleCredential("valter@omniscience.co.mz");
  assert.equal(
    (await call(`${C}/messaging-credentials`, { token: teacher })).status,
    403,
  );
  assert.equal(
    (
      await call(`${C}/receipt-deliveries`, {
        ...delivery("email", "ana@example.com"),
        token: teacher,
      })
    ).status,
    403,
  );

  assert.equal(
    (
      await call(admin, {
        method: "PUT",
        body: { email_from: "nope", whatsapp_from: "" },
      })
    ).status,
    400,
  );
  const senders = await call(admin, {
    method: "PUT",
    body: { email_from: "recibos@omniscience.co.mz", whatsapp_from: "" },
  });
  assert.equal(senders.status, 200);
  const setUp = await (await call(admin)).json();
  assert.equal(setUp.email_from, "recibos@omniscience.co.mz");
  assert.equal(setUp.credentials.resend.configured, true);
  assert.ok(!JSON.stringify(setUp).includes("re_123456789abcd"));
  // Teachers and the centre's other roles cannot reach it.
  assert.equal((await call(admin, { token: teacher })).status, 403);

  // Enabled by the Gestor in the centre settings: the email is sent.
  const current = (
    await (await call(`${C}/centre-settings`)).json()
  ).items.find((item) => item.id === "default");
  const settings = await call(`${C}/centre-settings/default`, {
    method: "PUT",
    body: { ...current, receipt_email_enabled: true },
  });
  assert.ok(
    settings.status < 300,
    `${settings.status} ${await settings.text()}`,
  );
  const sent = await call(
    `${C}/receipt-deliveries`,
    delivery("email", "ana@example.com"),
  );
  assert.equal(sent.status, 201);
  const result = await sent.json();
  assert.equal(result.status, "sent");
  assert.equal(result.to, "ana@example.com");

  // WhatsApp stays off; numbers are normalised and validated.
  assert.equal(
    (await call(`${C}/receipt-deliveries`, delivery("whatsapp", "84 123 4567")))
      .status,
    409,
  );
  assert.equal(
    (await call(`${C}/receipt-deliveries`, delivery("whatsapp", "123"))).status,
    400,
  );
});

test("invitations are emailed through the centre's provider", async () => {
  const invite = async (body: Record<string, unknown>) =>
    (
      await call(`${C}/user-invitations`, {
        method: "POST",
        body: { role_id: "professor", centre_id: HOME, ...body },
      })
    ).json();
  const invitation = await invite({
    email: "nova@example.com",
    name: "Nova",
    // Only the server says when an invitation was emailed.
    emailed_at: "2026-01-01T00:00:00Z",
  });
  assert.equal(invitation.emailed_at, undefined);
  const path = `${C}/user-invitations/${invitation.id}`;
  const send = (options = {}) =>
    call(`${path}/email`, { method: "POST", ...options });
  assert.equal((await send()).status, 409);

  const admin = `/admin/centres/${HOME}/receipt-delivery`;
  await call(`${admin}/credentials/resend`, {
    method: "PUT",
    body: { api_key: "re_123456789abcd" },
  });
  await call(admin, {
    method: "PUT",
    body: { email_from: "centro@omniscience.co.mz", whatsapp_from: "" },
  });
  // It does not depend on the centre sending its receipts by email.
  const sent = await send();
  assert.equal(sent.status, 201);
  const delivery = await sent.json();
  assert.equal(delivery.status, "sent");
  assert.equal(delivery.to, "nova@example.com");
  const stored = await (await call(path)).json();
  assert.equal(stored.emailed_at, delivery.sent_at);

  // Changing the invitation keeps the date; only Gestores send it.
  const { emailed_at: _emailed, ...body } = stored;
  const changed = await call(path, { method: "PUT", body });
  assert.equal((await changed.json()).emailed_at, delivery.sent_at);
  const teacher = googleCredential("valter@omniscience.co.mz");
  assert.equal((await send({ token: teacher })).status, 403);
  assert.equal((await call(`${path}/email`)).status, 405);
  assert.equal(
    (await call(`${C}/user-invitations/i999/email`, { method: "POST" })).status,
    404,
  );
});
