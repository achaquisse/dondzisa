const { I } = inject();

class StudentsPage {
  rowPattern = "STU\\d{5}";


  statusValues = {
    Todos: "all",
    "Em dia": "ok",
    "Em atraso": "late",
    Desistentes: "drop",
    "Concluídos": "done",
  };

  filterByStatus(status) {
    I.selectOption({ pw: 'main select[aria-label="Estado"]' }, this.statusValues[status]);
  }

  selectClass(label) {
    I.selectOption({ pw: 'main select[aria-label="Turma"]' }, label);
  }

  changePageSize(label) {
    I.selectOption({ pw: 'main select:has(option:text-is("10 por página"))' }, label);
  }

  nextPage() {
    I.click({ pw: 'main >> role=button[name="chevron_right"s] >> nth=-1' });
  }

  sortBy(column) {
    I.clickButtonMatching(`^${column} (arrow_upward|arrow_downward|unfold_more)$`);
  }

  seeRowCount(count) {
    I.waitButtonCount(this.rowPattern, count, "main");
  }

  async grabRowTexts() {
    return I.grabButtonTextsMatching(this.rowPattern, "main");
  }

  open(name) {
    I.click({ pw: `main >> role=button[name=/${name}/]` });
    this.seeProfile(name);
  }

  seeProfile(name) {
    I.waitForText("Perfil do estudante", 10);
    I.waitForText(name, 5);
  }

  closeProfile() {
    I.click({ pw: 'role=button[name="close"s]' });
  }
}

export default StudentsPage;
