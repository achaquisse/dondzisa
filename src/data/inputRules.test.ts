import assert from "node:assert/strict";
import test from "node:test";
import { SCHEMA_RULES } from "./fieldRules.ts";
import {
  INPUT_RULES,
  LIMITS,
  MAX_SEARCH_LENGTH,
  ageOn,
  dateError,
  displayDateError,
  numberError,
  phoneError,
  sanitizeGrade,
  studentFormError,
  studentInfoError,
  taxIdError,
  textError,
} from "./inputRules.ts";
import { MAX_SEARCH_LENGTH as SERVER_SEARCH_LENGTH } from "./mockServer.ts";

test("UI limits are derived from the API field rules", () => {
  const rule = (schema: string, field: string) => {
    const found = SCHEMA_RULES[schema][field];
    assert.equal(found.type, "string");
    return found.maxLength;
  };
  assert.equal(LIMITS.centreName, rule("Centre", "name"));
  assert.equal(LIMITS.studentName, rule("Student", "name"));
  assert.equal(LIMITS.expenseNotes, rule("Expense", "notes"));
  assert.equal(LIMITS.paymentReference, rule("ChargeReceipt", "reference"));
  assert.equal(LIMITS.userPhone, rule("User", "phone"));
  assert.equal(LIMITS.search, SERVER_SEARCH_LENGTH);
  assert.equal(MAX_SEARCH_LENGTH, 100);
  assert.ok(2 * LIMITS.studentNamePart + 1 <= LIMITS.studentName);
  assert.equal(LIMITS.examGrade, 5);
});

test("text validation enforces required, lengths and formats", () => {
  assert.equal(
    textError("Nome", "", INPUT_RULES.centreName),
    "Nome: campo obrigatório",
  );
  assert.equal(
    textError("Nome", "A", INPUT_RULES.centreName),
    "Nome: mínimo de 2 caracteres",
  );
  assert.equal(
    textError("Nome", "x".repeat(81), INPUT_RULES.centreName),
    "Nome: máximo de 80 caracteres",
  );
  assert.equal(textError("Email", "", INPUT_RULES.centreEmail), "");
  assert.equal(
    textError("Email", "nope", INPUT_RULES.centreEmail),
    "Email: email inválido",
  );
  assert.equal(textError("Email", "a@b.co", INPUT_RULES.userEmail), "");
  assert.equal(
    textError("ID", "Bad_Id", INPUT_RULES.centreId),
    "ID: formato inválido",
  );
  assert.equal(textError("Nota", "", INPUT_RULES.reason, false), "");
});

test("number, phone, tax id and date validation", () => {
  assert.equal(numberError("Taxa", "500", INPUT_RULES.enrolmentFee), "");
  assert.equal(numberError("Taxa", "1500,5", INPUT_RULES.enrolmentFee), "");
  assert.equal(
    numberError("Taxa", "-1", INPUT_RULES.enrolmentFee),
    "Taxa: entre 0 e 100000",
  );
  assert.equal(
    numberError("Taxa", "abc", INPUT_RULES.enrolmentFee),
    "Taxa: indique um número",
  );
  assert.equal(
    numberError("Dia", "2.5", INPUT_RULES.dayOfMonth),
    "Dia: indique um número inteiro",
  );
  assert.equal(numberError("Dia", "", INPUT_RULES.dayOfMonth, false), "");
  assert.equal(
    phoneError("Telefone", "+258 84 000 0000", INPUT_RULES.userPhone),
    "",
  );
  assert.equal(
    phoneError("Telefone", "84-abc", INPUT_RULES.userPhone),
    "Telefone: telefone inválido",
  );
  assert.equal(taxIdError("NUIT", "123456789", INPUT_RULES.centreTaxId), "");
  assert.equal(
    taxIdError("NUIT", "12345", INPUT_RULES.centreTaxId),
    "NUIT: deve ter 9 dígitos",
  );
  assert.equal(dateError("Data", "2026-02-30"), "Data: data inválida");
  assert.equal(
    dateError("Data", "2026-10-02", { max: "2026-10-01" }),
    "Data: não pode ser posterior a 2026-10-01",
  );
  assert.equal(displayDateError("Data", "14/02/2010"), "");
  assert.equal(
    displayDateError("Data", "2010-02-14"),
    "Data: use o formato dd/mm/aaaa",
  );
});

