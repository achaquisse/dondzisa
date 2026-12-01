import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { AxiosError } from "axios";
import type { AxiosAdapter, InternalAxiosRequestConfig } from "axios";
import { api, ApiError, getAccessToken, setAccessToken } from "./api.ts";
import {
  deleteStudentDocumentImage,
  deleteStudentPhoto,
  fetchStudentAcademicHistory,
  fetchStudentAttendanceHistory,
  fetchStudentCharges,
  getStudentDocumentImage,
  getStudentPhoto,
  imageDataUrl,
  putStudentDocumentImage,
  putStudentPhoto,
} from "./studentProfile.ts";
import type { ImagePayload, TuitionCharge } from "./studentProfile.ts";

const originalAdapter = api.defaults.adapter;
const originalToken = getAccessToken();
const image: ImagePayload = { data: "aW1hZ2U=", content_type: "image/png" };

const charge = (id: string): TuitionCharge => ({
  id,
  student_id: "s1",
  student_name: "Student One",
  student_code: "S-1",
  course_id: "c1",
  class_label: "Class A",
  description: "Tuition",
  amount: { amount: 1000, currency: "MZN" },
  due_month: 202601,
  due_label: "January 2026",
  status: "pending",
});

afterEach(() => {
  api.defaults.adapter = originalAdapter;
  setAccessToken(originalToken);
});

function respondWith(data: unknown, status = 200) {
  const requests: InternalAxiosRequestConfig[] = [];
  const adapter: AxiosAdapter = async (config) => {
    requests.push(config);
    const response = { data, status, statusText: "", headers: {}, config };
    if (status >= 400)
      throw new AxiosError(
        "Request failed",
        "ERR_BAD_RESPONSE",
        config,
        undefined,
        response,
      );
    return response;
  };
  api.defaults.adapter = adapter;
  return requests;
}

test("student photos use GET, PUT, and DELETE on the scoped photo route", async () => {
  const requests = respondWith(image);
  assert.deepEqual(await getStudentPhoto("alpha", "s1"), image);
  assert.equal(await putStudentPhoto("alpha", "s1", image), undefined);
  assert.equal(await deleteStudentPhoto("alpha", "s1"), undefined);
  assert.deepEqual(
    requests.map(({ method, url }) => ({ method, url })),
    [
      { method: "get", url: "/centres/alpha/students/s1/photo" },
      { method: "put", url: "/centres/alpha/students/s1/photo" },
      { method: "delete", url: "/centres/alpha/students/s1/photo" },
    ],
  );
  assert.deepEqual(JSON.parse(requests[1].data), image);
  assert.equal(requests[1].headers.get("Content-Type"), "application/json");
  assert.equal(requests[0].data, undefined);
  assert.equal(requests[2].data, undefined);
});

test("document images use GET, PUT, and DELETE on the nested document route", async () => {
  const requests = respondWith(image);
  assert.deepEqual(await getStudentDocumentImage("alpha", "s1", "d1"), image);
  assert.equal(
    await putStudentDocumentImage("alpha", "s1", "d1", image),
    undefined,
  );
  assert.equal(
    await deleteStudentDocumentImage("alpha", "s1", "d1"),
    undefined,
  );
  assert.deepEqual(
    requests.map(({ method, url }) => ({ method, url })),
    [
      { method: "get", url: "/centres/alpha/students/s1/documents/d1/image" },
      { method: "put", url: "/centres/alpha/students/s1/documents/d1/image" },
      {
        method: "delete",
        url: "/centres/alpha/students/s1/documents/d1/image",
      },
    ],
  );
  assert.deepEqual(JSON.parse(requests[1].data), image);
});

test("route identifiers are encoded as individual path segments", async () => {
  const requests = respondWith(image);
  await getStudentPhoto("centre /?", "student/#");
  await getStudentDocumentImage("centre /?", "student/#", "document &?");
  assert.equal(
    requests[0].url,
    "/centres/centre%20%2F%3F/students/student%2F%23/photo",
  );
  assert.equal(
    requests[1].url,
    "/centres/centre%20%2F%3F/students/student%2F%23/documents/document%20%26%3F/image",
  );
});

test("image requests use the shared authentication and flow interceptors", async () => {
  setAccessToken("profile-test-token");
  const requests = respondWith(image);
  await getStudentPhoto("alpha", "s1");
  assert.equal(
    requests[0].headers.get("Authorization"),
    "Bearer profile-test-token",
  );
  assert.match(
    String(requests[0].headers.get("X-Flow-ID")),
    /^[0-9a-f-]{36}$/i,
  );
});

test("image getters reject malformed response payloads", async () => {
  for (const body of [
    null,
    [],
    "image",
    {},
    { data: 123, content_type: "image/png" },
    { data: "aW1hZ2U=", content_type: null },
  ]) {
    respondWith(body);
    for (const get of [
      () => getStudentPhoto("alpha", "s1"),
      () => getStudentDocumentImage("alpha", "s1", "d1"),
    ])
      await assert.rejects(get, (error: unknown) => {
        assert.ok(error instanceof ApiError);
        assert.match(error.message, /Unexpected response: invalid image/);
        return true;
      });
  }
});

