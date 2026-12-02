import assert from "node:assert/strict";

const { I, attendancePage, gradesPage, paymentsPage, expensesPage, searchPalette } = inject();

Then("I should see the dashboard cards:", (table) => {
  for (const [card] of table.parse().raw()) I.waitForText(card.trim(), 10, "main");
});

When("I click the dashboard card {string}", (card) => {
  I.click({ pw: `main >> text="${card}"` });
});

When("I select the class card {string} scheduled {string}", (name, schedule) => {
  attendancePage.selectClass(name, schedule);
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

When("I enter the grade {string} in {string} for {string}", (value, column, student) => {
  gradesPage.enterGrade(student, column, value);
});

Then("the grade row of {string} should show {string}", async (student, text) => {
  const row = await gradesPage.grabRow(student);
  assert.ok(row.includes(text), `Grade row of ${student} does not show "${text}": ${row}`);
});

Then("the {string} grade of {string} should not be {string}", async (column, student, value) => {
  assert.notEqual(await gradesPage.grabGrade(student, column), value);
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
