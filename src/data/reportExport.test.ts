import assert from "node:assert/strict";
import { test } from "node:test";
import {
  parseCell,
  pdfText,
  safeFileName,
  sheetNames,
} from "./reportExport.ts";

const mzn = (n: number) =>
  new Intl.NumberFormat("pt-MZ", {
    style: "currency",
    currency: "MZN",
    maximumFractionDigits: 0,
  }).format(n);

test("formatted screen values become spreadsheet numbers", () => {
  assert.deepEqual(parseCell(mzn(31350)), { kind: "money", value: 31350 });
  assert.deepEqual(parseCell(mzn(-446960)), { kind: "money", value: -446960 });
  assert.deepEqual(parseCell("57,1%"), { kind: "percent", value: 0.571 });
  assert.deepEqual(parseCell("−12%"), { kind: "percent", value: -0.12 });
  assert.deepEqual(parseCell("12"), { kind: "number", value: 12 });
  assert.deepEqual(parseCell(7), { kind: "number", value: 7 });
  assert.deepEqual(parseCell("Inglês 1º Nível · 07:00"), {
    kind: "text",
    value: "Inglês 1º Nível · 07:00",
  });
  assert.deepEqual(parseCell(null), { kind: "text", value: "" });
});

test("file and sheet names are safe", () => {
  assert.equal(
    safeFileName("relatorio-Facturação-2026-04-a-2026-09"),
    "relatorio-facturacao-2026-04-a-2026-09",
  );
  assert.deepEqual(
    sheetNames(["Resumo", "Cobrança por turma · Setembro", "Resumo", "a/b"]),
    ["Resumo", "Cobrança por turma · Setembro", "Resumo 2", "a b"],
  );
  assert.ok(sheetNames(["x".repeat(60)])[0].length <= 31);
});

test("PDF text keeps Portuguese letters and drops unsupported symbols", () => {
  assert.equal(pdfText("−1700 MTn · ação"), "-1700 MTn · ação");
});

test("CSV uses semicolons, quotes special cells and starts with a BOM", async () => {
  const { toCsv } = await import("./reportExport.ts");
  const csv = toCsv(
    ["Data", "Descrição"],
    [
      ["2026-10-01 16:38", 'PUT "users"/u4; centre'],
      ["2026-10-02", "linha\nnova"],
      [null, 12],
    ],
  );
  assert.ok(csv.startsWith("﻿Data;Descrição\r\n"));
  assert.ok(csv.includes('2026-10-01 16:38;"PUT ""users""/u4; centre"\r\n'));
  assert.ok(csv.includes('2026-10-02;"linha\nnova"\r\n'));
  assert.ok(csv.endsWith(";12\r\n"));
});
