import assert from "node:assert/strict";
import { scenario } from "../support/context.js";
import { flow, users, userFor } from "../support/testData.js";

const { I, shell, settingsPage, coursesPage, enrolmentWizard, paymentsPage, expensesPage } = inject();

const REPORT_TABS = {
  Facturação: "fin",
  Despesas: "desp",
  Inscrições: "insc",
  Desistências: "desist",
  Académico: "acad",
};

const list = (text) =>
  text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const keyValues = (table) => Object.fromEntries(table.parse().raw().map(([key, value]) => [key.trim(), value.trim()]));

const rowsOf = (table) => table.parse().hashes();

// ---------------------------------------------------------------- clock

Given("today is {string}", (date) => {
  flow.today = date;
  // Midday in Maputo, so the date is the same in every time zone the app uses.
  I.freezeClock(`${date}T12:00:00+02:00`);
});

// ---------------------------------------------------------------- centre and access

When("I create the centre {string} in {string}", (name, place) => {
  settingsPage.createCentre({ name, place, nuit: flow.centre.nuit, managerEmail: scenario.user.email });
});

Then("the centre {string} should show {string}", async (name, text) => {
  settingsPage.openCentres();
  const card = await I.grabCentreCardText(name);
  assert.ok(card.replace(/\s+/g, " ").includes(text), `Centre card of ${name} does not show "${text}": ${card}`);
});

// Platform administrators create centres in /administrator and name the
// Gestor principal (by default the signed-in user).
function createFlowCentre(managerEmail = scenario.user.email) {
  settingsPage.createCentre({ ...flow.centre, managerEmail });
  I.seeToast("Centro criado");
  I.openPath("/dashboard");
  I.waitForSaved();
}

Given("the centre {string} has been created", (name) => {
  assert.equal(name, flow.centre.name, "Only the flow centre can be created this way");
  createFlowCentre();
});

When("I give {string} the role {string} in the centre {string}", (user, role, name) => {
  assert.equal(name, flow.centre.name);
  if (role === "Gestor principal") {
    // Only platform administrators choose a centre's Gestor principal.
    const member = Object.values(users).find((candidate) => candidate.name === user);
    assert.ok(member, `Unknown user ${user}`);
    settingsPage.setCentreManager(name, member.email);
    I.seeToast("Centro actualizado");
    I.openPath("/dashboard");
    I.waitForSaved();
    return;
  }
  settingsPage.setUserRole(user, flow.centre.slug, role);
  I.seeToast("Acesso actualizado");
  I.waitForSaved();
  I.pressKey("Escape");
});

When("I sign in again as {string}", (persona) => {
  assert.ok(scenario.user, "Nobody is signed in");
  shell.signOut(scenario.user.name);
  I.waitForText("Iniciar sessão", 10);
  scenario.user = userFor(persona);
  I.signInAs(persona);
});

function switchToFlowCentre() {
  shell.openCentreSwitcher();
  I.waitForText("Mudar de centro", 5);
  I.clickButtonMatching(`^[A-Z]{2} ${flow.centre.name} `);
  I.waitForElement({ css: `button[data-centre="${flow.centre.place}"]` }, 10);
}

Given("{string} manages the new centre {string}", (persona, name) => {
  assert.equal(name, flow.centre.name);
  createFlowCentre(userFor(persona).email);
  shell.signOut(scenario.user.name);
  I.waitForText("Iniciar sessão", 10);
  scenario.user = userFor(persona);
  I.signInAs(persona);
  switchToFlowCentre();
  settingsPage.setEnrolmentFee(flow.centre.fee);
});

Given("I manage the new centre {string}", (name) => {
  assert.equal(name, flow.centre.name);
  createFlowCentre();
  switchToFlowCentre();
  settingsPage.setEnrolmentFee(flow.centre.fee);
});

// ---------------------------------------------------------------- courses, rooms and classes

When("I register the course {string} with the levels {string}", (name, levels) => {
  settingsPage.openCatalog();
  settingsPage.registerCourse(name, levels);
});

When("I open the new course form", () => {
  settingsPage.openCatalog();
  I.clickButtonExactly("Registar curso");
});

Then("the course form should have the field {string}", (label) => {
  I.seeElement({ pw: `role=dialog[name="Registar curso"] >> text="${label}"` });
});

When("I configure the assessment plan of {string}:", (course, table) => {
  const rows = rowsOf(table).map((row) => ({
    type: row.Tipo,
    count: Number(row.Quantidade),
    weight: Number(row.Peso),
  }));
  settingsPage.configureAssessmentPlan(course, rows);
});

