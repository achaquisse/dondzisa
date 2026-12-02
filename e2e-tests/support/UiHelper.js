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
   * The main menu: the modules that fit in the top bar, then "Mais" with the
   * rest. Returns the labels of every module, in order.
   */
  async moduleLabels() {
    const nav = this.page.getByRole("navigation", { name: "Menu principal" });
    await nav.waitFor({ state: "visible" });
    // Strip the icon ligature before the label and the alert count after it.
    const clean = (labels) =>
      labels.map((label) =>
        label
          .replace(/^[a-z_]+\s*/, "")
          .replace(/\s*\d+\+?$/, "")
          .trim(),
      );
    const shown = clean(await nav.locator("> button.topnav-tab").allInnerTexts());
    const more = nav.locator(".topnav-more");
    if (!(await more.count())) return shown;
    await more.click();
    const rest = clean(await nav.locator(".topnav-menu-more button").allInnerTexts());
    // Close the menu again by clicking outside it.
    await this.page.locator(".topnav-scrim").first().click();
    return [...shown, ...rest];
  }

  async seeSidebarItems(expected) {
    assert.deepEqual(await this.moduleLabels(), expected);
  }

  async clickSidebarItem(label) {
    // The dashboard ("Início") is reached through the brand.
    if (label === "Início") return this.page.locator(".topnav-brand").click();
    const nav = this.page.getByRole("navigation", { name: "Menu principal" });
    await nav.waitFor({ state: "visible" });
    const inline = nav.locator("> button.topnav-tab").filter({ hasText: label });
    if (await inline.count()) return inline.first().click();
    await nav.locator(".topnav-more").click();
    await nav
      .locator(".topnav-menu-more")
      .getByRole("button", { name: label })
      .click();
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

  async fillGrade(student, column, value) {
    const columns = { "Teste 1": 0, "Teste 2": 1, Trabalho: 2, Exame: 3 };
    const input = this.gradeRow(student).locator("input").nth(columns[column]);
    await input.fill(String(value));
    await input.blur();
  }

  async grabGradeRowText(student) {
    return this.gradeRow(student).innerText();
  }

  async grabGradeValue(student, column) {
    const columns = { "Teste 1": 0, "Teste 2": 1, Trabalho: 2, Exame: 3 };
    return this.gradeRow(student).locator("input").nth(columns[column]).inputValue();
  }

  gradeRow(student) {
    return this.page
      .locator("main div")
      .filter({ has: this.page.getByText(student, { exact: true }) })
      .filter({ has: this.page.locator("input") })
      .last();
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

  /** Opens an app path in the centre currently selected (the `tenant` URL parameter). */
  async openPath(path) {
    const current = this.page.url().startsWith("http") ? new URL(this.page.url()) : null;
    const tenant = current?.searchParams.get("tenant");
    const target = new URL(path, this.helpers.Playwright.options.url);
    if (tenant && !target.searchParams.has("tenant")) target.searchParams.set("tenant", tenant);
    await this.page.goto(target.href);
  }

  async waitForSaved(seconds = 10) {
    await this.page.locator('html[data-save-state="idle"]').waitFor({ timeout: seconds * 1000 });
  }

  /** In the user detail dialog, the role select sits next to the centre's slug. */
  async selectUserCentreRole(slug, role) {
    const select = this.page.locator(
      `xpath=//*[contains(text(),"${slug}")]/ancestor::*[.//select][1]//select`,
    );
    await select.selectOption({ label: role });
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
    await this.catalogCard(course, "Configurar testes")
      .getByRole("button", { name: "Configurar testes", exact: true })
      .click();
  }

  /** A centre card in /administrator (an article named after the centre). */
  async grabCentreCardText(name) {
    return this.page.getByRole("article", { name, exact: true }).innerText();
  }

  async grabCatalogCardText(name, button) {
    return this.catalogCard(name, button).innerText();
  }

  /** rows: [{ type, count, weight }] — one line per test type in "Configurar testes". */
  async fillAssessmentPlan(rows) {
    const add = this.page.getByRole("button", { name: "add Adicionar tipo de teste" });
    const panel = this.page
      .locator("div")
      .filter({ has: add })
      .filter({ has: this.page.getByRole("button", { name: "Guardar plano" }) })
      .last();
    for (const [index, row] of rows.entries()) {
      await add.click();
      await panel.locator("select").nth(index).selectOption({ label: row.type });
      for (let count = 1; count < row.count; count++)
        await panel.getByRole("button", { name: "add", exact: true }).nth(index).click();
      await panel.getByRole("textbox").nth(index).fill(String(row.weight));
    }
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
}

export default UiHelper;
