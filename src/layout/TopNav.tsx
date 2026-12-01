import { useTranslation } from "react-i18next";
import { display } from "../components/render.ts";
import { APP_NAME, BrandMark } from "../components/BrandLogo.tsx";
import { DeveloperCredit } from "../components/DeveloperCredit.tsx";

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

/** Module launcher: quick switching between modules from any screen. */
function ModulesMenu({ v }) {
  const { t: translateUi } = useTranslation();
  const modules = (v.modules || []).filter((m) => !m.soon);
  return (
    <div className="topnav-pop">
      <button
        className="topnav-modules"
        onClick={v.toggleModules}
        aria-expanded={!!v.modulesOpen}
        aria-haspopup="true"
        title={translateUi("Módulos")}
      >
        <Icon name="apps" />
        <span className="topnav-modules-label">{translateUi("Módulos")}</span>
        {v.alertTotal ? (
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
          <nav
            aria-label={translateUi("Menu principal")}
            className="topnav-menu topnav-menu-modules"
          >
            <button
              className={
                "topnav-module mod-home" +
                (v.homeActive ? " topnav-module-active" : "")
              }
              aria-current={v.homeActive ? "page" : undefined}
              onClick={v.goHome}
            >
              <span className="topnav-module-icon">
                <Icon name="home" />
              </span>
              <span className="topnav-module-label">
                {translateUi("Início")}
              </span>
            </button>
            {modules.map((m) => (
              <button
                key={m.id}
                className={
                  "topnav-module mod-" +
                  m.id +
                  (m.active ? " topnav-module-active" : "")
                }
                aria-current={m.active ? "page" : undefined}
                onClick={m.onClick}
              >
                <span className="topnav-module-icon">
                  <Icon name={m.icon} />
                </span>
                <span className="topnav-module-label">
                  {translateUi(m.label)}
                </span>
                {m.count ? (
                  <span
                    className="topnav-module-count"
                    title={translateUi(m.alert)}
                  >
                    {m.countLabel}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>
        </>
      ) : null}
    </div>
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
        <ModulesMenu v={v} />
        <div className="topnav-spacer" />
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