test("grade inputs are sanitised to the 0–20 scale", () => {
  assert.equal(sanitizeGrade("12,5"), "12,5");
  assert.equal(sanitizeGrade("1a2"), "12");
  assert.equal(sanitizeGrade("25"), "20");
  assert.equal(sanitizeGrade("1.2.3"), "1.23");
  assert.equal(sanitizeGrade("12,755"), "12,75");
});

test("student forms report the first invalid field", () => {
  const form = {
    first: "Ana Maria",
    last: "Macamo",
    birth: "2010-02-14",
    phone: "84 000 0000",
    email: "ana@example.com",
    // A minor: the guardian is required.
    gName: "Rosa Macamo",
    gPhone: "84 111 2222",
  };
  assert.equal(studentFormError(form, "2026-10-01"), "");
  assert.equal(
    studentFormError({ ...form, email: "ana" }, "2026-10-01"),
    "Email: email inválido",
  );
  assert.equal(
    studentFormError({ ...form, birth: "2027-01-01" }, "2026-10-01"),
    "Data de nascimento: não pode ser posterior a 2026-10-01",
  );
  assert.equal(
    studentFormError({ ...form, first: "x".repeat(60) }),
    "Nomes: máximo de 59 caracteres",
  );
  assert.equal(
    studentInfoError(
      {
        name: "Ana Macamo",
        birth: "14/02/2010",
        gName: "Rosa Macamo",
        gPhone: "84 111 2222",
      },
      "2026-10-01",
    ),
    "",
  );
  assert.equal(
    studentInfoError({ name: "Al" }),
    "Nome completo: mínimo de 3 caracteres",
  );
  assert.equal(
    studentInfoError({ name: "Ana Macamo", gPhone: "abc" }),
    "Telefone do encarregado: telefone inválido",
  );
});

test("age counts whole years up to the birthday", () => {
  assert.equal(ageOn("2008-12-02", "2026-12-01"), 17);
  assert.equal(ageOn("2008-12-01", "2026-12-01"), 18);
  assert.equal(ageOn("", "2026-12-01"), null);
  assert.equal(ageOn("2030-01-01", "2026-12-01"), null);
});

test("a minor needs the guardian's name and phone; adults do not", () => {
  const year = new Date().getFullYear();
  const minor = { first: "Ana", last: "Macamo", birth: `${year - 10}-01-01` };
  assert.match(studentFormError(minor), /nome do encarregado/);
  assert.match(
    studentFormError({ ...minor, gName: "Rosa Macamo" }),
    /telefone do encarregado/,
  );
  assert.equal(
    studentFormError({ ...minor, gName: "Rosa Macamo", gPhone: "84 123 4567" }),
    "",
  );
  const adult = { first: "Ana", last: "Macamo", birth: `${year - 30}-01-01` };
  assert.equal(studentFormError(adult), "");
  assert.equal(studentFormError({ first: "Ana", last: "Macamo" }), "");
});

test("the profile requires a guardian only for minors (dd/mm/yyyy)", () => {
  const year = new Date().getFullYear();
  const minor = { name: "Ana Macamo", birth: `01/01/${year - 10}` };
  assert.match(studentInfoError(minor), /nome do encarregado/);
  assert.equal(
    studentInfoError({ ...minor, gName: "Rosa Macamo", gPhone: "84 111 2222" }),
    "",
  );
  assert.equal(
    studentInfoError({ name: "Ana Macamo", birth: `01/01/${year - 30}` }),
    "",
  );
});
