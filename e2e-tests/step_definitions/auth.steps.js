import assert from "node:assert/strict";
import { scenario } from "../support/context.js";

const { I, loginPage, shell } = inject();

Given("I am on the login page", () => {
  loginPage.open();
});

When("I sign in with the Google account {string}", (email) => {
  loginPage.signInWithGoogle(email);
});

Given("I signed in with the Google account {string}", (email) => {
  loginPage.signInWithGoogle(email);
  if (email === "ana.macamo@gmail.com") loginPage.seeNoAccess(email);
  else I.waitInUrl("/dashboard", 15);
});

When("I sign in with Google as {string}", (email) => {
  loginPage.signInWithGoogle(email);
});

When("I choose to continue with Google", () => {
  loginPage.openGooglePicker();
});

When("I choose to use another Google account", () => {
  loginPage.useAnotherGoogleAccount();
});

When("I pick the Google account {string}", (email) => {
  loginPage.pickGoogleAccount(email);
});

When("I cancel the Google account picker", () => {
  loginPage.cancelGooglePicker();
});

Then("I should not see the Google account picker", () => {
  I.waitForTextToDisappear("Escolha uma conta", 5);
});

Then("I should not see any email or password field", () => {
  loginPage.dontSeeCredentialFields();
});

Then("I should stay on the login page", () => {
  loginPage.seeIsDisplayed();
});

Then("the active centre should be {string}", (city) => {
  I.waitForElement({ css: `button[data-centre="${city}"]` }, 10);
});

When("I switch to the centre {string}", (city) => {
  shell.openCentreSwitcher();
  I.waitForText("Mudar de centro", 5);
  I.click({ pw: `.om-b20ad4ff23:has-text("${city}")` });
  I.waitForElement({ css: `button[data-centre="${city}"]` }, 10);
});

Then("the user menu should show the centre initials {string}", (initials) => {
  I.see(initials, { css: ".topnav-user-button .topnav-user-centre" });
});

When("this browser forgets the last selected centre", () => {
  I.executeScript(() => localStorage.removeItem("omni_last_centre_v1"));
});

When("I sign out", () => {
  assert.ok(scenario.user, "Nobody is signed in");
  shell.signOut(scenario.user.name);
});

When("I sign out as {string}", (name) => {
  shell.signOut(name);
  loginPage.seeIsDisplayed();
});

When("I open the user menu", () => {
  I.click({ css: ".topnav-user-button" });
  I.waitForElement({ css: ".topnav-menu-user" }, 5);
});

Then("I should not be offered to switch centre", () => {
  I.seeElement({ css: ".topnav-menu-centre" });
  I.dontSeeElement({ css: ".topnav-menu-switch" });
  I.dontSeeElement({ css: "button.topnav-menu-centre" });
});
