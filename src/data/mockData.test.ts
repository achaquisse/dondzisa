import assert from "node:assert/strict";
import { test } from "node:test";
import { createMockData } from "./mockData.ts";

test("each app instance receives isolated mock records", () => {
  const first = createMockData();
  const second = createMockData();

  assert.notStrictEqual(first, second);
  assert.notStrictEqual(first.students, second.students);
  first.students[0].name = "Changed";
  assert.notEqual(second.students[0].name, "Changed");
});
