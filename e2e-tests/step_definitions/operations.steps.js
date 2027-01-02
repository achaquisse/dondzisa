import assert from "node:assert/strict";

const { I, attendancePage, gradesPage, coursesPage, paymentsPage, expensesPage, searchPalette, settingsPage } = inject();

Then("I should see the dashboard cards:", (table) => {
  for (const [card] of table.parse().raw()) I.waitForText(card.trim(), 10, "main");
});

When("I click the dashboard card {string}", (card) => {
  I.click({ pw: `main >> text="${card}"` });
});

// ---------------------------------------------------------------- class pages

Given("I open the class {string} on the {string} tab", (name, tab) => {
  coursesPage.openClass(name, tab);
});

When("I open the {string} tab of the class", (tab) => {
  coursesPage.selectTab(tab);
});

When("I switch to the class {string} at {string}", (name, time) => {
  attendancePage.selectClass(name, time);
});

When("I open the student {string} of the class", (student) => {
  gradesPage.openStudent(student);
});

When("I open the {string} section of the student panel", (section) => {
  I.click({ pw: `[role=dialog] .cw-seg >> role=button[name=/${section}/]` });
});

When("I mark the session {string} as {string} in the student panel", (date, mark) => {
  attendancePage.markSession(date, mark);
});

When("I change the {string} grade to {string} in the student panel", (label, value) => {
  gradesPage.fillStudentGrade(label, value);
});

Then("the student panel should show {string}", (text) => {
  I.see(text, "[role=dialog]");
});

Then("I should see {string} in the grade entry", (student) => {
  I.seeElement({ pw: `.cw-entry:has(strong:text-is("${student}")) input` });
});

When("I select the assessment {string}", (label) => {
  gradesPage.selectAssessment(label);
});

Then("the assessments offered should be {string}", async (labels) => {
  const offered = await I.grabAssessmentTypes();
  const expected = labels.split(",").map((label) => label.trim());
  assert.deepEqual(
    offered.map((label) => expected.find((name) => label.startsWith(name)) ?? label),
    expected,
    `Assessments offered: ${offered.join(" | ")}`,
  );
});

When("I mark {string} as {string}", (student, mark) => {
  attendancePage.mark(student, mark);
});

When("I go to the previous class session", () => {
  attendancePage.previousSession();
});

When("I go to the next class session", () => {
  attendancePage.nextSession();
});

When("I open the attendance report of {string}", (student) => {
  attendancePage.openStudentReport(student);
});

When("I open {string} in the class report", (student) => {
  attendancePage.openStudentInClassReport(student);
});

Then("the attendance counter {string} should be {int}", async (label, expected) => {
  assert.equal(await attendancePage.grabCounter(label), expected);
});

When("I enter the grade {string} in {string} for {string}", (value, assessment, student) => {
  gradesPage.enterGrade(student, assessment, value);
});

Then("the grade row of {string} should show {string}", async (student, text) => {
  const row = await gradesPage.grabRow(student);
  assert.ok(row.includes(text), `Grade row of ${student} does not show "${text}": ${row}`);
});

Then("the {string} grade of {string} should not be {string}", async (assessment, student, value) => {
  assert.notEqual(await gradesPage.grabGrade(student, assessment), value);
});

Then("the {string} grade of {string} should be {string}", async (assessment, student, value) => {
  assert.equal(await gradesPage.grabGrade(student, assessment), value);
});

Then("the payments tab {string} should show {int}", (tab, count) => {
  I.seeButtonMatching(`^${tab} ${count}$`);
});

When("I click the payments tab {string}", (tab) => {
  paymentsPage.clickTab(tab);
});

When("I pay the first overdue fee of {string}", (student) => {
  paymentsPage.openPaymentDialogFor(student);
  paymentsPage.pay();
});

