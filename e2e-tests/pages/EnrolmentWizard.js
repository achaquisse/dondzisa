const { I } = inject();

class EnrolmentWizard {
  fields = {
    firstName: 'input[placeholder="Ex.: Ana Maria"]',
    surname: 'input[placeholder="Ex.: Macamo"]',
  };

  open() {
    I.openPath("/students/new");
    I.waitForText("Passo 1 de 5", 10);
  }

  documentImage = "fixtures/document.png";

  ocrFirstNames = ["Ellen Nonsa", "Abdul Gafur Omar", "Graça Luísa", "Tomás Ernesto"];

  photographDocument() {
    I.attachFile('input[name="doc-front"]', this.documentImage);
    I.waitForText("Refazer", 5);
    I.attachFile('input[name="doc-back"]', this.documentImage);
    I.waitForText("campos preenchidos por OCR", 10);
  }

  takeProfilePhoto() {
    I.attachFile('input[name="student-photo"]', this.documentImage);
    I.waitForText("Repetir", 5);
  }

  async grabPersonalData() {
    I.waitForText("Passo 2 de 5", 5);
    return {
      firstName: await I.grabValueFrom(this.fields.firstName),
      surname: await I.grabValueFrom(this.fields.surname),
    };
  }

  skipDocument() {
    I.clickButtonMatching("^Continuar sem documento");
    I.waitForText("Passo 2 de 5", 5);
  }

  fillPersonalData(firstName, surname) {
    I.fillField(this.fields.firstName, firstName);
    I.fillField(this.fields.surname, surname);
  }

  /** On the class step the button reads "Saltar" or "Manter turmas" when no class is chosen. */
  next() {
    I.clickButtonMatching("^(Continuar|Saltar|Manter turmas) arrow_forward$");
  }

  back() {
    I.clickButtonMatching("^arrow_back Voltar$");
  }

  /** Step 4: the class cards read "Turma A · 17:00 Ter · Qui · …". */
  chooseClass(label) {
    I.waitForText("Passo 4 de 5", 5);
    I.clickButtonMatching(`^${label} `);
  }

  finish() {
    I.clickButtonMatching("^Matricular estudante");
  }

  close() {
    I.click({ pw: 'role=button[name="close"s] >> nth=0' });
  }

  /** Switches the wizard to enrolling a student who is already registered. */
  chooseExistingMode() {
    I.clickButtonExactly("Estudante existente");
    I.waitForText("Que estudante vai matricular?", 5);
  }

  chooseYear(year) {
    I.click(`[data-testid="enrol-year-${year}"]`);
  }

  chooseExistingStudent(name) {
    I.fillField('input[aria-label="Pesquisar estudante"]', name);
    I.click({ pw: `[data-testid^="renew-student-"]:has-text("${name}") >> nth=0` });
  }

  confirmRenewal() {
    I.clickButtonMatching("^Confirmar matrícula");
  }

  registerStudent(firstName, surname) {
    this.skipDocument();
    this.fillPersonalData(firstName, surname);
    this.next();
    I.waitForText("Passo 3 de 5", 5);
    this.next();
    I.waitForText("Passo 4 de 5", 5);
    this.next();
    I.waitForText("Passo 5 de 5", 5);
    this.finish();
    I.seeToast("Estudante matriculado");
  }
}

export default EnrolmentWizard;