Then("the course {string} should show {string}", async (name, text) => {
  const card = await I.grabCatalogCardText(name, "Configurar testes");
  assert.ok(card.replace(/\s+/g, " ").includes(text), `Course card of ${name} does not show "${text}": ${card}`);
});

When("I register the room {string} with a capacity of {int} students", (name, capacity) => {
  settingsPage.openCatalog();
  settingsPage.registerRoom(name, capacity);
});

Then("the room {string} should show {string}", async (name, text) => {
  const card = await I.grabCatalogCardText(name, "Editar");
  assert.ok(card.replace(/\s+/g, " ").includes(text), `Room card of ${name} does not show "${text}": ${card}`);
});

When("I create the class {string} with:", (name, table) => {
  const fields = keyValues(table);
  coursesPage.createClass({
    name,
    course: fields.Curso,
    teacher: fields.Professor,
    room: fields.Sala,
    startTime: fields["Início da aula"],
    endTime: fields["Fim da aula"],
    days: fields["Dias da semana"],
    startDate: fields["Data de início"],
    endDate: fields["Data de fim"],
  });
});

Then("the class list should show {string}", (text) => {
  I.waitForSaved();
  coursesPage.open();
  I.seeTextNormalized(text);
});

function createFlowCatalogue() {
  settingsPage.openCatalog();
  settingsPage.registerCourse(flow.course.name, flow.course.levels);
  settingsPage.configureAssessmentPlan(flow.course.name, flow.assessments);
  I.seeToast("Plano de avaliação actualizado");
  settingsPage.registerRoom(flow.room.name, flow.room.capacity);
  I.waitForSaved();
  coursesPage.createClass(flow.class);
  I.seeToast("Turma criada");
  I.waitForSaved();
}

Given("the course, the room and the class of the academic flow exist", () => {
  createFlowCatalogue();
});

// ---------------------------------------------------------------- enrolment

// The wizard offers only classes that have not ended: students are enrolled
// on the first day of the class (the browser clock of the flow is after it).
const enrolOnClassStart = () => I.freezeClock(`${flow.class.startDate}T12:00:00+02:00`);
const backToFlowClock = () => I.freezeClock(`${flow.today}T12:00:00+02:00`);

When("I start enrolling the student {string} {string} in the class {string}", (firstName, surname, label) => {
  enrolOnClassStart();
  enrolmentWizard.open();
  enrolmentWizard.skipDocument();
  enrolmentWizard.fillPersonalData(firstName, surname);
  enrolmentWizard.next();
  I.waitForText("Passo 3 de 5", 5);
  enrolmentWizard.next();
  enrolmentWizard.chooseClass(label);
  enrolmentWizard.next();
  I.waitForText("Passo 5 de 5", 5);
});

Given("the student of the academic flow is enrolled in its class", () => {
  const { firstName, surname } = flow.student;
  enrolOnClassStart();
  enrolmentWizard.open();
  enrolmentWizard.skipDocument();
  enrolmentWizard.fillPersonalData(firstName, surname);
  enrolmentWizard.next();
  I.waitForText("Passo 3 de 5", 5);
  enrolmentWizard.next();
  enrolmentWizard.chooseClass(`${flow.class.name} · ${flow.class.startTime}`);
  enrolmentWizard.next();
  I.waitForText("Passo 5 de 5", 5);
  enrolmentWizard.finish();
  I.seeToast("Estudante matriculado");
  I.waitForSaved();
  backToFlowClock();
});

// ---------------------------------------------------------------- tuition fees

When("I open the fees of {string}", (student) => {
  I.waitForSaved();
  I.openPath(`/payments?tab=all&q=${encodeURIComponent(student)}`);
  I.seeHeading("Mensalidades");
});

Then("the monthly fees of {string} should be {string}", async (student, expected) => {
  const fees = await I.grabFeeDescriptions(student);
  assert.deepEqual(fees, list(expected), `Monthly fees of ${student}`);
});

Then("{string} should have {int} monthly fee(s) to pay", async (student, count) => {
  assert.equal(await I.grabUnpaidFeeCount(student), count, `Unpaid fees of ${student}`);
});

When("I pay the monthly fees of {string} one by one", async (student) => {
  const unpaid = await I.grabUnpaidFeeCount(student);
  assert.ok(unpaid > 0, `${student} has no monthly fees to pay`);
  for (let left = unpaid; left > 0; left--) {
    paymentsPage.openPaymentDialogFor(student);
    paymentsPage.pay();
    I.seeToast("Pagamento registado");
    I.waitInUrl("modal=receipt", 5);
    I.waitForText("Detalhes do pagamento", 5);
    I.clickLastButtonExactly("close");
    I.waitUrlNotContaining("modal=", 5);
    assert.equal(await I.grabUnpaidFeeCount(student), left - 1, "Each payment settles exactly one fee");
  }
});