When("I apply a discount of {string} with the reason {string}", (value, reason) => {
  // Turn the discount on only if it is still off.
  I.executeScript(() => {
    const input = document.querySelector(".disc:not(.disc-on) .disc-toggle input");
    if (input) input.click();
  });
  if (value.endsWith("%")) {
    I.click({ pw: '.disc-kind button:text-is("%")' });
    I.fillField({ css: ".disc-value" }, value.slice(0, -1));
  } else {
    I.click({ pw: '.disc-kind button:text-is("MTn")' });
    I.fillField({ css: ".disc-value" }, value);
  }
  I.fillField({ css: ".disc-reason input" }, reason);
});

When("I pay the first overdue fee of {string} and a discount of {string} for {string}", (student, value, reason) => {
  paymentsPage.openPaymentDialogFor(student);
  // Turn the discount on only if it is still off.
  I.executeScript(() => {
    const input = document.querySelector(".disc:not(.disc-on) .disc-toggle input");
    if (input) input.click();
  });
  I.click({ pw: '.disc-kind button:text-is("%")' });
  I.fillField({ css: ".disc-value" }, value.replace("%", ""));
  I.fillField({ css: ".disc-reason input" }, reason);
  paymentsPage.pay();
});

When("I cancel the first overdue fee of {string} because of {string}", (student, reason) => {
  paymentsPage.cancelFeeOf(student, reason);
});

When("I open the payment dialog for the first overdue fee", () => {
  paymentsPage.openFirstPaymentDialog();
});

Then("I should see the receipt for {string}", (student) => {
  I.waitInUrl("modal=receipt", 5);
  I.waitForText("Detalhes do pagamento", 5);
  I.dontSee("Método");
  I.see(student);
  I.see("Partilhar PDF");
});

Then("I should see the receipt for {string} paid", (student) => {
  I.waitInUrl("modal=receipt", 5);
  I.waitForText("Detalhes do pagamento", 5);
  I.see(student);
  I.see("Pago");
  I.see("Partilhar PDF");
});

When("I close the receipt", () => {
  I.clickLastButtonExactly("close");
  I.waitUrlNotContaining("modal=", 5);
});

When("I search fees for {string}", (query) => {
  paymentsPage.search(query);
});

Then("I should see {int} fees to pay", (count) => {
  I.waitButtonCount("^Pagar$", count, "main");
});

When("I open the new expense form", () => {
  expensesPage.openNewExpense();
});

When("I fill the expense description {string} and amount {string}", (description, amount) => {
  expensesPage.fill(description, amount);
});

When("I mark the expense as unpaid", () => {
  expensesPage.markUnpaid();
});

When("I submit the expense form", () => {
  expensesPage.submit();
});

When("I open the history of the category {string} from {string}", (category, path) => {
  expensesPage.openCategoryHistory(category, path);
});

Then("the category history should list {int} expenses like {string}", (count, title) => {
  expensesPage.seeHistory(count, title);
});

When("I open the global search", () => {
  searchPalette.open();
});

When("I search for {string}", (query) => {
  searchPalette.search(query);
});

Then("I should see {int} search results", (count) => {
  searchPalette.seeResultCount(count);
});

Then("I should see the search result {string}", (name) => {
  I.seeButtonMatching(`${name}.*keyboard_return$`);
});

When("I select the search result {string}", (name) => {
  searchPalette.select(name);
});

Then("I should see the search box", () => {
  I.waitForElement(searchPalette.input, 5);
});

When("I invite {string} as a teacher of {string}", (email, classLabel) => {
  settingsPage.inviteTeacher(email, classLabel);
});

When("the platform administration sets up the email of the centre", () => {
  I.setUpCentreEmail("omniscience-matola", "centro@omniscience.co.mz");
});

When("I assign the class {string} to {string}", (classLabel, user) => {
  settingsPage.assignClass(user, classLabel);
});

When("I open the access of the user {string}", (user) => {
  settingsPage.openUser(user);
});

When("I give the user the role {string} in the centre {string}", (role, centreSlug) => {
  I.selectUserCentreRole(centreSlug, role);
});

Then("the user should have access to the centres {string}", async (slugs) => {
  await I.seeUserCentres(slugs.split(", "));
});

Then("I should see {int} class(es)", (count) => {
  I.waitButtonCount("\\d{2}:\\d{2}–\\d{2}:\\d{2}", count, "main");
});
