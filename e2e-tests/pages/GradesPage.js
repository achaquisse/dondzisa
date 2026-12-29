const { I } = inject();

/** Turmas → turma → Avaliações: grade entry by assessment, and the pauta. */
class GradesPage {
  selectAssessment(label) {
    I.selectAssessment(label);
  }

  enterGrade(student, assessment, value) {
    I.fillGrade(student, assessment, value);
  }

  async grabRow(student) {
    return I.grabGradeRowText(student);
  }

  async grabGrade(student, assessment) {
    return I.grabGradeValue(student, assessment);
  }

  /** The panel of one student (grades and attendance), from its name. */
  openStudent(student) {
    I.click({ pw: `main button.cw-person:has(strong:text-is("${student}"))` });
    I.waitForText(student, 5, "[role=dialog] h2");
  }

  /** In the student panel: replaces the grade labelled `label` ("Exame final"). */
  fillStudentGrade(label, value) {
    I.fillField({ pw: `[role=dialog] input[aria-label$="${label}"]` }, String(value));
    I.pressKey("Tab");
  }
}

export default GradesPage;
