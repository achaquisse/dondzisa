import { useTranslation } from "react-i18next";

function Icon({ name }) {
  return (
    <span aria-hidden="true" className="module-icon-glyph">
      {name}
    </span>
  );
}

function ModuleTile({ module: m, index }) {
  const { t: translateUi } = useTranslation();
  const label = translateUi(m.label);
  return (
    <li className="module-cell" style={{ animationDelay: index * 35 + "ms" }}>
      <button
        type="button"
        className={
          "module-tile mod-" + m.id + (m.soon ? " module-tile-soon" : "")
        }
        onClick={m.onClick}
        disabled={m.soon}
        aria-label={
          label +
          (m.count ? " · " + translateUi(m.alert) : "") +
          (m.soon ? " · " + translateUi("Em breve") : "")
        }
      >
        <span className="module-icon">
          <Icon name={m.icon} />
        </span>
        <span className="module-text">
          <span className="module-label">{label}</span>
          <span className="module-desc">{translateUi(m.desc)}</span>
        </span>
        {m.soon ? (
          <span className="module-soon">{translateUi("Em breve")}</span>
        ) : (
          <span aria-hidden="true" className="module-arrow">
            arrow_forward
          </span>
        )}
      </button>
      {m.count ? (
        <span
          aria-hidden="true"
          className="module-badge"
          title={translateUi(m.alert)}
        >
          {m.countLabel}
        </span>
      ) : null}
    </li>
  );
}

/** Home: the centre's modules, with a badge where something needs action. */
export function DashboardPage({ v }) {
  const { t } = useTranslation();
  const pending = v.alertTotal || 0;
  return (
    <section className="home" aria-label={t("Módulos")}>
      {v.dashboardError ? (
        <div role="alert" className="home-status home-status-error">
          <span aria-hidden="true" className="module-icon-glyph">
            error
          </span>
          <span>{t("Não foi possível carregar os alertas.")}</span>
          <button type="button" onClick={v.retryDashboard}>
            {t("Tentar novamente")}
          </button>
        </div>
      ) : v.dashboardLoading ? (
        <div role="status" className="home-status">
          <span aria-hidden="true" className="home-status-dot" />
          {t("A verificar pendentes…")}
        </div>
      ) : (
        <div className={"home-status" + (pending ? " home-status-alert" : "")}>
          <span aria-hidden="true" className="module-icon-glyph">
            {pending ? "notifications_active" : "task_alt"}
          </span>
          {pending
            ? t(
                pending === 1
                  ? "1 módulo precisa da sua atenção"
                  : "{{count}} módulos precisam da sua atenção",
                { count: pending },
              )
            : t("Está tudo em dia")}
        </div>
      )}
      <ul className="module-grid">
        {(v.modules || []).map((m, index) => (
          <ModuleTile key={m.id} module={m} index={index} />
        ))}
      </ul>
    </section>
  );
}
