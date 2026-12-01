const { I } = inject();

class LoginPage {
  path = "/login";
  noAccessPath = "/no-access";

  open() {
    I.amOnPage(this.path);
    this.seeIsDisplayed();
  }

  seeIsDisplayed() {
    I.waitInUrl(this.path, 15);
    I.waitForText("Aceda a sua escola no espaço digital.", 15);
  }

  openGooglePicker(buttonName = "Continuar com Google") {
    I.click({ role: "button", name: buttonName });
    I.waitForText("Escolha uma conta", 5);
  }

  pickGoogleAccount(email) {
    I.click({ role: "button", name: email });
  }

  signInWithGoogle(email) {
    this.openGooglePicker();
    this.pickGoogleAccount(email);
  }

  cancelGooglePicker() {
    I.clickButtonExactly("Cancelar");
  }

  useAnotherGoogleAccount() {
    this.openGooglePicker("Usar outra conta Google");
  }

  seeNoAccess(email) {
    I.waitForPath(this.noAccessPath, 10);
    I.waitForText("Conta sem centro associado", 10);
    I.see(`A conta ${email} não está associada a nenhum centro de explicação.`);
  }

  dontSeeCredentialFields() {
    I.dontSeeElement('input[type="email"]');
    I.dontSeeElement('input[type="password"]');
    I.dontSeeElement('input[placeholder="nome@exemplo.com"]');
  }
}

export default LoginPage;
