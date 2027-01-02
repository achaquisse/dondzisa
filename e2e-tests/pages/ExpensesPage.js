const { I } = inject();

class ExpensesPage {
  fields = {
    description: 'input[placeholder="Ex.: Renda de Novembro"]',
    amount: { pw: 'role=spinbutton[name="Valor (MT)"]' },
  };

  openNewExpense() {
    I.clickButtonMatching("^receipt_long Registar despesa$");
    I.waitInUrl("modal=new-expense", 5);
  }

  markUnpaid() {
    I.clickButtonMatching("Por pagar \\(dívida\\)");
  }

  fill(description, amount) {
    I.fillField(this.fields.description, description);
    I.fillField(this.fields.amount, amount);
  }

  submit() {
    I.clickButtonMatching("^check Registar despesa$");
  }

  /** Registers a paid expense; `recurring` repeats it every month. */
  register({ category, description, amount, date, recurring }) {
    I.openPath("/expenses?modal=new-expense");
    I.waitForText("Paga, por pagar ou recorrente", 5);
    I.selectOption({ pw: "role=combobox[name=/^Categoria/]" }, category);
    this.fill(description, amount);
    I.fillDate('role=textbox[name="Data de pagamento"s]', date);
    if (recurring) I.checkOption({ pw: 'role=checkbox[name="Despesa recorrente"s]' });
    this.submit();
    I.seeToast("Despesa registada como paga");
    I.waitForSaved();
  }

  openCategoryHistory(category, path) {
    I.openPath(path);
    I.clickButtonMatching(category);
    I.waitForText("Histórico da categoria", 5);
  }

  seeHistory(count, title) {
    I.waitNumberOfVisibleElements(".m-row-history", count, 5);
    I.see(title, ".m-row-history");
  }

  openTab(tab) {
    const tabs = { Resumo: "", "Todas as despesas": "?tab=list", Recorrentes: "?tab=rec" };
    I.openPath(`/expenses${tabs[tab]}`);
    I.waitForText("Pagamentos, compras, salários e serviços", 10);
  }
}

export default ExpensesPage;
