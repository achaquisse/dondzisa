// Runs the Supabase-backed API against a local stack (npm run db:start).
// Skipped unless SUPABASE_TEST_URL and SUPABASE_TEST_KEY are set, e.g.:
//
//   SUPABASE_TEST_URL=http://127.0.0.1:54321 \
//   SUPABASE_TEST_KEY=<publishable key from `npm run db:status`> npm test
//
// The tests write to the database; reset it afterwards with npm run db:reset.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createClient } from "@supabase/supabase-js";
import { createSupabaseServer } from "./server.ts";
import type { ServerRequest } from "./server.ts";

const URL_ = process.env.SUPABASE_TEST_URL ?? "";
const KEY = process.env.SUPABASE_TEST_KEY ?? "";
const PASSWORD = process.env.SUPABASE_DEV_PASSWORD ?? "omniscience-dev";
const skip =
  !URL_ || !KEY ? "SUPABASE_TEST_URL/SUPABASE_TEST_KEY not set" : false;
// Optional: the local service key, used only to set up and clean up data the
// API cannot (npm run db:test reads it from `supabase status`).
const SECRET = process.env.SUPABASE_TEST_SECRET_KEY ?? "";
const service =
  URL_ && SECRET
    ? createClient(URL_, SECRET, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

const CENTRE = "omniscience-matola";
const C = `/centres/${CENTRE}`;

async function as(email: string) {
  const client = createClient(URL_, KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await client.auth.signInWithPassword({
    email,
    password: PASSWORD,
  });
  assert.equal(error, null, `sign in as ${email}`);
  const server = createSupabaseServer(client);
  return (method: string, url: string, body?: unknown, headers = {}) =>
    server.handle({ method, url, body, headers } as ServerRequest);
}

test(
  "self resolves centres and rejects unassociated accounts",
  { skip },
  async () => {
    const gestor = await as("americo@omniscience.co.mz");
    const self = await gestor("GET", "/users/self");
    assert.equal(self.status, 200);
    assert.deepEqual(
      (self.body as any).centres.map((centre: any) => centre.id),
      ["omniscience-matola", "omniscience-maputo"],
    );
    assert.equal((self.body as any).admin, true);
    for (const email of ["ana.macamo@gmail.com", "pedro@omniscience.co.mz"]) {
      const outsider = await as(email);
      const response = await outsider("GET", "/users/self");
      assert.equal(response.status, 403);
      assert.equal(
        (response.body as any).type,
        "/problems/user-not-associated",
      );
    }
  },
);

test("collections, list views and derived resources", { skip }, async () => {
  const gestor = await as("americo@omniscience.co.mz");
  const students = await gestor("GET", `${C}/students?limit=5&sort=-name`);
  assert.equal(students.status, 200);
  const page = students.body as any;
  assert.equal(page.items.length, 5);
  assert.ok(page.total > 5);
  assert.ok(page.next.startsWith(`${C}/students?`));
  const courses = await gestor("GET", `${C}/courses?limit=2&offset=1`);
  assert.equal((courses.body as any).items.length, 2);
  assert.equal(typeof (courses.body as any).items[0].price.amount, "number");
  const beyond = await gestor("GET", `${C}/courses?offset=400`);
  assert.equal(beyond.status, 200);
  assert.deepEqual((beyond.body as any).items, []);
  assert.equal((await gestor("GET", `${C}/dashboard`)).status, 200);
  assert.equal((await gestor("GET", `${C}/reports/financial`)).status, 200);
  assert.equal(
    (await gestor("GET", `${C}/tuition-charges?limit=3`)).status,
    200,
  );
  assert.equal((await gestor("GET", `${C}/classes/t1/students`)).status, 200);
  const history = await gestor("GET", `${C}/students/s1/academic-history`);
  assert.equal(history.status, 200);
  assert.ok(Array.isArray(history.body));
  assert.equal((await gestor("GET", `${C}/students?sort=bogus`)).status, 400);
});

test(
  "server ids, idempotent replays, updates, audit and deletes",
  { skip },
  async () => {
    const gestor = await as("americo@omniscience.co.mz");
    const key = crypto.randomUUID();
    const body = {
      name: "Integração Teste",
      gender: "F",
      class_ids: [],
      status: "ok",
    };
    const created = await gestor("POST", `${C}/students`, body, {
      "Idempotency-Key": key,
    });
    assert.equal(created.status, 201);
    const id = (created.body as any).id as string;
    assert.match(id, /^s\d+$/);
    const replay = await gestor("POST", `${C}/students`, body, {
      "Idempotency-Key": key,
    });
    assert.equal((replay.body as any).id, id);
    const updated = await gestor("PUT", `${C}/students/${id}`, {
      ...body,
      id,
      phone: "84 000 0000",
      nickname: "kept in extra",
    });
    assert.equal(updated.status, 200);
    assert.equal((updated.body as any).nickname, "kept in extra");
    assert.equal((updated.body as any).birth_date, null);
    const audit = await gestor(
      "GET",
      `${C}/audit-events?limit=5&sort=-occurred_at`,
    );
    assert.ok(
      (audit.body as any).items.some(
        (event: any) => event.description === `PUT students/${id}`,
      ),
    );
    assert.equal((await gestor("DELETE", `${C}/students/${id}`)).status, 204);
    assert.equal((await gestor("GET", `${C}/students/${id}`)).status, 404);
    assert.equal((await gestor("DELETE", `${C}/students/${id}`)).status, 404);
    const invalid = await gestor("POST", `${C}/students`, { gender: "F" });
    assert.equal(invalid.status, 400);
  },
);

test("role scopes are enforced", { skip }, async () => {
  const professor = await as("valter@omniscience.co.mz");
  const denied = await professor("POST", `${C}/students`, {
    name: "Não Permitido",
  });
  assert.equal(denied.status, 403);
  assert.equal((denied.body as any).type, "/problems/role-not-permitted");
  assert.equal((await professor("GET", `${C}/reports/financial`)).status, 403);
  assert.equal(
    (await professor("GET", `/centres/saber-mais-beira/students`)).status,
    403,
  );
  const mark = await professor(
    "PUT",
    `${C}/attendance-marks/2026-09-30:t1:s1`,
    {
      id: "2026-09-30:t1:s1",
      status: "P",
    },
  );
  if (mark.status === 404) {
    const created = await professor("POST", `${C}/attendance-marks`, {
      id: "2026-09-30:t1:s1",
      status: "P",
    });
    assert.equal(created.status, 201);
  } else assert.equal(mark.status, 200);
  const conflict = await professor("POST", `${C}/attendance-marks`, {
    id: "2026-09-30:t1:s1",
    status: "F",
  });
  assert.equal(conflict.status, 409);
  const attendance = await professor(
    "GET",
    `${C}/students/s1/attendance-history`,
  );
  assert.equal(attendance.status, 200);
  assert.ok(
    (attendance.body as any[]).some((entry) => entry.class_id === "t1"),
  );
});

test(
  "managers cannot grant roles outside their centres",
  { skip },
  async () => {
    const laura = await as("laura@sabermais.co.mz");
    const users = await laura("GET", "/users?limit=50");
    const me = (users.body as any).items.find((user: any) => user.id === "u10");
    const escalation = await laura("PUT", "/users/u10", {
      ...me,
      centre_roles: { ...me.centre_roles, "omniscience-matola": "gestor" },
    });
    assert.equal(escalation.status, 403);
    const yolanda = (users.body as any).items.find(
      (user: any) => user.id === "u2",
    );
    const takeover = await laura("PUT", "/users/u2", {
      ...yolanda,
      email: "laura+x@sabermais.co.mz",
    });
    assert.equal(takeover.status, 403);
  },
);

test("student photos round-trip through storage", { skip }, async () => {
  const gestor = await as("americo@omniscience.co.mz");
  const png =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  const path = `${C}/students/s1/photo`;
  assert.equal(
    (await gestor("PUT", path, { data: png, content_type: "image/png" }))
      .status,
    204,
  );
  const photo = await gestor("GET", path);
  assert.equal(photo.status, 200);
  assert.deepEqual(photo.body, { data: png, content_type: "image/png" });
  const teacher = await as("valter@omniscience.co.mz");
  assert.equal(
    (await teacher("PUT", path, { data: png, content_type: "image/png" }))
      .status,
    403,
  );
  assert.equal((await gestor("DELETE", path)).status, 204);
  assert.equal((await gestor("GET", path)).status, 404);
});

test(
  "front desk enrolments keep server-maintained fields up to date",
  { skip },
  async () => {
    const secretary = await as("yolanda@omniscience.co.mz");
    const self = await secretary("GET", "/users/self");
    assert.equal(self.status, 200);
    const count = async () =>
      ((await secretary("GET", `/centres/${CENTRE}`)).body as any)
        .student_count;
    const before = await count();
    const created = await secretary("POST", `${C}/students`, {
      name: "Registo Secretaria",
      gender: "M",
      class_ids: [],
      status: "ok",
    });
    assert.equal(created.status, 201);
    assert.equal(await count(), before + 1);
    const users = await secretary("GET", "/users?limit=50");
    const me = (users.body as any).items.find((user: any) => user.id === "u2");
    assert.ok(Date.now() - Date.parse(me.last_login_at) < 60_000);
    const gestor = await as("americo@omniscience.co.mz");
    const id = (created.body as any).id;
    assert.equal((await gestor("DELETE", `${C}/students/${id}`)).status, 204);
    assert.equal(await count(), before);
    const audit = await gestor("GET", `${C}/audit-events?limit=10`);
    assert.ok(
      !(audit.body as any).items.some((event: any) =>
        String(event.description).startsWith("PUT centres/"),
      ),
    );
  },
);

test(
  "platform administrators manage centres, audit and sign-ins",
  { skip },
  async () => {
    const admin = await as("americo@omniscience.co.mz");
    const laura = await as("laura@sabermais.co.mz");
    for (const path of ["/admin/centres", "/admin/audit-events", "/sign-ins"])
      assert.equal((await laura("GET", path)).status, 403, path);
    assert.equal((await laura("GET", `${C}/audit-events`)).status, 403);

    // The test creates this centre and makes Yolanda its manager. The API
    // cannot delete centres (administrators archive them), so leftovers of
    // an earlier run are removed with the local service key, before and
    // after the test, so it can run again on the same database.
    const cleanUp = async () => {
      if (!service) return;
      const { data } = await service.from("users").select("id, centre_roles");
      for (const user of data ?? []) {
        const roles = (user.centre_roles ?? {}) as Record<string, string>;
        if (!("centre-integracao" in roles)) continue;
        const { ["centre-integracao"]: _removed, ...rest } = roles;
        await service
          .from("users")
          .update({ centre_roles: rest })
          .eq("id", user.id);
      }
      await service.from("centres").delete().eq("id", "centre-integracao");
    };
    await cleanUp();
    try {
      const centres = await admin("GET", "/admin/centres");
      assert.equal(centres.status, 200);
      const beira = (centres.body as any).items.find(
        (item: any) => item.id === "saber-mais-beira",
      );
      assert.deepEqual(
        beira.managers.map((manager: any) => manager.email),
        ["laura@sabermais.co.mz"],
      );

      const centre = {
        id: "centre-integracao",
        name: "Centro Integração",
        city: "Inhambane",
        status: "active",
        enrolment_fee: { amount: 250, currency: "MZN" },
      };
      assert.equal(
        (await laura("POST", "/centres", centre)).status,
        403,
        "managers no longer create centres",
      );
      const created = await admin("POST", "/admin/centres", {
        ...centre,
        managers: [{ email: "nova.gestora@example.com", name: "Nova Gestora" }],
      });
      assert.equal(created.status, 201);
      assert.equal((created.body as any).managers[0].status, "invited");

      const changed = await admin("PUT", "/admin/centres/centre-integracao", {
        ...centre,
        managers: [
          { email: "yolanda@omniscience.co.mz" },
          { email: "nova.gestora@example.com" },
        ],
      });
      assert.equal(changed.status, 200);
      assert.deepEqual((changed.body as any).managers, [
        {
          email: "yolanda@omniscience.co.mz",
          name: "Yolanda Mabunda",
          status: "active",
        },
        {
          email: "nova.gestora@example.com",
          name: "Nova Gestora",
          status: "invited",
        },
      ]);

      const audit = await admin(
        "GET",
        "/admin/audit-events?centre_id=centre-integracao&limit=50",
      );
      assert.equal(audit.status, 200);
      assert.ok((audit.body as any).total >= 1);

      // The Gestor principal role is granted only by administrators.
      const users = (await laura("GET", "/users?limit=50")).body as any;
      const yolanda = users.items.find((user: any) => user.id === "u2");
      const promote = await laura("PUT", "/users/u2", {
        ...yolanda,
        centre_roles: { ...yolanda.centre_roles, "saber-mais-beira": "gestor" },
      });
      assert.equal(promote.status, 403);
      const invite = await laura(
        "POST",
        "/centres/saber-mais-beira/user-invitations",
        { email: "outro@example.com", role_id: "gestor" },
      );
      assert.equal(invite.status, 403);
    } finally {
      await cleanUp();
    }
  },
);

test(
  "platform administrators access a centre as its Gestor principal",
  { skip },
  async () => {
    const admin = await as("americo@omniscience.co.mz");
    const laura = await as("laura@sabermais.co.mz");
    const BEIRA = "/centres/saber-mais-beira";
    try {
      assert.equal((await admin("GET", `${BEIRA}/students`)).status, 403);
      assert.equal(
        (await laura("POST", "/admin/centres/omniscience-matola/access"))
          .status,
        403,
      );
      const started = await admin(
        "POST",
        "/admin/centres/saber-mais-beira/access",
      );
      assert.equal(started.status, 200);
      const self = (await admin("GET", "/users/self")).body as any;
      assert.equal(self.access.centre_id, "saber-mais-beira");
      assert.equal(
        self.centres.find((item: any) => item.id === "saber-mais-beira")?.role,
        "gestor",
      );
      assert.equal((await admin("GET", `${BEIRA}/students`)).status, 200);
      const audit = (
        await admin(
          "GET",
          "/admin/audit-events?centre_id=saber-mais-beira&limit=50",
        )
      ).body as any;
      assert.ok(
        audit.items.some(
          (item: any) =>
            item.description === "Acesso de administrador iniciado",
        ),
      );
    } finally {
      assert.equal((await admin("DELETE", "/admin/access")).status, 204);
    }
    assert.equal((await admin("GET", `${BEIRA}/students`)).status, 403);
    assert.equal(
      ((await admin("GET", "/users/self")).body as any).access,
      undefined,
    );
  },
);

test("the last centre is kept in the user's account", { skip }, async () => {
  const LAST = "/users/self/last-centre";
  const celeste = await as("celeste@omniscience.co.mz");
  const save = (centre_id: string) => celeste("PUT", LAST, { centre_id });
  assert.equal((await save("omniscience-maputo")).status, 204);
  assert.equal((await save("saber-mais-beira")).status, 403);
  // Another session of the same account, as on another device.
  const other = await as("celeste@omniscience.co.mz");
  assert.equal(
    ((await other("GET", "/users/self")).body as any).last_centre,
    "omniscience-maputo",
  );
  assert.equal((await save("omniscience-matola")).status, 204);
});
