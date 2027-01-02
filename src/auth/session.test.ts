import assert from "node:assert/strict";
import { test } from "node:test";
import {
  appRoleFor,
  LAST_CENTRE_STORAGE_KEY,
  pickCentre,
  readLastCentre,
  writeLastCentre,
} from "./session.ts";

const memoryStorage = () => {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  };
};

const centres = [
  {
    slug: "omniscience-matola",
    name: "Matola",
    city: "Matola",
    role: "secretaria",
  },
  {
    slug: "omniscience-maputo",
    name: "Maputo",
    city: "Maputo",
    role: "professor",
  },
];

test("the first associated centre is picked when none was selected before", () => {
  assert.equal(pickCentre(centres, null)?.slug, "omniscience-matola");
});

test("the last selected centre is picked when it is still associated", () => {
  assert.equal(
    pickCentre(centres, "omniscience-maputo")?.slug,
    "omniscience-maputo",
  );
});

test("a last selected centre that is no longer associated falls back to the first", () => {
  assert.equal(
    pickCentre(centres, "saber-mais-beira")?.slug,
    "omniscience-matola",
  );
  assert.equal(pickCentre([], "omniscience-matola"), null);
});

test("the centre saved in the account comes before this browser's", () => {
  assert.equal(
    pickCentre(centres, "omniscience-maputo", "omniscience-matola")?.slug,
    "omniscience-maputo",
  );
  for (const saved of [null, undefined, "saber-mais-beira"])
    assert.equal(
      pickCentre(centres, saved, "omniscience-maputo")?.slug,
      "omniscience-maputo",
    );
});

test("the last selected centre is remembered per email", () => {
  const storage = memoryStorage();
  assert.equal(readLastCentre("celeste@omniscience.co.mz", storage), null);
  writeLastCentre("Celeste@Omniscience.co.mz", "omniscience-maputo", storage);
  writeLastCentre("laura@sabermais.co.mz", "saber-mais-beira", storage);
  assert.equal(
    readLastCentre(" celeste@omniscience.co.mz ", storage),
    "omniscience-maputo",
  );
  assert.equal(
    readLastCentre("laura@sabermais.co.mz", storage),
    "saber-mais-beira",
  );
  writeLastCentre("celeste@omniscience.co.mz", "omniscience-matola", storage);
  assert.equal(
    readLastCentre("celeste@omniscience.co.mz", storage),
    "omniscience-matola",
  );
});

test("corrupted or missing storage is tolerated", () => {
  const storage = memoryStorage();
  storage.store.set(LAST_CENTRE_STORAGE_KEY, "{not json");
  assert.equal(readLastCentre("celeste@omniscience.co.mz", storage), null);
  writeLastCentre("celeste@omniscience.co.mz", "omniscience-matola", storage);
  assert.equal(
    readLastCentre("celeste@omniscience.co.mz", storage),
    "omniscience-matola",
  );
  assert.equal(readLastCentre("celeste@omniscience.co.mz", undefined), null);
  assert.doesNotThrow(() => writeLastCentre("a@b.co", "x", undefined));
});

test("teachers get the teacher app role, every other centre role the manager one", () => {
  assert.equal(appRoleFor("professor"), "prof");
  for (const role of ["gestor", "secretaria"])
    assert.equal(appRoleFor(role), "gestor");
});
