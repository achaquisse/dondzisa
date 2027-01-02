import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assemble,
  COLLECTIONS,
  diffManagementData,
  disassemble,
  validateItem,
} from "./resources.ts";
import { createInitialData } from "./mockServer.ts";

test("wire collections round-trip the application data losslessly", () => {
  const data = createInitialData();
  data.operations = {
    ...data.operations,
    att: { t1s1: "F" },
    enr: { s1: [{ id: "t1", st: "drop", date: "01 Out", reason: "Mudou" }] },
    payInfo: {
      k1: {
        method: "M-Pesa",
        ref: "X1",
        date: "01 Out 2026",
        no: "2026/1",
        by: "Y",
      },
    },
  };
  const wire = JSON.parse(JSON.stringify(disassemble(data)));
  assert.deepEqual(assemble(wire), data);
  assert.deepEqual(wire["student-enrollments"], [
    {
      id: "s1",
      enrollments: [
        {
          class_id: "t1",
          status: "drop",
          status_date_label: "01 Out",
          reason: "Mudou",
        },
      ],
    },
  ]);
  assert.equal(wire.students[0].birth_date, "2003-08-20");
  assert.equal(wire["audit-events"][0].occurred_at, "2026-10-01T16:38:00");
  assert.deepEqual(wire.courses[0].price, { amount: 850, currency: "MZN" });
});

test("a cancelled charge keeps who cancelled it, when and why", () => {
  const data = createInitialData();
  const waived = COLLECTIONS.find(
    (collection) => collection.name === "waived-charges",
  )!;
  const cancelled = { k1: "Cobrança indevida", k2: "Bolsa ou isenção" };
  const cancelMeta = {
    k1: { at: "2027-01-02T08:30:00Z", by: "Yolanda", note: "A pedido" },
  };
  // k2 was cancelled before that was recorded; k3 was restored since.
  data.operations = {
    cancelled,
    cancelMeta: { ...cancelMeta, k3: { at: "", by: "", note: "" } },
  };
  const wire = waived.extract(data);
  assert.deepEqual(wire, [
    {
      id: "k1",
      reason: "Cobrança indevida",
      waived_at: "2027-01-02T08:30:00Z",
      waived_by_name: "Yolanda",
      note: "A pedido",
    },
    { id: "k2", reason: "Bolsa ou isenção" },
  ]);
  for (const item of wire)
    assert.equal(validateItem(waived, item.id, item), null);
  waived.apply(data, wire);
  assert.deepEqual(data.operations, { cancelled, cancelMeta });
  waived.apply(data, []);
  assert.deepEqual(data.operations, {});
});

test("student document capture metadata survives the wire round trip", () => {
  const data = createInitialData();
  const documents = COLLECTIONS.find(
    (collection) => collection.name === "student-documents",
  )!;
  data.operations.docsL = {
    s1: [
      {
        id: "front",
        name: "BI · frente",
        meta: "Lido por OCR",
        st: "ok",
        documentType: "bi",
        side: "front",
        capturedAt: "2026-10-08T08:00:00Z",
        confidence: 93,
        validUntil: "2030-10-08",
      },
    ],
  };
  const wire = documents.extract(data);
  assert.deepEqual(wire[0].documents, [
    {
      id: "front",
      name: "BI · frente",
      meta: "Lido por OCR",
      st: "ok",
      document_type: "bi",
      side: "front",
      captured_at: "2026-10-08T08:00:00Z",
      confidence: 93,
      valid_until: "2030-10-08",
    },
  ]);
  const restored = createInitialData();
  documents.apply(restored, wire);
  assert.deepEqual(restored.operations.docsL, data.operations.docsL);
});

test("centres without saved initials show name initials in the switcher", () => {
  const data = createInitialData();
  const centres = COLLECTIONS.find(
    (collection) => collection.name === "centres",
  )!;
  centres.apply(data, [
    { id: "maputo", name: "  Maputo Academia  " },
    { id: "beira", name: "Beira Escola", initials: "BE" },
    { id: "nampula", name: "Nampula", initials: " " },
    { id: "solo", name: "" },
  ]);
  assert.deepEqual(
    data.records.tenants.map((tenant) => tenant.ini),
    ["MA", "BE", "N", "S"],
  );
});

test("new courses and rooms are persisted under the selected centre", () => {
  const data = createInitialData();
  const records = {
    ...data.records,
    courses: [
      ...data.records.courses,
      {
        id: "c-new",
        name: "Português",
        price: 700,
        unit: "/mês",
        dur: "3 meses",
        months: 3,
        levels: "Inicial",
        icon: "school",
      },
    ],
    rooms: [
      ...data.records.rooms,
      { id: "room-new", name: "Sala 10", capacity: 20 },
    ],
  };
  const writes = diffManagementData(data, { records }, "omniscience-maputo");
  assert.deepEqual(
    writes.map((write) => ({
      method: write.method,
      target: write.method === "POST" ? write.target : "",
    })),
    [
      { method: "POST", target: "/centres/omniscience-maputo/courses" },
      { method: "POST", target: "/centres/omniscience-maputo/rooms" },
    ],
  );
  assert.equal(writes[1].method, "POST");
  if (writes[1].method === "POST")
    assert.deepEqual(writes[1].body, { name: "Sala 10", capacity: 20 });
});

