import { actor } from "codeceptjs";
import { userFor } from "./support/testData.js";

export default function () {
  return actor({
    signInAs(persona) {
      const user = userFor(persona);
      this.amOnPage("/login");
      this.waitForText("Iniciar sessão", 15);
      this.click({ role: "button", name: "Continuar com Google" });
      this.waitForText("Escolha uma conta", 5);
      this.click({ role: "button", name: user.email });
      this.waitInUrl("/dashboard", 15);
      this.seeToast(`Bem-vindo, ${user.firstName}`);
    },
  });
}
