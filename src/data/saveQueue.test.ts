import assert from "node:assert/strict";
import { test } from "node:test";
import { api, ApiError, applyOperation } from "./api.ts";
import type { WriteOperation } from "./api.ts";
import { translateOperation } from "./identity.ts";
import { createSaveQueue } from "./saveQueue.ts";

const noSleep = async () => {};

const put = (path: string, value: number): WriteOperation => ({
  method: "PUT",
  path,
  body: { id: path.split("/").pop()!, value },
});

test("queued writes are coalesced per resource path and saved in order", async () => {
  const saved: WriteOperation[] = [];
  let release: () => void = () => {};
  const queue = createSaveQueue({
    sleep: noSleep,
    save: async (operation) => {
      if (!saved.length) await new Promise<void>((r) => (release = r));
      saved.push(operation);
    },
  });

  queue.enqueue([put("/receipt-counters/default", 1)]);
  queue.enqueue([put("/receipt-counters/default", 2), put("/expenses/x1", 10)]);
  queue.enqueue([
    put("/receipt-counters/default", 3),
    { method: "DELETE", path: "/expenses/x1" },
  ]);
  release();
  await queue.flush();

  assert.deepEqual(saved, [
    put("/receipt-counters/default", 1),
    put("/receipt-counters/default", 3),
    { method: "DELETE", path: "/expenses/x1" },
  ]);
  assert.equal(queue.getStatus().state, "idle");
  assert.equal(queue.getStatus().pending, 0);
});

test("transient failures are retried with backoff", async () => {
  const delays: number[] = [];
  let calls = 0;
  const queue = createSaveQueue({
    retries: 3,
    baseDelayMs: 100,
    sleep: async (ms) => void delays.push(ms),
    save: async () => {
      if (++calls < 3) throw new ApiError("Unavailable", 503);
    },
  });

  queue.enqueue([put("/students/s1", 1)]);
  await queue.flush();

  assert.equal(calls, 3);
  assert.deepEqual(delays, [100, 200]);
  assert.equal(queue.getStatus().state, "idle");
});

test("exhausted retries keep the write for a manual retry", async () => {
  let online = false;
  const saved: WriteOperation[] = [];
  const queue = createSaveQueue({
    retries: 1,
    sleep: noSleep,
    save: async (operation) => {
      if (!online) throw new ApiError("Network Error");
      saved.push(operation);
    },
  });

  queue.enqueue([put("/receipt-counters/default", 1)]);
  await queue.flush();
  assert.equal(queue.getStatus().state, "error");
  assert.equal(queue.getStatus().pending, 1);

  online = true;
  await queue.retry();
  assert.deepEqual(saved, [put("/receipt-counters/default", 1)]);
  assert.equal(queue.getStatus().state, "idle");
});

test("rejected payloads are not retried", async () => {
  let calls = 0;
  const queue = createSaveQueue({
    sleep: noSleep,
    save: async () => {
      calls++;
      throw new ApiError("Invalid student", 400);
    },
  });

  queue.enqueue([put("/students/s1", 1)]);
  await queue.flush();

  assert.equal(calls, 1);
  assert.equal(queue.getStatus().state, "error");
  assert.equal(queue.getStatus().error?.retryable, false);
  assert.equal(queue.getStatus().pending, 0);
});

test("reset drops pending writes and clears the error", async () => {
  const queue = createSaveQueue({
    retries: 0,
    sleep: noSleep,
    save: async () => {
      throw new ApiError("Network Error");
    },
  });

  queue.enqueue([put("/students/s1", 1), put("/students/s2", 2)]);
  await queue.flush();
  assert.equal(queue.getStatus().state, "error");

  queue.reset();
  assert.deepEqual(
    { ...queue.getStatus(), error: null },
    { state: "idle", pending: 0, error: null },
  );
  assert.equal(queue.getStatus().error, null);
});

