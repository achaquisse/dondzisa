const { I } = inject();

class PaymentsPage {
  searchField = 'input[placeholder="Procurar estudante, código ou mês…"]';

  tab(label) {
    return `^${label} \\d+$`;
  }

  clickTab(label) {
    I.clickButtonMatching(this.tab(label));
  }

  async grabTabCount(label) {
    const text = await I.grabTextFrom({ pw: `main >> role=button[name=/^${label} \\d+$/]` });
    return Number(text.replace(/\D+/g, ""));
  }

  openFirstPaymentDialog() {
    I.clickButtonExactly("Pagar");
    I.waitForText("Registar pagamento", 5);
  }

  openPaymentDialogFor(student) {
    I.click({
      pw: `main div:has(> button:has-text("${student}")):has(button:text-is("Pagar")) >> role=button[name="Pagar"s] >> nth=0`,
    });
    I.waitForText("Registar pagamento", 5);
    I.waitForText(student, 5);
  }

  pay() {
    I.clickButtonMatching("Confirmar pagamento");
  }

  closeDialog() {
    I.pressKey("Escape");
    I.wait(0.3);
    I.dontSeeInCurrentUrl("modal=");
  }

  search(query) {
    I.fillField(this.searchField, query);
  }
}

export default PaymentsPage;
