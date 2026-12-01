import { screens } from "../support/testData.js";

const { I } = inject();

class AppShell {
  screenFor(name) {
    const screen = screens[name];
    if (!screen) throw new Error(`Unknown screen "${name}"`);
    return screen;
  }

  goTo(name) {
    I.amOnPage(this.screenFor(name).path);
    this.seeScreen(name);
  }

  seeScreen(name) {
    const { path, heading } = this.screenFor(name);
    I.waitInUrl(path, 10);
    I.seeHeading(heading);
  }

  clickMenu(label) {
    I.clickSidebarItem(label);
  }

  openUserMenu(userName) {
    I.click({ role: "button", name: userName });
  }

  /** The centre switcher lives in the user menu. */
  openCentreSwitcher() {
    I.click({ css: ".topnav-user-button" });
    I.click({ css: ".topnav-menu-centre" });
  }

  openFromUserMenu(label) {
    I.click({ css: ".topnav-user-button" });
    I.click({ pw: `.topnav-menu-item:has-text("${label}")` });
  }

  createNew(kind) {
    I.click({ css: ".topnav-new" });
    I.click({ pw: `.topnav-menu-new .topnav-menu-item:has-text("${kind}")` });
  }

  openReportTab(label) {
    I.click({ role: "tab", name: label });
  }

  signOut(userName) {
    this.openUserMenu(userName);
    I.click({ role: "button", name: "Terminar sessão" });
  }

  seeSignedInUser(name, role) {
    I.seeButtonMatching(`${name}\\s+${role}`);
  }
}

export default AppShell;
