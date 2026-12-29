const { I } = inject();

/** Definições (users' access per centre, courses and rooms) and centre administration. */
class SettingsPage {
  /** Courses and rooms of the current centre (Definições → Cursos e salas). */
  openCatalog() {
    I.openPath("/settings/catalog");
    I.waitForText("Registar curso", 10);
  }

  /** Centres are managed by platform administrators in /administrator. */
  openCentres() {
    I.openPath("/administrator");
    I.waitForText("Novo centro", 10);
  }

  createCentre({ name, place, nuit, managerEmail }) {
    this.openCentres();
    I.clickButtonExactly("Novo centro");
    I.waitForText("Gestor principal", 5);
    I.fillField({ pw: 'role=dialog >> role=textbox[name="Nome"s]' }, name);
    I.fillField({ pw: 'role=dialog >> role=textbox[name="Localização"s]' }, place);
    if (nuit) I.fillField({ pw: 'role=dialog >> role=textbox[name="NUIT"s]' }, nuit);
    I.fillField({ pw: 'role=group[name="Gestor principal"] >> role=textbox[name="Email"s]' }, managerEmail);
    I.clickButtonExactly("Criar centro");
  }

  /** The annual enrolment fee of the current centre (Definições → Matrícula, Gestor principal). */
  setEnrolmentFee(fee) {
    I.openPath("/settings/enrolment");
    I.waitForElement({ css: '[data-testid="enrol-fee"]' }, 10);
    I.fillField({ css: '[data-testid="enrol-fee"]' }, String(fee));
    I.pressKey("Enter");
    I.seeToast("Taxa de matrícula actualizada");
    I.waitForSaved();
  }

  /** Hands the centre to another Gestor principal (the previous one becomes Secretaria). */
  setCentreManager(name, email) {
    this.openCentres();
    I.click({ pw: `role=article[name="${name}"] >> role=button[name="Editar"s]` });
    I.fillField({ pw: 'role=group[name="Gestor principal"] >> role=textbox[name="Email"s]' }, email);
    I.clickButtonExactly("Guardar alterações");
  }

  openUsersOfAllCentres() {
    I.openPath("/settings");
    I.waitForText("Cada utilizador tem um papel por centro", 10);
    I.selectOption({ pw: "main select >> nth=1" }, "Todos os centros");
  }

  setUserRole(user, centreSlug, role) {
    this.openUsersOfAllCentres();
    I.clickButtonMatching(`^[A-Z]{2} ${user} `);
    I.waitForText("Acesso por centro", 5);
    I.selectUserCentreRole(centreSlug, role);
  }

  registerCourse(name, levels, { price = 400, months = 3 } = {}) {
    I.clickButtonExactly("Registar curso");
    I.fillField({ pw: 'role=dialog[name="Registar curso"] >> role=textbox[name="Nome"s]' }, name);
    I.fillField({ pw: 'role=dialog[name="Registar curso"] >> [data-testid="course-price"]' }, String(price));
    I.fillField({ pw: 'role=dialog[name="Registar curso"] >> [data-testid="course-months"]' }, String(months));
    I.fillField({ pw: 'role=dialog[name="Registar curso"] >> role=textbox[name="Níveis"s]' }, levels);
    I.click({ pw: 'role=dialog[name="Registar curso"] >> role=button[name="Registar"s]' });
    I.seeToast("Curso guardado");
  }

  /** plan: { types: [{ name, count }], examWeight } */
  configureAssessmentPlan(course, plan) {
    I.openCourseTests(course);
    I.waitForText("Igual para todas as turmas do curso", 5);
    I.fillAssessmentPlan(plan);
    I.clickButtonExactly("Guardar plano");
  }

  registerRoom(name, capacity) {
    I.clickButtonExactly("Registar sala");
    I.fillField({ pw: 'role=dialog[name="Registar sala"] >> role=textbox[name="Nome"s]' }, name);
    I.fillField({ pw: 'role=dialog[name="Registar sala"] >> role=spinbutton[name="Capacidade"s]' }, String(capacity));
    I.click({ pw: 'role=dialog[name="Registar sala"] >> role=button[name="Registar"s]' });
    I.seeToast("Sala guardada");
  }
}

export default SettingsPage;