test("class capacity is projected from its room when loading API collections", () => {
  const data = createInitialData();
  const room = data.records.rooms[0];
  const turma = data.records.turmas.find((item) => item.room === room.name)!;
  const rooms = COLLECTIONS.find((collection) => collection.name === "rooms")!;
  const classes = COLLECTIONS.find(
    (collection) => collection.name === "classes",
  )!;
  rooms.apply(data, [{ id: room.id, name: room.name, capacity: 31 }]);
  classes.apply(data, [
    { id: turma.id, room: room.name, capacity: 3, archived: false },
  ]);
  assert.equal(data.records.turmas[0].cap, 31);
});

test("teachers with identical names retain separate class assignments", () => {
  const wire = disassemble(createInitialData());
  wire.users.push({
    ...wire.users[2],
    id: "u-duplicate",
    email: "other@example.com",
  });
  const assigned = wire.classes.find((item) => item.teacher_id === "u3")!;
  wire.classes.push({
    ...assigned,
    id: "t-duplicate",
    teacher_id: "u-duplicate",
  });
  wire.classes.push({ ...assigned, id: "t-legacy", teacher_id: "" });
  const assignments = assemble(wire).records.turmas as Array<{
    id: string;
    profId?: string;
  }>;
  assert.equal(
    assignments.find((item) => item.id === assigned.id)?.profId,
    "u3",
  );
  assert.equal(
    assignments.find((item) => item.id === "t-duplicate")?.profId,
    "u-duplicate",
  );
  assert.equal(assignments.find((item) => item.id === "t-legacy")?.profId, "");
});

test("new classes are persisted with their course, room and schedule under the selected centre", () => {
  const data = createInitialData();
  const turma = {
    id: "t-new",
    course: data.records.courses[0].id,
    name: "3º Nível",
    prof: "Valter Xirinda",
    profId: "u3",
    room: "Sala 1",
    time: "07:00–08:10",
    days: "Seg · Qua · Sex",
    cap: 15,
    n: 0,
    sd: "2026-10-19",
    ed: "2027-02-19",
    start: "19 Out",
    end: "19 Fev",
  };
  const writes = diffManagementData(
    data,
    { records: { ...data.records, turmas: [...data.records.turmas, turma] } },
    "omniscience-maputo",
  );
  assert.equal(writes.length, 1);
  assert.equal(writes[0].method, "POST");
  if (writes[0].method !== "POST") return;
  assert.equal(writes[0].target, "/centres/omniscience-maputo/classes");
  assert.equal(writes[0].localId, "t-new");
  assert.deepEqual(writes[0].body, {
    course_id: turma.course,
    name: turma.name,
    teacher_name: turma.prof,
    teacher_id: turma.profId,
    room: turma.room,
    time_slot_label: turma.time,
    weekdays_label: turma.days,
    capacity: turma.cap,
    enrolled_count: 0,
    start_date: turma.sd,
    end_date: turma.ed,
    start_label: turma.start,
    end_label: turma.end,
    archived: false,
  });
});

test("every wire property name is snake_case and every item has an id", () => {
  const wire = disassemble(createInitialData());
  for (const collection of COLLECTIONS)
    for (const item of wire[collection.name]) {
      assert.equal(typeof item.id, "string", collection.name);
      for (const key of Object.keys(item))
        assert.match(key, /^[a-z][a-z0-9_]*$/, `${collection.name}.${key}`);
    }
});

test("diffs only produce writes for changed collections and items", () => {
  const data = createInitialData();
  assert.deepEqual(
    diffManagementData(data, { records: data.records }, "c1"),
    [],
  );
  const turmas = data.records.turmas.slice(1);
  const pastTurmas = [...data.records.pastTurmas, data.records.turmas[0]];
  const operations = diffManagementData(
    data,
    {
      records: { ...data.records, turmas, pastTurmas },
      finance: { ...data.finance, R: [] },
    },
    "c1",
  );
  assert.deepEqual(operations[0], {
    method: "PUT",
    path: "/centres/c1/classes/t1",
    body: { ...disassemble(data).classes[0], archived: true },
  });
  assert.equal(operations.length, 1 + data.finance.R.length);
  assert.ok(
    operations
      .slice(1)
      .every(
        (operation) =>
          operation.method === "DELETE" &&
          operation.path.startsWith("/centres/c1/recurring-expenses/"),
      ),
  );
});

test("an invitation is saved before the classes assigned to it", () => {
  const data = createInitialData();
  const next = structuredClone(data);
  next.admin.invites.unshift({
    id: "i-new",
    email: "nova@example.com",
    name: "",
    role: "professor",
    centre: "omniscience-matola",
    sent: "",
    by: "",
  } as (typeof next.admin.invites)[number]);
  Object.assign(next.records.turmas[0], {
    prof: "nova@example.com",
    profId: "i-new",
  });
  // The class carries a local id until the invitation gets its own.
  assert.deepEqual(
    diffManagementData(
      data,
      { records: next.records, admin: next.admin },
      "omniscience-matola",
    ).map((write) => [write.method, write.path.split("/")[3]]),
    [
      ["POST", "user-invitations"],
      ["PUT", "classes"],
    ],
  );
});
