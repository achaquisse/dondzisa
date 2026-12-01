import assert from "node:assert/strict";
import { test } from "node:test";
import {
  renameIdsInPlace,
  translateIds,
  translateOperation,
} from "./identity.ts";

const ids = new Map([["s1759400000000", "s17"]]);

test("image operations translate the resource path without corrupting base64 bytes", () => {
  const body = { data: "s1759400000000", content_type: "image/jpeg" };
  const translated = translateOperation(
    {
      kind: "image",
      method: "PUT",
      path: "/centres/c1/students/s1759400000000/photo",
      body,
    },
    ids,
  );
  assert.equal(translated.path, "/centres/c1/students/s17/photo");
  assert.ok("body" in translated);
  assert.deepEqual(translated.body, body);
});

test("local ids are replaced in values, keys and composite keys", () => {
  assert.deepEqual(
    translateIds(
      {
        class_ids: ["t1"],
        student: "s1759400000000",
        marks: { t1s1759400000000: "F" },
      },
      ids,
    ),
    { class_ids: ["t1"], student: "s17", marks: { t1s17: "F" } },
  );
  const target = {
    students: [{ id: "s1759400000000", turmas: ["t1"] }],
    att: { t1s1759400000000: "P" },
  };
  renameIdsInPlace(target, ids);
  assert.deepEqual(target, {
    students: [{ id: "s17", turmas: ["t1"] }],
    att: { t1s17: "P" },
  });
});

test("queued operations are translated to server ids before sending", () => {
  assert.deepEqual(
    translateOperation(
      {
        method: "PUT",
        path: "/centres/c1/student-enrollments/s1759400000000",
        body: { id: "s1759400000000", enrollments: [] },
      },
      ids,
    ),
    {
      method: "PUT",
      path: "/centres/c1/student-enrollments/s17",
      body: { id: "s17", enrollments: [] },
    },
  );
});
