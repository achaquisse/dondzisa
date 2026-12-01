import assert from "node:assert/strict";
import { test } from "node:test";
import { capturedStudentImages } from "./studentImages.ts";

const front = "data:image/jpeg;base64,ZnJvbnQ=";
const back = "data:image/png;base64,YmFjaw==";

test("registration retains photo and both document pages without embedding bytes in metadata", () => {
  const capturedAt = "2026-10-08T08:00:00.000Z";
  const result = capturedStudentImages(
    "local-student",
    {
      photo: front,
      docType: "bi",
      cap: { front, back },
      ocr: 2,
      ocrConf: 93,
      form: { biValid: "2030-10-08" },
    },
    capturedAt,
  );
  assert.equal(result.documents.length, 2);
  assert.deepEqual(
    result.documents.map((document) => document.name),
    ["BI · frente", "BI · verso"],
  );
  assert.deepEqual(
    result.documents.map((document) => document.side),
    ["front", "back"],
  );
  assert.equal(result.documents[0].capturedAt, capturedAt);
  assert.equal(result.documents[0].confidence, 93);
  assert.equal(result.documents[0].validUntil, "2030-10-08");
  assert.equal(result.images.length, 3);
  assert.deepEqual(result.images[0], {
    studentId: "local-student",
    image: { content_type: "image/jpeg", data: "ZnJvbnQ=" },
  });
  assert.equal(result.images[1].documentId, result.documents[0].id);
  assert.equal(result.images[2].documentId, result.documents[1].id);
  assert.notEqual(result.documents[0].id, result.documents[1].id);
  assert.ok(result.documents.every((document) => document.id.length <= 40));
  assert.ok(!JSON.stringify(result.documents).includes("ZnJvbnQ="));
});

test("captured pages are retained even when OCR fails without invented confidence", () => {
  const result = capturedStudentImages("s1", {
    cap: { front },
    docType: "bi",
    ocr: 3,
    ocrConf: 98,
  });
  assert.equal(result.documents.length, 1);
  assert.equal(result.documents[0].meta, "Imagem capturada");
  assert.equal(result.documents[0].confidence, undefined);
  assert.equal(result.images.length, 1);
});

test("single-sided documents retain only their supported side", () => {
  const result = capturedStudentImages("s1", {
    docType: "eleitor",
    cap: { front, back },
  });
  assert.equal(result.documents.length, 1);
  assert.equal(result.documents[0].name, "Cartão de eleitor · frente");
});

test("registration without captures produces no documents or image writes", () => {
  assert.deepEqual(capturedStudentImages("s1", {}), {
    documents: [],
    images: [],
  });
});
