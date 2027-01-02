import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { display } from "../components/render.ts";
import { APP_NAME, BrandMark } from "../components/BrandLogo.tsx";
import { DeveloperCredit } from "../components/DeveloperCredit.tsx";
import {
  installMethod,
  requestInstall,
  subscribeInstall,
} from "../pwa/install.ts";

function Icon({ name, className = "" }) {
  return (
    <span aria-hidden="true" className={"topnav-icon " + className}>
      {name}
    </span>
  );
}

function Avatar({ v, size = "" }) {
  return (
    <span className={"topnav-avatar " + size}>
      {display(v.me.ini)}
      {v.me.photo ? (
        <img
          key={v.me.photo}
          src={v.me.photo}
          alt=""
          referrerPolicy="no-referrer"
          onError={(event) => (event.currentTarget.style.display = "none")}
        />
      ) : null}
    </span>
  );
}

const GAP = 2;

/** A module's button in the top bar or in the "Mais" menu. */
function ModuleLabel({ m }) {
  const { t: translateUi } = useTranslation();
  return (
    <>
      <Icon name={m.icon} />
      <span className="topnav-tab-label">{translateUi(m.label)}</span>
      {m.count ? (
        <span className="topnav-module-count" title={translateUi(m.alert)}>
          {m.countLabel}
        </span>
      ) : null}
    </>
  );
}

/** A module in one of the "Mais" menus. */
function ModuleItem({ m, onOpen }) {
  const { t: translateUi } = useTranslation();
  return (
    <button
      className={
        "topnav-module mod-" + m.id + (m.active ? " topnav-module-active" : "")
      }
      aria-current={m.active ? "page" : undefined}
      onClick={() => {
        onOpen();
        m.onClick();
      }}
    >
      <span className="topnav-module-icon">
        <Icon name={m.icon} />
      </span>
      <span className="topnav-module-label">{translateUi(m.label)}</span>
      {m.count ? (
        <span className="topnav-module-count" title={translateUi(m.alert)}>
          {m.countLabel}
        </span>
      ) : null}
    </button>
  );
}

/**
 * Main menu: the modules that fit in the top bar, then "Mais" with the
 * modules that do not (before the search box).
 */
