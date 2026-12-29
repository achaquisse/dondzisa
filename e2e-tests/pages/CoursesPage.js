import { classTabs, demoClasses } from "../support/testData.js";

const { I } = inject();

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
// The new class form starts with Monday to Friday selected.
const DEFAULT_DAYS = ["Seg", "Ter", "Qua", "Qui", "Sex"];

class CoursesPage {
  open() {
    I.openPath("/courses");
    I.seeElement({ pw: 'h1:text-matches("^(Turmas|As minhas turmas)$")' });
  }

  /**
   * Opens a class page (Turmas → turma) on one of its separators: demo
   * classes by their id, others from the class list.
   */
  openClass(name, tab = "Estudantes") {
    const view = classTabs[tab];
    if (!view) throw new Error(`Unknown class separator "${tab}"`);
    if (demoClasses[name]) {
      I.openPath(`/courses/classes/${demoClasses[name]}?view=${view}`);
    } else {
      this.open();
      I.click({ pw: `main [role=button]:has(div:text-is("${name}"))` });
      I.waitInUrl("/courses/classes/", 10);
      I.click({ pw: `role=tab[name=/${tab}/]` });
    }
    // "Estudantes" is the default separator: the URL leaves it out.
    if (view !== "alunos") I.waitInUrl(`view=${view}`, 10);
    I.seeElement({ pw: `h1:text-is("${name}")` });
  }

  selectTab(tab) {
    I.click({ pw: `role=tab[name=/${tab}/]` });
    if (classTabs[tab] !== "alunos") I.waitInUrl(`view=${classTabs[tab]}`, 10);
  }

  /** days: "Ter · Qui"; dates: YYYY-MM-DD. */
  createClass({ course, name, teacher, room, startTime, endTime, days, startDate, endDate }) {
    this.open();
    I.clickButtonMatching("^add Nova turma$");
    I.waitInUrl("modal=new-class", 5);
    I.selectOption({ pw: 'role=combobox[name="Curso"s]' }, course);
    I.fillField({ pw: 'role=textbox[name="Nível / nome"s]' }, name);
    I.selectOptionContaining('role=combobox[name="Professor"s]', teacher);
    I.selectOptionContaining('role=combobox[name="Sala"s]', room);
    I.fillField({ pw: 'role=textbox[name="Início da aula"s]' }, startTime);
    I.fillField({ pw: 'role=textbox[name="Fim da aula"s]' }, endTime);
    const wanted = days.split("·").map((day) => day.trim());
    for (const day of WEEKDAYS)
      if (DEFAULT_DAYS.includes(day) !== wanted.includes(day))
        I.click({ pw: `role=button[name="${day}"s]` });
    I.fillDate('role=textbox[name="Data de início"s]', startDate);
    I.fillDate('role=textbox[name="Data de fim"s]', endDate);
    I.clickButtonExactly("Criar turma");
  }
}

export default CoursesPage;
