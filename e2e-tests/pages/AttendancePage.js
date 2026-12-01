const { I } = inject();

class AttendancePage {
  markAllPresent() {
    I.clickButtonExactly("Todos presentes");
  }

  mark(student, code) {
    I.markAttendance(student, code);
  }

  previousSession() {
    I.click({ role: "button", name: "Aula anterior" });
  }

  nextSession() {
    I.click({ role: "button", name: "Aula seguinte" });
  }

  openStudentInClassReport(student) {
    I.click({ pw: `[role=dialog] .attr-student:text-is("${student}")` });
  }

  openStudentReport(student) {
    I.click({ role: "button", name: `Ver assiduidade de ${student}` });
  }

  selectClass(name, schedule) {
    I.click({ role: "button", name: `${name} ${schedule}` });
  }

  async grabCounter(label) {
    return I.grabAttendanceCounter(label);
  }
}

export default AttendancePage;
