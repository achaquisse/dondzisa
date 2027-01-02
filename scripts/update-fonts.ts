/**
 * Downloads the fonts the app serves itself (npm run fonts:update).
 *
 * The complete icon font is over 3 MB, too much for a phone on mobile data, so
 * only the icons named in src/ are kept. Run this after using a new icon and
 * commit the result; src/fonts/icons.test.ts fails when one is missing.
 *
 * Material Symbols: Apache License 2.0. Rubik: SIL Open Font License 1.1.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SOURCE = "src";
const TARGET = "src/fonts";
const NAMES_URL =
  "https://raw.githubusercontent.com/google/material-design-icons/master/variablefont/MaterialSymbolsRounded%5BFILL%2CGRAD%2Copsz%2Cwght%5D.codepoints";
// Google sends WOFF2 only to browsers it knows.
const USER_AGENT =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

async function download(url: string): Promise<Response> {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return response;
}

const fontCss = async (family: string) =>
  (
    await download(
      `https://fonts.googleapis.com/css2?family=${family}&display=block`,
    )
  ).text();

async function saveFont(css: string, file: string) {
  const url = /url\((https:[^)]+)\)/.exec(css)?.[1];
  if (!url) throw new Error(`No font for ${file}`);
  const bytes = Buffer.from(await (await download(url)).arrayBuffer());
  writeFileSync(join(TARGET, file), bytes);
  console.log(`${file}: ${Math.round(bytes.length / 1024)} KB`);
}

// Every word in the source that is also the name of an icon. A few of them are
// not used as icons; the extra glyphs cost next to nothing.
const known = new Set(
  (await (await download(NAMES_URL)).text())
    .split("\n")
    .map((line) => line.split(" ")[0])
    .filter(Boolean),
);
const icons = new Set<string>();
for (const file of readdirSync(SOURCE, { recursive: true, encoding: "utf8" })) {
  if (!/\.tsx?$/.test(file) || /\.test\.ts$/.test(file)) continue;
  const text = readFileSync(join(SOURCE, file), "utf8");
  for (const [word] of text.matchAll(/(?<=["'>\s])[a-z0-9_]+(?=["'<\s])/g))
    if (known.has(word)) icons.add(word);
}
const names = [...icons].sort();
writeFileSync(
  join(TARGET, "icons.json"),
  JSON.stringify(names, null, 2) + "\n",
);
console.log(`${names.length} icons`);

await saveFont(
  await fontCss(
    `Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,300..500,0..1,0&icon_names=${names.join(",")}`,
  ),
  "material-symbols-rounded.woff2",
);

const rubik = await fontCss("Rubik:wght@400..700");
for (const subset of ["latin", "latin-ext"]) {
  const block = rubik
    .split("/* ")
    .find((part) => part.startsWith(subset + " */"));
  if (!block) throw new Error(`Rubik has no ${subset} subset`);
  await saveFont(block, `rubik-${subset}.woff2`);
}
