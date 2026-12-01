const { I } = inject();

class SearchPalette {
  input = 'input[placeholder="Procurar estudantes (nome, código, BI, telefone) ou turmas…"]';
  resultPattern = "keyboard_return$";

  open() {
    // A student profile may be open (e.g. right after registering one).
    I.pressKey("Escape");
    I.clickButtonMatching("Procurar estudante");
    I.waitForElement(this.input, 5);
  }

  search(query) {
    I.fillField(this.input, query);
    I.waitInUrl("search=", 5);
  }

  seeResultCount(count) {
    I.waitButtonCount(this.resultPattern, count, "body", 5);
  }

  select(name) {
    I.click({ pw: `role=button[name=/${name}.*keyboard_return$/]` });
  }
}

export default SearchPalette;