test("pending creates absorb later replaces and cancel with deletes", async () => {
  const saved: WriteOperation[] = [];
  let release: () => void = () => {};
  const queue = createSaveQueue({
    sleep: noSleep,
    save: async (operation) => {
      if (!saved.length) await new Promise<void>((r) => (release = r));
      saved.push(operation);
    },
  });
  const post = (path: string, value: number): WriteOperation => ({
    method: "POST",
    path,
    target: path.slice(0, path.lastIndexOf("/")),
    body: { value },
    localId: path.split("/").pop()!,
    idempotencyKey: path,
  });

  queue.enqueue([put("/receipt-counters/default", 1)]);
  queue.enqueue([post("/students/s1", 1), post("/expenses/x1", 1)]);
  queue.enqueue([
    put("/students/s1", 2),
    { method: "DELETE", path: "/expenses/x1" },
  ]);
  release();
  await queue.flush();

  assert.deepEqual(saved, [
    put("/receipt-counters/default", 1),
    post("/students/s1", 2),
  ]);
});

test("image writes wait for collection creates and use the server student id", async () => {
  const saved: WriteOperation[] = [];
  const ids = new Map<string, string>();
  let release: () => void = () => {};
  const queue = createSaveQueue({
    save: async (operation) => {
      const translated = translateOperation(operation, ids);
      if (operation.method === "POST" && operation.localId) {
        await new Promise<void>((resolve) => (release = resolve));
        ids.set(operation.localId, "s17");
      }
      saved.push(translated);
    },
  });
  const student: WriteOperation = {
    method: "POST",
    path: "/centres/c1/students/s1759400000000",
    target: "/centres/c1/students",
    localId: "s1759400000000",
    idempotencyKey: "create-student",
    body: { name: "Student" },
  };
  const photo: WriteOperation = {
    kind: "image",
    method: "PUT",
    path: "/centres/c1/students/s1759400000000/photo",
    body: { data: "aW1hZ2U=", content_type: "image/png" },
  };
  const document: WriteOperation = {
    ...photo,
    path: "/centres/c1/students/s1759400000000/documents/d1/image",
  };

  queue.enqueue([student, put("/centres/c1/student-documents/d1", 1)]);
  queue.enqueue([photo, document]);
  assert.deepEqual(saved, []);
  assert.equal(queue.getStatus().pending, 3);

  release();
  await queue.flush();

  assert.deepEqual(saved, [
    student,
    put("/centres/c1/student-documents/d1", 1),
    { ...photo, path: "/centres/c1/students/s17/photo" },
    { ...document, path: "/centres/c1/students/s17/documents/d1/image" },
  ]);
  assert.equal(queue.getStatus().state, "idle");
});

test("failed image writes are retained for retry without dropping queued removals", async () => {
  const saved: WriteOperation[] = [];
  let online = false;
  let attempts = 0;
  const delays: number[] = [];
  const queue = createSaveQueue({
    retries: 1,
    baseDelayMs: 100,
    sleep: async (ms) => void delays.push(ms),
    save: async (operation) => {
      attempts++;
      if (!online) throw new ApiError("Unavailable", 503);
      saved.push(operation);
    },
  });
  const photo: WriteOperation = {
    kind: "image",
    method: "PUT",
    path: "/centres/c1/students/s17/photo",
    body: { data: "aW1hZ2U=", content_type: "image/png" },
  };
  const removal: WriteOperation = {
    method: "DELETE",
    path: "/centres/c1/students/s17/documents/d1/image",
  };

  queue.enqueue([photo, removal]);
  await queue.flush();

  assert.equal(attempts, 2);
  assert.deepEqual(delays, [100]);
  assert.equal(queue.getStatus().state, "error");
  assert.equal(queue.getStatus().pending, 2);
  assert.deepEqual(saved, []);

  online = true;
  await queue.retry();

  assert.deepEqual(saved, [removal, photo]);
  assert.equal(queue.getStatus().state, "idle");
  assert.equal(queue.getStatus().pending, 0);
});

test("image PUT sends the raw payload without a resource id", async () => {
  const originalAdapter = api.defaults.adapter;
  const image = { data: "aW1hZ2U=", content_type: "image/png" };
  let calls = 0;
  api.defaults.adapter = async (config) => {
    calls++;
    assert.equal(config.method, "put");
    assert.equal(config.url, "/centres/c1/students/s17/photo");
    assert.deepEqual(JSON.parse(config.data), image);
    return {
      data: "",
      status: 204,
      statusText: "No Content",
      headers: {},
      config,
    };
  };

  try {
    assert.equal(
      await applyOperation({
        kind: "image",
        method: "PUT",
        path: "/centres/c1/students/s17/photo",
        body: image,
      }),
      null,
    );
    assert.equal(calls, 1);
  } finally {
    api.defaults.adapter = originalAdapter;
  }
});
