import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const listed = new Set<string>(
  JSON.parse(readFileSync("src/fonts/icons.json", "utf8")),
);

// The ways the app names an icon: <Icon name="…">, icon: "…", icon="…", the
// text of an element in the icon font.
const USES = [
  /<Icon\s+name="([a-z0-9_]+)"/g,
  /\bicon(?::\s*|=)"([a-z0-9_]+)"/gi,
  /Material Symbols Rounded'[^<>]*>\s*(?:\{\w+\("([a-z0-9_]+)"\)\}|([a-z0-9_]+))\s*</g,
];

test("the icon font has every icon the app uses", () => {
  const missing = new Set<string>();
  let found = 0;
  for (const file of readdirSync("src", {
    recursive: true,
    encoding: "utf8",
  })) {
    if (!/\.tsx?$/.test(file) || /\.test\.ts$/.test(file)) continue;
    const text = readFileSync(`src/${file}`, "utf8");
    for (const use of USES)
      for (const match of text.matchAll(use)) {
        const name = match[1] ?? match[2];
        found++;
        if (!listed.has(name)) missing.add(`${name} (${file})`);
      }
  }
  assert.ok(found > 100, `only ${found} icons found: did the code change?`);
  assert.deepEqual([...missing], [], "run: npm run fonts:update");
});
