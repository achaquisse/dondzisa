import Helper from "@codeceptjs/helper";
import assert from "node:assert/strict";
import { installApiStub } from "./apiStub.js";

class UiHelper extends Helper {
  _before() {
    this.apiStub = null;
  }

  get page() {
    return this.helpers.Playwright.page;
  }

  async stubBackend(options = {}) {
    this.apiStub = await installApiStub(this.page, options);
  }

  async healBackend() {
    assert.ok(this.apiStub, "Backend stub is not installed");
    this.apiStub.heal();
  }

  async grabBackendCalls() {
    assert.ok(this.apiStub, "Backend stub is not installed");
    return { ...this.apiStub.state };
  }

  labelled(name) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return this.page.getByRole("button", { name: new RegExp(`^(?:[a-z_]+ )?${escaped}$`) });
  }

  async seeButtonExactly(name) {
    await this.labelled(name).first().waitFor({ state: "visible" });
  }

  async clickButtonExactly(name) {
    await this.labelled(name).first().click();
  }

  async clickLastButtonExactly(name) {
    await this.labelled(name).last().click();
  }

  async waitButtonCount(pattern, count, scope = "body", seconds = 10) {
    const locator = this.page.locator(scope).getByRole("button", { name: new RegExp(pattern) });
    const deadline = Date.now() + seconds * 1000;
    let actual = await locator.count();
    while (actual !== count && Date.now() < deadline) {
      await this.page.waitForTimeout(200);
      actual = await locator.count();
    }
    assert.equal(actual, count, `Expected ${count} buttons matching /${pattern}/ in ${scope}, found ${actual}`);
  }

  async grabButtonTextsMatching(pattern, scope = "body") {
    return this.page.locator(scope).getByRole("button", { name: new RegExp(pattern) }).allInnerTexts();
  }

  async waitForPath(path, seconds = 10) {
    await this.page.waitForURL((url) => url.pathname === path, { timeout: seconds * 1000 });
  }

  async waitUrlNotContaining(fragment, seconds = 10) {
    await this.page.waitForURL((url) => !url.href.includes(fragment), { timeout: seconds * 1000 });
  }

  async waitFirstButtonMatching(pattern, text, scope = "main", seconds = 10) {
    const first = this.page.locator(scope).getByRole("button", { name: new RegExp(pattern) }).first();
    await first.filter({ hasText: text }).waitFor({ state: "visible", timeout: seconds * 1000 });
  }

  async goBackInHistory(settleMs = 1000) {
    await this.page.waitForTimeout(settleMs);
    await this.page.goBack();
  }

  async goForwardInHistory() {
    await this.page.waitForTimeout(1000);
    await this.page.goForward();
  }

  async clickButtonMatching(pattern, index = 0) {
    await this.page.getByRole("button", { name: new RegExp(pattern) }).nth(index).click();
  }

  async seeButtonMatching(pattern) {
    await this.page.getByRole("button", { name: new RegExp(pattern) }).first().waitFor({ state: "visible" });
  }

  async dontSeeButtonMatching(pattern) {
    const count = await this.page.getByRole("button", { name: new RegExp(pattern) }).count();
    assert.equal(count, 0, `Expected no button matching /${pattern}/ but found ${count}`);
  }

  async grabButtonCountMatching(pattern, scope = "body") {
    return this.page.locator(scope).getByRole("button", { name: new RegExp(pattern) }).count();
  }

  async seeTextNormalized(text, timeout = 5000) {
    try {
      await this.page.waitForFunction(
        (expected) => document.body.innerText.replace(/\s+/g, " ").includes(expected),
        text,
        { timeout },
      );
    } catch (error) {
      if (!/Timeout/.test(error.message)) throw error;
      const shown = (await this.page.locator("body").innerText()).replace(/\s+/g, " ");
      assert.fail(`Text "${text}" not found. The page shows: ${shown.slice(0, 3000)}`);
    }
  }

  async waitForAttendanceRow(student, seconds = 10) {
    await this.page
      .getByRole("group", { name: `Marcação de ${student}`, exact: true })
      .waitFor({ state: "visible", timeout: seconds * 1000 });
  }

  async waitForTextToDisappear(text, seconds = 5) {
    await this.page.getByText(text).first().waitFor({ state: "hidden", timeout: seconds * 1000 });
  }

  async seeHeading(text) {
    await this.page.getByRole("heading", { level: 1, name: text }).waitFor({ state: "visible" });
  }

  async seeToast(text) {
    await this.page.getByRole("status").filter({ hasText: text }).first().waitFor({ state: "visible" });
  }

  async seeAlert(text) {
    await this.page.getByRole("alert").filter({ hasText: text }).first().waitFor({ state: "visible" });
  }

  /**
   * The main menu: the modules that fit, then "Mais" with the rest. It is in
   * the top bar or, on phones, at the bottom of the screen (after "Início").
   */
  async mainMenu() {
    const nav = this.page.getByRole("navigation", { name: "Menu principal" });
    await nav.waitFor({ state: "visible" });
    const bottom = (await nav.getAttribute("class")).includes("bottomnav");
    return bottom
      ? {
          tabs: nav.locator("> button.bottomnav-tab:not(.bottomnav-more)"),
          home: true,
          more: nav.locator(".bottomnav-more"),
          rest: nav.locator(".bottomnav-sheet"),
          scrim: nav.locator(".bottomnav-scrim"),
        }
      : {
          tabs: nav.locator("> button.topnav-tab"),
          home: false,
          more: nav.locator(".topnav-more"),
          rest: nav.locator(".topnav-menu-more"),
          scrim: nav.locator(".topnav-scrim"),
        };
  }

  /** The labels of every module in the main menu, in order. */
  async moduleLabels() {
    const menu = await this.mainMenu();
    // Strip the icon ligature before the label and the alert count after it.
    const clean = (labels) =>
      labels.map((label) =>
        label
          .replace(/^[a-z_]+\s*/, "")
          .replace(/\s*\d+\+?$/, "")
          .trim(),
      );
    const shown = clean(await menu.tabs.allInnerTexts()).slice(menu.home ? 1 : 0);
    if (!(await menu.more.count())) return shown;
    await menu.more.click();
    const rest = clean(await menu.rest.locator("button").allInnerTexts());
    // Close the menu again by clicking outside it.
    await menu.scrim.click({ position: { x: 5, y: 5 } });
    return [...shown, ...rest];
  }

  async seeSidebarItems(expected) {
    assert.deepEqual(await this.moduleLabels(), expected);
  }

  async clickSidebarItem(label) {
    // The dashboard ("Início") is reached through the brand.
    if (label === "Início") return this.page.locator(".topnav-brand").click();
    const menu = await this.mainMenu();
    const inline = menu.tabs.filter({ hasText: label });
    if (await inline.count()) return inline.first().click();
    await menu.more.click();
    await menu.rest.getByRole("button", { name: label }).click();
  }

  async fillByPlaceholder(placeholder, value) {
    await this.page.getByPlaceholder(placeholder, { exact: true }).fill(value);
  }

  async seeValueByPlaceholder(placeholder, value) {
    assert.equal(await this.page.getByPlaceholder(placeholder, { exact: true }).inputValue(), value);
  }

  async selectByLabel(label, option) {
    await this.page.getByLabel(label).selectOption({ label: option });
  }

  /**
   * Turmas → turma → Avaliações: picks the assessment ("2.º Teste escrito",
   * "Exame final", "Exame de recorrência") — its type, then which one.
   */
  async selectAssessment(label) {
    const [, ordinal, type] = /^(?:(\d+\.º) )?(.+)$/.exec(label);
    const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    await this.page
      .locator("button.cw-pick")
      .filter({ hasText: new RegExp(`^(?:check_circle)?${escape(type)}`) })
      .first()
      .click();
    if (ordinal)
      await this.page
        .locator("button.cw-pick-sm")
        .filter({ hasText: new RegExp(`^(?:check_circle)?${escape(ordinal)}`) })
        .first()
        .click();
    await this.page.locator(".att-card-title", { hasText: label }).first().waitFor();
  }

  gradeInput(student, label) {
    return this.page.getByRole("textbox", { name: `${label} de ${student}`, exact: true });
  }

  /** Enters one grade of `student` (saved when the field loses focus). */
  async fillGrade(student, label, value) {
    await this.selectAssessment(label);
    const input = this.gradeInput(student, label);
    await input.fill(String(value));
    await input.press("Tab");
  }

  /** The grade entry row of `student`: result and final grade. */
  async grabGradeRowText(student) {
    return this.gradeRow(student).innerText();
  }

  async grabGradeValue(student, label) {
    await this.selectAssessment(label);
    return this.gradeInput(student, label).inputValue();
  }

  gradeRow(student) {
    return this.page.locator(".cw-entry").filter({ hasText: student }).first();
  }

  /** The labels of the assessments the grade entry offers (one per type). */
  async grabAssessmentTypes() {
    const labels = await this.page.locator("button.cw-pick:not(.cw-pick-sm)").allInnerTexts();
    return labels.map((label) => label.replace(/^check_circle/, "").replace(/\s+/g, " ").trim());
  }

  async markAttendance(student, mark) {
    await this.page
      .getByRole("group", { name: `Marcação de ${student}`, exact: true })
      .getByRole("button", { name: mark, exact: true })
      .click();
  }

  async grabAttendanceCounter(label) {
    const text = await this.page.locator("main").innerText();
    const match = text.match(new RegExp(`(\\d+)\\s*\\n?\\s*${label}`));
    assert.ok(match, `Counter "${label}" not found`);
    return Number(match[1]);
  }

  async grabLocalStorage(key) {
    return this.page.evaluate((k) => window.localStorage.getItem(k), key);
  }

  async waitForLocalStorageContaining(key, text, seconds = 5) {
    await this.page.waitForFunction(
      ([k, t]) => (window.localStorage.getItem(k) || "").includes(t),
      [key, text],
      { timeout: seconds * 1000 },
    );
  }

  /**
   * Fixes `new Date()` and `Date.now()` in the browser from the next page load on;
   * timers keep running. Playwright's own `page.clock` is not used because it also
   * fakes `performance`, which CodeceptJS reads after every navigation.
   */
  async freezeClock(isoDateTime) {
    const fixed = new Date(isoDateTime).getTime();
    await this.page.context().addInitScript((now) => {
      const RealDate = Date;
      class FixedDate extends RealDate {
        constructor(...args) {
          if (args.length === 0) super(now);
          else super(...args);
        }
        static now() {
          return now;
        }
      }
      window.Date = FixedDate;
    }, fixed);
  }

  /**
   * Opens an app path in the centre currently selected (the `tenant` URL
   * parameter), on the same app (origin) as the current page.
   */
  async openPath(path) {
    const current = this.page.url().startsWith("http") ? new URL(this.page.url()) : null;
    const tenant = current?.searchParams.get("tenant");
    // Stay on the app the page is on (the mock app, or the one with a stubbed backend).
    const target = new URL(path, current?.origin || this.helpers.Playwright.options.url);
    if (tenant && !target.searchParams.has("tenant")) target.searchParams.set("tenant", tenant);
    await this.page.goto(target.href);
  }

  async waitForSaved(seconds = 10) {
    await this.page.locator('html[data-save-state="idle"]').waitFor({ timeout: seconds * 1000 });
  }

  /**
   * Sets up the email of a centre as /administrator does, without leaving the
   * page: the demo API forgets the credentials when the page is loaded again.
   */
  async setUpCentreEmail(centre, sender) {
    const statuses = await this.page.evaluate(
      async ([slug, from]) => {
        const path = `/api/admin/centres/${slug}/receipt-delivery`;
        const put = async (url, body) =>
          (
            await fetch(url, {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${sessionStorage.getItem("omni_access_token_v1") || localStorage.getItem("omni_access_token_v1")}`,
              },
              body: JSON.stringify(body),
            })
          ).status;
        return [
          await put(path, { email_from: from, whatsapp_from: "" }),
          await put(`${path}/credentials/resend`, { api_key: "re_123456789abcd" }),
        ];
      },
      [centre, sender],
    );
    assert.deepEqual(statuses, [200, 200]);
  }

  /** In the user detail dialog, the centres listed: those the user has access to. */
  async seeUserCentres(slugs) {
    await this.page.waitForFunction(
      (expected) =>
        [...document.querySelectorAll('[data-testid="user-centre"]')]
          .map((row) => row.getAttribute("data-centre"))
          .sort()
          .join() === expected,
      [...slugs].sort().join(),
      { timeout: 5000 },
    );
  }

  /** In the user detail dialog, the role in one of the centres listed. */
  async selectUserCentreRole(slug, role) {
    const row = this.page.locator(`[data-testid="user-centre"][data-centre="${slug}"]`);
    await row.locator("select").selectOption({ label: role });
  }

  /** Date inputs need Playwright's fill: typing goes through the locale's dd/mm/yyyy mask. */
  async fillDate(selector, isoDate) {
    await this.page.locator(selector).fill(isoDate);
  }

  /** Selects the first option whose label contains `text`. */
  async selectOptionContaining(selector, text) {
    const select = this.page.locator(selector);
    const labels = await select.locator("option").allInnerTexts();
    const label = labels.find((item) => item.includes(text));
    assert.ok(label, `No option containing "${text}" in ${selector}: ${labels.join(", ")}`);
    await select.selectOption({ label });
  }

  catalogCard(name, button) {
    return this.page
      .locator("main div")
      .filter({ hasText: name })
      .filter({ has: this.page.getByRole("button", { name: button, exact: true }) })
      .last();
  }

  async openCourseTests(course) {
    await this.catalogCard(course, "Avaliações")
      .getByRole("button", { name: "Avaliações", exact: true })
      .click();
  }

  /** A centre card in /administrator (an article named after the centre). */
  async grabCentreCardText(name) {
    return this.page.getByRole("article", { name, exact: true }).innerText();
  }

  async grabCatalogCardText(name, button) {
    return this.catalogCard(name, button).innerText();
  }

  /**
   * The course's assessment plan dialog: replaces its types with `types`
   * ([{ name, count }]) and sets the weight of the exam (%).
   */
  async fillAssessmentPlan({ types, examWeight }) {
    const dialog = this.page.getByRole("dialog").filter({ hasText: "Plano de avaliação" });
    const remove = dialog.getByRole("button", { name: "Remover", exact: true });
    while (await remove.count()) await remove.first().click();
    const add = dialog.getByRole("button", { name: /Adicionar tipo de avaliação$/ });
    for (const [index, type] of types.entries()) {
      await add.click();
      await dialog.getByRole("combobox", { name: "Nome do tipo de avaliação" }).nth(index).fill(type.name);
      for (let count = 1; count < type.count; count++)
        await dialog.getByRole("button", { name: "Mais", exact: true }).nth(index).click();
    }
    if (examWeight !== undefined)
      // A range input: set through the native setter so React sees the change.
      await dialog.getByRole("slider").evaluate((input, value) => {
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        set.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }, String(examWeight));
  }

  /**
   * Walks back from the latest class session to the first one, marking
   * `student` present, or absent on `absentDates`. Returns the session dates, oldest first.
   */
  async recordAttendanceForEverySession(student, absentDates = []) {
    const day = this.page.getByRole("textbox", { name: "Escolher dia" });
    const previous = this.page.getByRole("button", { name: "Aula anterior" });
    const group = this.page.getByRole("group", { name: `Marcação de ${student}`, exact: true });
    await group.waitFor({ state: "visible" });
    const dates = [];
    for (let guard = 0; guard < 400; guard++) {
      const date = await day.inputValue();
      dates.unshift(date);
      await this.markAttendance(student, absentDates.includes(date) ? "F" : "P");
      if (await previous.isDisabled()) break;
      await previous.click();
      await this.page.waitForFunction(
        (before) => document.querySelector('input[type="date"]')?.value !== before,
        date,
      );
    }
    return dates;
  }

  feeRows(student) {
    return this.page.locator(`main div:has(> button:has-text("${student}"))`);
  }

  /** "Mensalidade de Outubro" descriptions listed for `student` on the fees screen. */
  async grabFeeDescriptions(student) {
    await this.feeRows(student).first().waitFor({ state: "visible" });
    const texts = await this.feeRows(student).allInnerTexts();
    return texts.map((text) => text.match(/Mensalidade de \S+/)?.[0]).filter(Boolean);
  }

  async grabFeeRowTexts(student) {
    return this.feeRows(student).allInnerTexts();
  }

  async grabUnpaidFeeCount(student) {
    // Wait for the student's fees to load before counting.
    await this.feeRows(student).first().waitFor({ state: "visible" });
    return this.feeRows(student).getByRole("button", { name: "Pagar", exact: true }).count();
  }

  async setViewport(width, height) {
    await this.page.setViewportSize({ width, height });
  }

  async seeNoHorizontalOverflow() {
    await this.page.evaluate(() => document.fonts.ready);
    await this.page.waitForLoadState("networkidle");
    const overflow = await this.page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    assert.ok(overflow <= 1, `Page overflows horizontally by ${overflow}px`);
  }

  /** On phones the lists fit the screen, without a table to scroll sideways. */
  async seeListsFitTheScreen(css) {
    const lists = this.page.locator(css);
    await lists.first().waitFor({ state: "visible" });
    const cut = await lists.evaluateAll((all) =>
      all
        .filter((list) => list.getBoundingClientRect().right > window.innerWidth + 1)
        .map((list) => list.className),
    );
    assert.deepEqual(cut, [], "Lists wider than the screen");
  }

  /** Makes the browser offer the installation, as Chrome does on its own. */
  async offerInstallation() {
    await this.page.addInitScript(() => {
      window.addEventListener("load", () => {
        const event = new Event("beforeinstallprompt", { cancelable: true });
        event.prompt = async () => {
          document.documentElement.dataset.installDialog = "open";
        };
        event.userChoice = Promise.resolve({ outcome: "accepted" });
        window.dispatchEvent(event);
      });
    });
  }
}

export default UiHelper;