function ModulesBar({ v }) {
  const { t: translateUi } = useTranslation();
  const modules = (v.modules || []).filter((m) => !m.soon);
  const nav = useRef<HTMLElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(modules.length);
  const key = modules.map((m) => m.id + ":" + m.count).join(",");
  useLayoutEffect(() => {
    const area = nav.current,
      row = ruler.current;
    if (!area || !row) return;
    const update = () => {
      const widths = [...row.children].map(
        (child) => (child as HTMLElement).offsetWidth,
      );
      const more = widths.pop() || 0;
      const room = area.clientWidth;
      const total = (n: number) =>
        widths.slice(0, n).reduce((sum, w) => sum + w, 0) +
        Math.max(0, n - 1) * GAP;
      if (total(widths.length) <= room) return setFit(widths.length);
      let n = widths.length - 1;
      while (n > 0 && total(n) + GAP + more > room) n--;
      setFit(n);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(area);
    return () => observer.disconnect();
  }, [key]);
  const shown = modules.slice(0, fit);
  const rest = modules.slice(fit);
  const restActive = rest.some((m) => m.active);
  return (
    <nav
      ref={nav}
      aria-label={translateUi("Menu principal")}
      className="topnav-mods"
    >
      {/* Measures every module (and "Mais") to decide how many fit. */}
      <div ref={ruler} aria-hidden="true" className="topnav-mods-ruler">
        {modules.map((m) => (
          <span key={m.id} className="topnav-tab">
            <ModuleLabel m={m} />
          </span>
        ))}
        <span className="topnav-tab">
          <Icon name="apps" />
          <span className="topnav-tab-label">{translateUi("Mais")}</span>
          <Icon name="expand_more" className="topnav-chevron" />
        </span>
      </div>
      {shown.map((m) => (
        <button
          key={m.id}
          className={"topnav-tab" + (m.active ? " topnav-tab-active" : "")}
          aria-current={m.active ? "page" : undefined}
          onClick={m.onClick}
          title={translateUi(m.desc || m.label)}
        >
          <ModuleLabel m={m} />
        </button>
      ))}
      {rest.length ? (
        <div className="topnav-pop">
          <button
            className={
              "topnav-tab topnav-more" +
              (restActive ? " topnav-tab-active" : "")
            }
            onClick={v.toggleModules}
            aria-expanded={!!v.modulesOpen}
            aria-haspopup="true"
          >
            <Icon name="apps" />
            <span className="topnav-tab-label">{translateUi("Mais")}</span>
            <Icon name="expand_more" className="topnav-chevron" />
            {rest.some((m) => m.count) ? (
              <span aria-hidden="true" className="topnav-alert-dot" />
            ) : null}
          </button>
          {v.modulesOpen ? (
            <>
              <div
                aria-hidden="true"
                className="topnav-scrim"
                onClick={v.closeModules}
              />
              <div className="topnav-menu topnav-menu-modules topnav-menu-more">
                {rest.map((m) => (
                  <ModuleItem key={m.id} m={m} onOpen={v.closeModules} />
                ))}
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </nav>
  );
}

/** How many modules the bottom bar shows next to "Início". */
const BOTTOM_SLOTS = 4;

/**
 * Main menu on phones, within reach of the thumb: "Início", the first modules
 * and, when they do not all fit, "Mais" with the rest. The style sheet shows
 * either this bar or ModulesBar.
 */
export function BottomNav({ v }) {
  const { t: translateUi } = useTranslation();
  const modules = (v.modules || []).filter((m) => !m.soon);
  const fits = modules.length <= BOTTOM_SLOTS;
  const shown = fits ? modules : modules.slice(0, BOTTOM_SLOTS - 1);
  const rest = fits ? [] : modules.slice(BOTTOM_SLOTS - 1);
  const active = modules.find((m) => m.active);
  const restActive = rest.includes(active);
  const tab = (on) => "bottomnav-tab" + (on ? " bottomnav-tab-active" : "");
  return (
    <nav className="bottomnav" aria-label={translateUi("Menu principal")}>
      <button
        className={tab(!active && !v.adminActive)}
        aria-current={!active && !v.adminActive ? "page" : undefined}
        onClick={v.goHome}
      >
        <Icon name="home" />
        <span>{translateUi("Início")}</span>
      </button>
      {shown.map((m) => (
        <button
          key={m.id}
          className={tab(m.active)}
          aria-current={m.active ? "page" : undefined}
          onClick={m.onClick}
        >
          <Icon name={m.icon} />
          <span className="bottomnav-label">{translateUi(m.label)}</span>
          {m.count ? (
            <span className="bottomnav-count" title={translateUi(m.alert)}>
              {m.countLabel}
            </span>
          ) : null}
        </button>
      ))}
      {rest.length ? (
        <button
          className={tab(restActive) + " bottomnav-more"}
          onClick={v.toggleModules}
          aria-expanded={!!v.modulesOpen}
          aria-haspopup="true"
        >
          <Icon name="apps" />
          <span>{translateUi("Mais")}</span>
          {rest.some((m) => m.count) ? (
            <span aria-hidden="true" className="bottomnav-dot" />
          ) : null}
        </button>
      ) : null}
      {rest.length && v.modulesOpen ? (
        <>
          <div
            aria-hidden="true"
            className="bottomnav-scrim"
            onClick={v.closeModules}
          />
          <div className="bottomnav-sheet">
            {rest.map((m) => (
              <ModuleItem key={m.id} m={m} onOpen={v.closeModules} />
            ))}
          </div>
        </>
      ) : null}
    </nav>
  );
}

function CreateMenu({ v }) {
  const { t: translateUi } = useTranslation();
  const createItems = [
    ["person_add", "Estudante", v.goNew],
    ["receipt_long", "Despesa", v.newExpense],
    ["school", "Turma", v.newClass],
  ] as const;
  return (
    <div className="topnav-pop">
      <button
        className="topnav-new"
        onClick={v.toggleNewMenu}
        aria-expanded={!!v.newMenuOpen}
        aria-haspopup="true"
        aria-label={translateUi("Novo")}
        title={translateUi("Novo")}
      >
        <Icon name="add" />
      </button>
      {v.newMenuOpen ? (
        <>
          <div
            aria-hidden="true"
            className="topnav-scrim"
            onClick={v.closeNewMenu}
          />
          <div className="topnav-menu topnav-menu-new">
            <div className="topnav-menu-label">{translateUi("Criar")}</div>
            {createItems.map(([icon, label, onClick]) => (
              <button
                key={label}
                className="topnav-menu-item"
                onClick={() => {
                  v.closeNewMenu();
                  onClick();
                }}
              >
                <span className="topnav-menu-badge">
                  <Icon name={icon} />
                </span>
                {translateUi(label)}
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

function CentreSummary({ v }) {
  return (
    <>
      <span className="topnav-centre-ini">{display(v.tenant.ini)}</span>
      <span className="topnav-menu-centre-text">
        <span className="topnav-user-name">{display(v.tenant.name)}</span>
        <span className="topnav-user-role">{display(v.tenant.city)}</span>
      </span>
    </>
  );
}

function UserMenu({ v }) {
  const { t: translateUi } = useTranslation();
  const canInstall = useSyncExternalStore(subscribeInstall, installMethod);
  return (
    <div className="topnav-pop">
      <button
        className="topnav-user-button"
        onClick={v.toggleUser}
        aria-expanded={!!v.userOpen}
        aria-haspopup="true"
        data-centre={v.tenant.city}
      >
        <Avatar v={v} />
        <span
          className="topnav-user-centre"
          title={[v.tenant.name, v.tenant.city].filter(Boolean).join(" · ")}
        >
          {display(v.tenant.ini)}
        </span>
        <span className="topnav-user-text">
          <span>{display(v.me.name)}</span> <span>{display(v.me.role)}</span>
        </span>
        <Icon name="expand_more" className="topnav-chevron" />
      </button>
      {v.userOpen ? (
        <>
          <div
            aria-hidden="true"
            className="topnav-scrim"
            onClick={v.toggleUser}
          />
          <div className="topnav-menu topnav-menu-user">
            <div className="topnav-menu-head">
              <Avatar v={v} size="topnav-avatar-lg" />
              <div className="topnav-menu-head-text">
                <div className="topnav-user-name">{display(v.me.name)}</div>
                <div className="topnav-user-role">{display(v.me.role)}</div>
              </div>
            </div>
            <div className="topnav-menu-label">{translateUi("Centro")}</div>
            {v.canSwitchCentre ? (
              <button
                className="topnav-menu-centre"
                onClick={v.switchCentre}
                title={v.tenant.city}
              >
                <CentreSummary v={v} />
                <span className="topnav-menu-switch">
                  {translateUi("Mudar")}
                </span>
              </button>
            ) : (
              <div className="topnav-menu-centre" title={v.tenant.city}>
                <CentreSummary v={v} />
              </div>
            )}
            <div className="topnav-menu-sep" />
            <button className="topnav-menu-item" onClick={v.openMyProfile}>
              <Icon name="account_circle" />
              {translateUi("O meu perfil")}
            </button>
            {v.canPlatformAdmin ? (
              <button className="topnav-menu-item" onClick={v.goPlatformAdmin}>
                <Icon name="shield_person" />
                {translateUi("Administração")}
              </button>
            ) : null}
            {v.canAdmin ? (
              <button
                className={
                  "topnav-menu-item" +
                  (v.adminActive ? " topnav-menu-item-active" : "")
                }
                onClick={v.goAdmin}
              >
                <Icon name="settings" />
                {translateUi("Definições")}
              </button>
            ) : null}
            {canInstall ? (
              <button
                className="topnav-menu-item"
                onClick={() => {
                  v.toggleUser();
                  requestInstall();
                }}
              >
                <Icon name="install_mobile" />
                {translateUi("Instalar aplicação")}
              </button>
            ) : null}
            <button
              className="topnav-menu-item topnav-menu-danger"
              onClick={v.doLogout}
            >
              <Icon name="logout" />
              {translateUi("Terminar sessão")}
            </button>
            <div className="topnav-menu-sep" />
            <div className="topnav-menu-credit">
              <DeveloperCredit />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

/** Minimal top bar: brand, module launcher, search, create and user menu. */
export function TopNav({ v }) {
  const { t: translateUi } = useTranslation();
  return (
    <div className="topnav-wrap">
      <div className="topnav">
        <button
          className="topnav-brand"
          onClick={v.goHome}
          aria-label={translateUi("Início")}
          title={translateUi("Início")}
        >
          <BrandMark size={34} />
          <span className="topnav-brand-name">{APP_NAME}</span>
        </button>
        <ModulesBar v={v} />
        <button
          className="topnav-search"
          onClick={v.openSpot}
          aria-label={translateUi("Procurar estudantes ou turmas")}
        >
          <Icon name="search" />
          <span className="topnav-search-label">
            {translateUi("Procurar estudantes ou turmas…")}
          </span>
          <kbd className="topnav-kbd">{display(v.spotKey)}</kbd>
        </button>
        {v.canCreate ? <CreateMenu v={v} /> : null}
        <UserMenu v={v} />
      </div>
    </div>
  );
}