test("image getters accept backend-supported GIF and reject unsupported WebP", async () => {
  respondWith({ data: "R0lGODlh", content_type: "image/gif" });
  assert.deepEqual(await getStudentPhoto("alpha", "s1"), {
    data: "R0lGODlh",
    content_type: "image/gif",
  });
  respondWith({ data: "UklGRg==", content_type: "image/webp" });
  await assert.rejects(getStudentPhoto("alpha", "s1"), ApiError);
});

test("missing images become null and other image request failures are preserved", async () => {
  respondWith({ type: "/problems/not-found", detail: "Image not found" }, 404);
  assert.equal(await getStudentPhoto("alpha", "s1"), null);
  assert.equal(await getStudentDocumentImage("alpha", "s1", "d1"), null);

  const requests = respondWith(
    { type: "/problems/forbidden", detail: "Access denied" },
    403,
  );
  for (const operation of [
    () => getStudentPhoto("alpha", "s1"),
    () => putStudentPhoto("alpha", "s1", image),
    () => deleteStudentPhoto("alpha", "s1"),
    () => getStudentDocumentImage("alpha", "s1", "d1"),
    () => putStudentDocumentImage("alpha", "s1", "d1", image),
    () => deleteStudentDocumentImage("alpha", "s1", "d1"),
  ])
    await assert.rejects(operation, (error: unknown) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 403);
      assert.equal(error.type, "/problems/forbidden");
      return true;
    });
  assert.equal(requests.length, 6);
});

test("image writes accept empty successful responses", async () => {
  respondWith(undefined, 204);
  await putStudentPhoto("alpha", "s1", image);
  await deleteStudentPhoto("alpha", "s1");
  await putStudentDocumentImage("alpha", "s1", "d1", image);
  await deleteStudentDocumentImage("alpha", "s1", "d1");
});

test("imageDataUrl formats the backend image payload", () => {
  assert.equal(imageDataUrl(image), "data:image/png;base64,aW1hZ2U=");
  assert.equal(imageDataUrl(null), null);
});

test("student charge pagination filters by student and gathers through total", async () => {
  const requests: InternalAxiosRequestConfig[] = [];
  const adapter: AxiosAdapter = async (config) => {
    requests.push(config);
    const offset = Number((config.params as Record<string, string>).offset);
    const data =
      offset === 0
        ? { items: [charge("ch1"), charge("ch2")], total: 3, offset }
        : { items: [charge("ch3")], total: 3, offset };
    return { data, status: 200, statusText: "", headers: {}, config };
  };
  api.defaults.adapter = adapter;

  assert.deepEqual(await fetchStudentCharges("alpha", "s1", 2), [
    charge("ch1"),
    charge("ch2"),
    charge("ch3"),
  ]);
  assert.deepEqual(
    requests.map(({ url, params }) => ({ url, params })),
    [
      {
        url: "/centres/alpha/tuition-charges",
        params: { student_id: "s1", offset: "0", limit: "2" },
      },
      {
        url: "/centres/alpha/tuition-charges",
        params: { student_id: "s1", offset: "2", limit: "2" },
      },
    ],
  );
});

test("student charge fetch rejects rows outside the verified response shape", async () => {
  respondWith({ items: [{ id: "ch1" }], total: 1, offset: 0 });
  await assert.rejects(fetchStudentCharges("alpha", "s1"), ApiError);
});

test("history fetchers use their scoped student history routes", async () => {
  const attendance = [
    { class_id: "cl1", student_id: "s1", date: "2026-01-01", status: "P" },
  ];
  const academic = [
    {
      class_id: "cl1",
      class_name: "Class A",
      course_id: "c1",
      course_name: "Course A",
      start_date: "2026-01-01",
      end_date: null,
      enrollment: null,
      scores: {},
      continuous_assessment: {},
      exam_grade: 10,
      average: 10,
      final_average: 10,
      passed: true,
    },
  ];
  const requests: InternalAxiosRequestConfig[] = [];
  const adapter: AxiosAdapter = async (config) => {
    requests.push(config);
    const data = config.url?.endsWith("attendance-history")
      ? attendance
      : academic;
    return { data, status: 200, statusText: "", headers: {}, config };
  };
  api.defaults.adapter = adapter;

  assert.deepEqual(
    await fetchStudentAttendanceHistory("alpha", "s1"),
    attendance,
  );
  assert.deepEqual(await fetchStudentAcademicHistory("alpha", "s1"), academic);
  assert.deepEqual(
    requests.map(({ method, url }) => ({ method, url })),
    [
      {
        method: "get",
        url: "/centres/alpha/students/s1/attendance-history",
      },
      {
        method: "get",
        url: "/centres/alpha/students/s1/academic-history",
      },
    ],
  );
});
