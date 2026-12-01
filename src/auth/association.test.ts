import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveAssociation } from "./association.ts";
import { createSeedData } from "../data/seed.ts";

const seed = () => structuredClone(createSeedData()) as any;

test("an active user with centres is associated with every active centre", () => {
  const result = resolveAssociation("celeste@omniscience.co.mz", seed());
  assert.equal(result.status, "ok");
  if (result.status !== "ok") return;
  assert.equal(result.user.id, "u8");
  assert.deepEqual(
    result.centres.map((centre) => [centre.slug, centre.role]),
    [
      ["omniscience-matola", "secretaria"],
      ["omniscience-maputo", "secretaria"],
    ],
  );
  assert.ok(result.centres.every((centre) => centre.name && centre.city));
});

test("emails are matched case-insensitively and ignoring surrounding spaces", () => {
  const result = resolveAssociation("  AMERICO@Omniscience.co.MZ ", seed());
  assert.equal(result.status, "ok");
});

test("unknown emails are not associated with any centre", () => {
  assert.deepEqual(resolveAssociation("Ana.Macamo@gmail.com", seed()), {
    status: "not_associated",
    email: "ana.macamo@gmail.com",
  });
});

test("suspended users are not associated even if they have centres", () => {
  assert.equal(
    resolveAssociation("pedro@omniscience.co.mz", seed()).status,
    "not_associated",
  );
});

test("archived centres are ignored and users with only archived centres are rejected", () => {
  const data = seed();
  data.records.tenants.find((t) => t.slug === "omniscience-maputo").status =
    "archived";
  const celeste = resolveAssociation("celeste@omniscience.co.mz", data);
  assert.equal(celeste.status, "ok");
  if (celeste.status === "ok")
    assert.deepEqual(
      celeste.centres.map((centre) => centre.slug),
      ["omniscience-matola"],
    );
  data.records.tenants.find((t) => t.slug === "saber-mais-beira").status =
    "archived";
  assert.equal(
    resolveAssociation("laura@sabermais.co.mz", data).status,
    "not_associated",
  );
});

test("users without any centre access are rejected", () => {
  const data = seed();
  data.admin.users.find((u) => u.id === "u1").cen = {};
  assert.equal(
    resolveAssociation("americo@omniscience.co.mz", data).status,
    "not_associated",
  );
});
