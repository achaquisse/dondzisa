import { useTranslation } from "react-i18next";

/** Discount entry shared by tuition payments and enrolment (see logic.discountEditor). */
export function DiscountEditor({ d, children = null }) {
  const { t } = useTranslation();
  if (!d) return null;
  return (
    <div className={"disc" + (d.on ? " disc-on" : "")}>
      <label className="disc-toggle">
        <input type="checkbox" checked={d.on} onChange={d.toggle} />
        <span className="disc-switch" aria-hidden="true" />
        <span>
          <strong>{t("Aplicar desconto")}</strong>
          <em>
            {t("Até 100% · o motivo fica registado no recibo e nos relatórios")}
          </em>
        </span>
      </label>
      {d.on ? (
        <div className="disc-body">
          {children}
          <div className="disc-row">
            <div
              className="disc-kind"
              role="group"
              aria-label={t("Tipo de desconto")}
            >
              {d.kinds.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  aria-pressed={k.on}
                  className={k.on ? "disc-chip disc-chip-on" : "disc-chip"}
                  onClick={k.pick}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <input
              className="disc-value"
              inputMode="decimal"
              aria-label={t(
                d.kind === "pct"
                  ? "Desconto em percentagem"
                  : "Desconto em meticais",
              )}
              placeholder={d.kind === "pct" ? "0" : "0 MTn"}
              value={d.val}
              onChange={d.onVal}
            />
            <div className="disc-quick">
              {d.quick.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  className={q.on ? "disc-chip disc-chip-on" : "disc-chip"}
                  onClick={q.pick}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
          <label className="disc-reason">
            <span>{t("Motivo do desconto")}</span>
            <input
              value={d.reason}
              onChange={d.onReason}
              maxLength={200}
              placeholder={t("Ex.: Bolsa de estudo")}
            />
          </label>
          <div className="disc-reasons">
            {d.reasons.map((r) => (
              <button
                key={r.label}
                type="button"
                className={r.on ? "disc-chip disc-chip-on" : "disc-chip"}
                onClick={r.pick}
              >
                {t(r.label)}
              </button>
            ))}
          </div>
          <div className="disc-sum">
            <div>
              <span>{t("Valor original")}</span>
              <span>{d.grossL}</span>
            </div>
            <div className="disc-sum-off">
              <span>{t("Desconto")}</span>
              <span>{d.discL}</span>
            </div>
            <div className="disc-sum-net">
              <span>{t(d.isFree ? "Isento" : "A pagar")}</span>
              <span>{d.netL}</span>
            </div>
          </div>
          {d.error ? (
            <div role="alert" className="disc-error">
              {t(d.error)}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
