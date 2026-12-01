import { REAL_URL } from "../support/servers.js";

const { I } = inject();

const RETRY_WINDOW = 25;

Given("the backend is unavailable", () => {
  I.stubBackend({ failGets: Infinity });
});

Given("the backend fails the first {int} requests", (count) => {
  I.stubBackend({ failGets: count });
});

Given("the backend is healthy but rejects saves with status {int}", (status) => {
  I.stubBackend({ failPuts: Infinity, putStatus: status });
});

When("the backend recovers", () => {
  I.healBackend();
});

When("I open the application", () => {
  I.amOnPage(`${REAL_URL}/`);
});

Then("I should see the error screen {string}", (message) => {
  I.waitForText(message, RETRY_WINDOW);
});

Then("I should see the save error {string}", (message) => {
  I.waitForText(message, RETRY_WINDOW);
});

Then("I should not see the save error banner", () => {
  I.waitForTextToDisappear("Não foi possível guardar os dados.", RETRY_WINDOW);
});
