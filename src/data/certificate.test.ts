import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CERT_DEFAULTS,
  certificateFileName,
  certificateSettings,
  certificateSettingsError,
  certificateText,
  longDate,
  nextCertificateNumber,
} from "./certificate.ts";
import type { CertificateDocument } from "./certificate.ts";

const doc: CertificateDocument = {
  number: "2026/3",
  date: "2026-12-02",
  student: { name: "Ana Mabunda", code: "STU001" },
  course: "Inglês",
  className: "Inglês 1º Nível",
  start: "2026-06-22",
  end: "2026-10-30",
  grade: 14.75,
  centre: { name: "Centro Omniscience", city: "Maputo" },
  settings: CERT_DEFAULTS,
};

test("certificate settings fall back to the defaults", () => {
  assert.deepEqual(certificateSettings(undefined), CERT_DEFAULTS);
  const own = certificateSettings({
    certLayout: "moderno",
    certTitle: "  ",
    certAccent: "#123456",
    certShowGrade: false,
    certSigner2Name: "",
  });
  assert.equal(own.layout, "moderno");
  assert.equal(
    own.title,
    CERT_DEFAULTS.title,
    "an empty title uses the default",
  );
  assert.equal(own.accent, "#123456");
  assert.equal(own.showGrade, false);
  assert.equal(own.signer2Name, "");
  assert.equal(certificateSettings({ certLayout: "x" }).layout, "classico");
  assert.equal(certificateSettings({ certAccent: "red" }).accent, "#D9123F");
});

test("the certificate text fills in its placeholders", () => {
  assert.equal(
    certificateText(doc),
    "Certifica-se que Ana Mabunda concluiu com aproveitamento o curso de " +
      "Inglês (Inglês 1º Nível), frequentado de 22 de junho de 2026 a 30 de " +
      "outubro de 2026, tendo obtido a classificação final de 14,8 valores.",
  );
  assert.equal(longDate("2026-12-02"), "2 de dezembro de 2026");
});

test("certificate settings are validated", () => {
  assert.equal(certificateSettingsError(CERT_DEFAULTS), "");
  assert.match(
    certificateSettingsError({
      ...CERT_DEFAULTS,
      text: "Certifica-se que alguém concluiu.",
    }),
    /\{estudante\}/,
  );
  assert.match(
    certificateSettingsError({
      ...CERT_DEFAULTS,
      text: "Certifica-se que {estudante} obteve {media}.",
    }),
    /\{media\}/,
  );
});

test("certificate numbers follow the last one issued in the year", () => {
  assert.equal(nextCertificateNumber([], "2026"), "2026/1");
  assert.equal(
    nextCertificateNumber(
      [{ no: "2026/4" }, { no: "2025/9" }, null, { no: "2026/2" }],
      "2026",
    ),
    "2026/5",
  );
  assert.equal(certificateFileName(doc), "certificado-2026-3-ana-mabunda.pdf");
});
