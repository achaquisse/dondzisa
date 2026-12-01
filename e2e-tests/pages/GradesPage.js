const { I } = inject();

class GradesPage {
  enterGrade(student, column, value) {
    I.fillGrade(student, column, value);
  }

  async grabRow(student) {
    return I.grabGradeRowText(student);
  }

  async grabGrade(student, column) {
    return I.grabGradeValue(student, column);
  }

  save() {
    I.clickButtonExactly("Guardar notas");
  }
}

export default GradesPage;
