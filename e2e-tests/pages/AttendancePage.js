const { I } = inject();

/** Turmas → turma → Presenças: the register of one class session. */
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

  /** Quick navigation: "Mudar de turma" lists the classes by course. */
  selectClass(name, time) {
    I.selectOptionContaining('role=combobox[name="Mudar de turma"]', `${name} · ${time}`);
  }

  async grabCounter(label) {
    return I.grabAttendanceCounter(label);
  }

  /** The student panel (from the class's student list): one session's mark. */
  markSession(dateLabel, code) {
    I.click({
      pw: `[role=dialog] [role=group][aria-label="${dateLabel}"] >> role=button[name="${code}"s]`,
    });
  }
}

export default AttendancePage;
