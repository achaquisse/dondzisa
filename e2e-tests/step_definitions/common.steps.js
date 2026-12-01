import { scenario } from "../support/context.js";
import { screens, userFor } from "../support/testData.js";

const { I, shell } = inject();

function rowsOf(table) {
  return table.parse().raw().map(([label]) => label.trim());
}

Given("I am signed in as {string}", (persona) => {
  scenario.user = userFor(persona);
  I.signInAs(persona);
});

Given("I am on the {string} screen", (screen) => {
  shell.goTo(screen);
});

Given("I use a mobile device", () => {
  I.setViewport(390, 844);
});

When("I open the URL {string}", (path) => {
  I.amOnPage(path);
});

When("my changes are saved", () => {
  I.waitForElement({ css: 'html[data-save-state="idle"]' }, 10);
});

When("I reload the page", () => {
  I.refreshPage();
  I.waitForElement("main, form, input", 15);
});

When("I go back in the browser", () => {
  I.goBackInHistory();
});

When("I immediately go back in the browser", () => {
  I.goBackInHistory(0);
});

When("I go forward in the browser", () => {
  I.goForwardInHistory();
});

When("I click {string} in the sidebar", (item) => {
  shell.clickMenu(item);
  if (screens[item]) I.waitInUrl(screens[item].path, 10);
});

When("I open {string} from the user menu", (label) => {
  shell.openFromUserMenu(label);
  if (screens[label]) I.waitInUrl(screens[label].path, 10);
});

When("I create a new {string}", (kind) => {
  shell.createNew(kind);
});

When("I open the report tab {string}", (label) => {
  shell.openReportTab(label);
  if (screens[label]) I.waitInUrl(screens[label].path, 10);
});

When("I click the button {string}", (name) => {
  I.clickButtonExactly(name);
});

When("I press the key {string}", (key) => {
  I.pressKey(key.includes("+") ? key.split("+") : key);
});

When("I close the dialog", () => {
  I.pressKey("Escape");
  I.waitUrlNotContaining("modal=", 5);
});

Then("I should be on the {string} screen", (screen) => {
  shell.seeScreen(screen);
});

Then("I should be on the URL {string}", (path) => {
  I.waitForPath(path);
});

Then("the URL should contain {string}", (fragment) => {
  I.waitInUrl(fragment, 10);
});

Then("the URL should not contain {string}", (fragment) => {
  I.waitUrlNotContaining(fragment);
});

Then("I should see the text {string}", (text) => {
  I.waitForText(text, 10);
});

Then("I should not see the text {string}", (text) => {
  I.dontSee(text);
});

Then("I should see the heading {string}", (text) => {
  I.seeHeading(text);
});

Then("I should see the button {string}", (name) => {
  I.seeButtonExactly(name);
});

Then("I should not see the button {string}", (name) => {
  I.dontSeeButtonMatching(`^(\\S+ )?${name}$`);
});

Then("I should see the notification {string}", (text) => {
  I.seeToast(text);
});

Then("the sidebar should show the signed-in user {string} with role {string}", (name, role) => {
  shell.seeSignedInUser(name, role);
});

Then("the sidebar menu should contain exactly:", (table) => {
  I.seeSidebarItems(rowsOf(table));
});

Then("the page should not scroll horizontally", () => {
  I.seeNoHorizontalOverflow();
});