Then("every monthly fee of {string} should be paid", async (student) => {
  const rows = await I.grabFeeRowTexts(student);
  assert.ok(rows.length > 0, `No fees listed for ${student}`);
  for (const row of rows) assert.match(row, /Pago/, `Fee not paid: ${row}`);
});

// ---------------------------------------------------------------- attendance

When("I open the attendance screen", () => {
  I.openPath("/attendance");
  I.seeHeading("Presenças");
});

When("I open the attendance of the class {string}", (name) => {
  I.openPath("/attendance");
  I.seeHeading("Presenças");
  // Without a class in the URL the screen does not load the roster (known defect), so pick it.
  I.clickButtonMatching(`^${name} `);
});

When("I record the attendance of {string} for every class session, absent on {string}", async (student, dates) => {
  scenario.sessions = await I.recordAttendanceForEverySession(student, list(dates));
  I.waitForSaved();
});

Then("{int} class sessions should have been recorded, from {string} to {string}", (count, first, last) => {
  const sessions = scenario.sessions || [];
  assert.equal(sessions.length, count, `Recorded sessions: ${sessions.join(", ")}`);
  assert.equal(sessions[0], first);
  assert.equal(sessions[sessions.length - 1], last);
  assert.ok(sessions.every((date) => ["2", "4"].includes(String(new Date(`${date}T12:00:00Z`).getUTCDay()))));
});

Then("I should see {string} in the attendance roster", (student) => {
  I.waitForAttendanceRow(student);
});

When("I open the class attendance report", () => {
  I.clickButtonExactly("Relatório da turma");
  I.waitForText("Assiduidade da turma", 5);
});

Then("the attendance report should show {string}", (text) => {
  I.seeTextNormalized(text);
});

// ---------------------------------------------------------------- grades

When("I open the grades of the class {string}", (name) => {
  I.openPath("/grades");
  I.seeHeading("Avaliações e exames");
  I.clickButtonMatching(`^${name} `);
});

When("I open the grades screen", () => {
  I.openPath("/grades");
  I.seeHeading("Avaliações e exames");
});

When("I enter the grades of {string}:", (student, table) => {
  for (const [column, value] of table.parse().raw()) I.fillGrade(student, column.trim(), value.trim());
});

Then("the {string} grade of {string} should be empty", async (column, student) => {
  assert.equal(await I.grabGradeValue(student, column), "");
});

Then("the grade sheet should show the columns {string}", (columns) => {
  for (const column of list(columns)) I.see(column, "main");
});

// ---------------------------------------------------------------- reports

When("I open the report {string} from {string} to {string}", (tab, from, to) => {
  assert.ok(REPORT_TABS[tab], `Unknown report tab "${tab}"`);
  I.waitForSaved();
  I.openPath(`/reports/${REPORT_TABS[tab]}?from=${from}&to=${to}`);
  I.seeHeading("Relatórios");
});

Then("the report should show {string}", (text) => {
  I.seeTextNormalized(text);
});

Then("the report should not show {string}", async (text) => {
  const body = (await I.grabTextFrom("main")).replace(/\s+/g, " ");
  assert.ok(!body.includes(text), `The report shows "${text}"`);
});

// ---------------------------------------------------------------- expenses

When("I register the expenses:", (table) => {
  for (const row of rowsOf(table))
    expensesPage.register({
      date: row.Data,
      category: row.Categoria,
      description: row["Descrição"],
      amount: row.Valor,
      recurring: row.Recorrente === "sim",
    });
});

When("I open the expenses tab {string}", (tab) => {
  expensesPage.openTab(tab);
});

Then("the expenses screen should show {string}", (text) => {
  I.seeTextNormalized(text);
});

When("I open the expense category settings", () => {
  expensesPage.openTab("Todas as despesas");
  I.clickButtonMatching("Categorias");
});

When("I register the expense category {string}", (name) => {
  I.clickButtonMatching("Nova categoria");
  I.fillField({ pw: 'role=textbox[name="Nome"s]' }, name);
  I.clickButtonMatching("^(check )?(Registar|Guardar)");
  I.seeToast("Categoria");
});

Then("the expense form should offer the category {string}", (name) => {
  I.openPath("/expenses?modal=new-expense");
  I.seeElement({ pw: `role=combobox[name=/^Categoria/] >> option:text-is("${name}")` });
});
