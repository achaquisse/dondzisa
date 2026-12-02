import { useTranslation } from "react-i18next";

function Icon({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="cw-icon">
      {name}
    </span>
  );
}

/**
 * Student profile → Avaliações: the grades of one class and the result, read
 * only; they are entered and corrected in the class page (Turmas).
 */
export function StudentAssessment({ a }: { a: Record<string, any> }) {
  const { t } = useTranslation();
  if (!a) return null;
  return (
    <div className="cw-card sa-card">
      <div className="sa-head">
        <span
          className="cw-chip"
          style={{ background: a.status.bg, color: a.status.fg }}
        >
          {t(a.status.label)}
        </span>
        <div className="sa-kpis">
          <span>
            <small>{t("Média F.")}</small>
            <strong>{a.freq}</strong>
          </span>
          <span>
            <small>{t("Exame")}</small>
            <strong>{a.exam}</strong>
          </span>
          <span>
            <small>{t("Final")}</small>
            <strong className="sa-final">{a.final}</strong>
          </span>
        </div>
      </div>
      <div className="sa-groups">
        {a.groups.map((g) => (
          <div key={g.label} className="sa-group">
            <div className="sa-group-head">
              <strong>{t(g.label)}</strong>
              {g.average ? (
                <span className="cw-muted">
                  {t("Média")} {g.average}
                </span>
              ) : null}
            </div>
            <div className="sa-items">
              {g.items.map((item) => (
                <span key={item.label}>
                  <small>{t(item.label)}</small>
                  <strong>{item.value}</strong>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      {a.missing ? (
        <div className="cw-note">
          <Icon name="pending" />
          {t("Por lançar")}: {a.missing}
        </div>
      ) : null}
      <div className="cw-muted sa-plan">{a.formula}</div>
      {a.canOpenClass ? (
        <div className="sa-actions">
          <button className="cw-btn cw-btn-sm" onClick={a.openGrades}>
            <Icon name="edit_note" />
            {t("Lançar ou corrigir na turma")}
          </button>
          {a.cert ? (
            <button
              className="cw-btn cw-btn-sm cw-btn-primary"
              onClick={a.openCert}
            >
              <Icon name="workspace_premium" />
              {t(a.cert)}
            </button>
          ) : null}
        </div>
      ) : a.cert ? (
        <div className="cw-note">
          <Icon name="workspace_premium" />
          {t(a.cert)}
        </div>
      ) : null}
    </div>
  );
}
