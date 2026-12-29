import assert from "node:assert/strict";
import { MOCK_STORAGE_KEY } from "../support/testData.js";

const { I, studentsPage, enrolmentWizard, searchPalette } = inject();

When("I filter students by status {string}", (status) => {
  studentsPage.filterByStatus(status);
});

When("I select the class {string} in the students filter", (label) => {
  studentsPage.selectClass(label);
});

When("I change the page size to {string}", (label) => {
  studentsPage.changePageSize(label);
});

When("I show {string}", (label) => {
  studentsPage.changePageSize(label);
});

When("I go to the next page of the list", () => {
  studentsPage.nextPage();
});

When("I sort the students by {string}", (column) => {
  studentsPage.sortBy(column);
});

When("I open the student {string}", (name) => {
  studentsPage.open(name);
});

When("I close the student profile", () => {
  studentsPage.closeProfile();
});

Then("I should see {int} student rows", (count) => {
  studentsPage.seeRowCount(count);
});

Then("every student row should show the status {string}", async (label) => {
  const rows = await studentsPage.grabRowTexts();
  assert.ok(rows.length > 0, "No student rows found");
  for (const row of rows) assert.ok(row.includes(label), `Row without "${label}": ${row}`);
});

Then("every student row should mention {string}", async (text) => {
  const rows = await studentsPage.grabRowTexts();
  assert.ok(rows.length > 0, "No student rows found");
  for (const row of rows) assert.ok(row.includes(text), `Row without "${text}": ${row}`);
});

Then("the first student row should be {string}", (name) => {
  I.waitFirstButtonMatching(studentsPage.rowPattern, name);
});

Then("I should see the student profile of {string}", (name) => {
  studentsPage.seeProfile(name);
});

Then("I should see the profile tabs:", (table) => {
  // "Pagamentos" carries the paid/total tuition count, e.g. "Pagamentos (3/4)".
  for (const [tab] of table.parse().raw())
    if (tab.trim() === "Pagamentos") I.seeButtonMatching("^Pagamentos \\(\\d+/\\d+\\)$");
    else I.seeButtonExactly(tab.trim());
});

When("I open the new student wizard", () => {
  enrolmentWizard.open();
});

When("I choose to enrol an existing student", () => {
  enrolmentWizard.chooseExistingMode();
});

When("I choose the enrolment year {int}", (year) => {
  enrolmentWizard.chooseYear(year);
});

When("I pick the existing student {string}", (name) => {
  enrolmentWizard.chooseExistingStudent(name);
});

When("I confirm the enrolment", () => {
  enrolmentWizard.confirmRenewal();
});

When("I start a new class enrolment from the student profile", () => {
  I.click('[data-testid="student-actions"]');
  I.click('[data-testid="action-enroll"]');
});

When("I confirm the class enrolment", () => {
  I.clickButtonMatching("^Confirmar inscrição");
});

When("I pick the class option {string}", (classId) => {
  I.click(`[data-testid="class-option-${classId}"]`);
});

When("I renew the enrolment from the student profile", () => {
  I.click('[data-testid="student-actions"]');
  I.click('[data-testid="action-renew"]');
});

When("I skip the identity document step", () => {
  enrolmentWizard.skipDocument();
});

When("I fill the personal data with first name {string} and surname {string}", (firstName, surname) => {
  enrolmentWizard.fillPersonalData(firstName, surname);
});

When("I photograph the front and back of the identity document", () => {
  enrolmentWizard.photographDocument();
});

When("I take the student profile photo", () => {
  enrolmentWizard.takeProfilePhoto();
});

Then("the personal data should be filled from the document", async () => {
  const { firstName, surname } = await enrolmentWizard.grabPersonalData();
  assert.ok(enrolmentWizard.ocrFirstNames.includes(firstName), `Unexpected first name "${firstName}"`);
  assert.ok(surname, "Surname was not filled by OCR");
});

When("I continue to the next wizard step", () => {
  enrolmentWizard.next();
});

When("I go back one wizard step", () => {
  enrolmentWizard.back();
});

Then("the wizard total to pay today should be {string}", (amount) => {
  I.waitForElement({ css: '[data-testid="wizard-total-bar"]' }, 5);
  I.see(amount, { css: '[data-testid="wizard-total"]' });
});

Then("I should see the receipt with the PDF and WhatsApp sharing options", () => {
  I.waitForText("Detalhes do pagamento", 5);
  I.seeElement({ css: '[data-testid="receipt-pdf"]' });
  I.seeElement({ css: '[data-testid="receipt-share-whatsapp"]' });
  I.seeElement({ css: '[data-testid="receipt-deliveries"]' });
});

When("I finish the registration", () => {
  enrolmentWizard.finish();
});

When("I close the wizard", () => {
  enrolmentWizard.close();
});

When("I register the student {string} {string} through the wizard", (firstName, surname) => {
  enrolmentWizard.registerStudent(firstName, surname);
  I.waitForLocalStorageContaining(MOCK_STORAGE_KEY, `${firstName}`);
});

Then("the review step should show {string}", (text) => {
  // Not the step counter: existing students have fewer steps.
  I.waitForText("Revisão e pagamento", 5);
  I.seeTextNormalized(text);
});

Then(/^searching for "([^"]*)" should find (\d+) students?$/, (query, count) => {
  searchPalette.open();
  searchPalette.search(query);
  searchPalette.seeResultCount(Number(count));
  I.pressKey("Escape");
});
