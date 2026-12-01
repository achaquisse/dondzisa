import assert from "node:assert/strict";
import { test } from "node:test";
import {
  countFields,
  emptyFields,
  extractBIFields,
  normalizeBINumber,
  readDocument,
  readTSV,
  titleCase,
} from "./ocr/documentReader.ts";
import type { PageImage } from "./ocr/documentReader.ts";

const tsv = (rows: [number, number, string][]) =>
  rows
    .map(
      ([line, word, text]) =>
        `5\t1\t1\t1\t${line}\t${word}\t0\t0\t10\t10\t85\t${text}`,
    )
    .join("\n");

const fakeImage = (text: string): PageImage => ({
  width: 100,
  height: 100,
  recognize: async () => readTSV(text),
});

test("reads BI names and birthplace from Tesseract TSV", async () => {
  const front = tsv([
    [1, 1, "Nome"],
    [1, 2, "/"],
    [1, 3, "Name:"],
    [2, 1, "ANA"],
    [2, 2, "SILVA"],
    [3, 1, "Naturalidade"],
    [3, 2, "/"],
    [3, 3, "Place"],
    [3, 4, "of"],
    [3, 5, "Birth:"],
    [4, 1, "MAPUTO"],
  ]);
  const { fields, confidence } = await readDocument("bi", [
    { side: "front", image: fakeImage(front) },
  ]);
  assert.equal(fields.first_name, "Ana");
  assert.equal(fields.last_name, "Silva");
  assert.equal(fields.birthplace, "Maputo");
  assert.equal(countFields(fields), 3);
  assert.ok(Math.abs(confidence - 0.85) < 0.001);
});

test("reads the back of a BI despite common OCR slips", () => {
  const fields = emptyFields();
  extractBIFields(
    fields,
    [
      "Date de Emissão issuance Date.",
      "O Director Nacional /",
      "14/02/2025",
      "Válido Até / Expiry Date:",
      "13/02/2030",
      "Emindo Em / lssued in:",
      "Estado Civil / Marital Status:",
      "|",
      "CIDADE DE MAPUTO",
      "SOLTEIRO",
      "Nome do Pai / Father Name:",
      "INCOGNITO",
      "Nome da Mae / Mother Name:",
      "CLEMENTINA RAUL CHAQUISSE",
      "AAT621455",
      "IDMOZAAT62145541101007/71I8401I<<",
      "9506228M300213IMOZ<K<<<<<<<<<<8",
      "CHAQUISSE<<AMERICO<TINGA<<<<<<",
    ].join("\n"),
    "back",
  );
  assert.equal(fields.issued_on, "2025-02-14");
  assert.equal(fields.valid_until, "2030-02-13");
  assert.equal(fields.issued_in, "CIDADE DE MAPUTO");
  assert.equal(fields.marital_status, "SOLTEIRO");
  assert.equal(fields.father_name, "INCOGNITO");
  assert.equal(fields.mother_name, "CLEMENTINA RAUL CHAQUISSE");
  assert.equal(fields.card_serial, "AA7621455");
  assert.equal(fields.birth_date, "1995-06-22");
  assert.equal(fields.gender, "M");
  assert.equal(fields.last_name, "CHAQUISSE");
  assert.equal(fields.first_name, "AMERICO TINGA");
});

test("normalises BI numbers and Portuguese title case", () => {
  assert.equal(normalizeBINumber("1101007718401"), "110100771840I");
  assert.equal(normalizeBINumber("110100771840B"), "110100771840B");
  assert.equal(
    titleCase("ALTO MAÉ-B CIDADE DE MAPUTO"),
    "Alto Maé-B Cidade De Maputo",
  );
});
