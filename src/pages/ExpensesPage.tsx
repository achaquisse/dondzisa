import React from "react";
import { useTranslation } from "react-i18next";
import { css } from "../style.ts";
import { display } from "../components/render.ts";
import { LIMITS } from "../data/inputRules.ts";
import { tabRow } from "../components/tabRow.ts";
export function ExpensesPage({ v }) {
  const { t: translateUi } = useTranslation();
  return v.isExpenses ? (
    <div
      style={css(
        "display:flex;flex-direction:column;gap:18px;animation:fadeUp .45s cubic-bezier(.2,.8,.2,1) backwards",
      )}
    >
      <div
        className="m-bar"
        style={css("display:flex;align-items:center;gap:9px;flex-wrap:wrap")}
      >
        <div
          ref={tabRow}
          className="m-seg"
          style={css(
            "display:inline-flex;gap:4px;padding:4px;background:#ECE7E8;border-radius:999px;flex-wrap:wrap",
          )}
        >
          {(v.xTabs || []).map((t, $index) => {
            return (
              <button
                key={$index}
                onClick={t.onClick}
                aria-pressed={t.on}
                style={css(
                  "border:0;background:" +
                    (t.bg ?? "") +
                    ";color:" +
                    (t.fg ?? "") +
                    ";box-shadow:" +
                    (t.sh ?? "") +
                    ";border-radius:999px;height:33px;padding:0 12px;cursor:pointer;font-weight:500;font-size:12px;display:inline-flex;align-items:center;gap:5px;transition:all .18s ease",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:16px",
                  )}
                >
                  {display(t.icon)}
                </span>
                {display(t.label)}
              </button>
            );
          })}
        </div>
        <div style={css("flex:1")} />
        <button
          className="om-061bcd8bad om-121e9873ad m-action"
          onClick={v.openExp}
          style={css(
            "background:#1F1A1C;color:#fff;border:0;border-radius:999px;font-weight:500;height:39px;padding:0 16px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -9px rgba(31,26,28,.6);transition:all .2s cubic-bezier(.2,.8,.2,1)",
          )}
        >
          <span
            style={css("font-family:'Material Symbols Rounded';font-size:18px")}
          >
            {translateUi("receipt_long")}
          </span>
          {translateUi("Registar despesa")}
        </button>
      </div>
      {v.xIsMonth ? (
        <>
          <div
            style={css(
              "display:flex;align-items:center;gap:7px;flex-wrap:wrap",
            )}
          >
            <div
              ref={tabRow}
              className="m-presets"
              role="group"
              aria-label={translateUi("Período")}
            >
              {(v.xPresets || []).map((p) => (
                <button
                  key={p.label}
                  className="om-0882f375f4 om-121e9873ad"
                  onClick={p.onClick}
                  aria-pressed={p.on}
                  style={css(
                    "border:1px solid " +
                      p.bd +
                      ";background:" +
                      p.bg +
                      ";color:" +
                      p.fg +
                      ";border-radius:999px;height:35px;padding:0 12px;cursor:pointer;font-weight:500;font-size:11px;transition:all .18s ease",
                  )}
                >
                  {display(p.label)}
                </button>
              ))}
            </div>
          </div>
          <div
            style={css(
              "display:flex;align-items:center;gap:7px;flex-wrap:wrap",
            )}
          >
            <button
              className="om-5aa0d55904"
              onClick={v.xPrevM}
              title={translateUi("Ir para {{period}}", { period: v.xPrevL })}
              aria-label={translateUi("Ir para {{period}}", {
                period: v.xPrevL,
              })}
              style={css(
                "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;background:#fff",
              )}
            >
              <span
                style={css(
                  "font-family:'Material Symbols Rounded';font-size:18px",
                )}
              >
                {translateUi("chevron_left")}
              </span>
            </button>
            <div
              style={css(
                "font-size:16px;font-weight:600;min-width:131px;text-align:center",
              )}
            >
              {display(v.xMonthL)}
            </div>
            <button
              className="om-5aa0d55904"
              onClick={v.xNextM}
              title={translateUi("Ir para {{period}}", {
                period: v.xNextPeriodL,
              })}
              aria-label={translateUi("Ir para {{period}}", {
                period: v.xNextPeriodL,
              })}
              style={css(
                "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;background:#fff",
              )}
            >
              <span
                style={css(
                  "font-family:'Material Symbols Rounded';font-size:18px",
                )}
              >
                {translateUi("chevron_right")}
              </span>
            </button>
            {v.xIsNow ? (
              <span
                style={css(
                  "font-size:11px;font-weight:500;padding:4px 9px;border-radius:999px;background:#FDECEF;color:#B50F35",
                )}
              >
                {display(v.xNowL)}
              </span>
            ) : null}
            {v.xForecastL ? (
              <span
                style={css(
                  "font-size:11px;font-weight:500;padding:4px 9px;border-radius:999px;background:#EEF0F4;color:#4A5160",
                )}
              >
                {display(v.xForecastL)}
              </span>
            ) : null}
            {!v.xIsNow ? (
              <button
                className="om-17278d0c8b"
                onClick={v.xToday}
                style={css(
                  "border:0;background:transparent;color:#B50F35;font-weight:500;cursor:pointer;font-size:11px;padding:5px 9px;border-radius:999px",
                )}
              >
                {translateUi("Voltar ao mês corrente")}
              </button>
            ) : null}
          </div>
          <div
            className="m-kpis"
            style={css(
              "display:grid;grid-template-columns:repeat(auto-fit,minmax(184px,1fr));gap:12px",
            )}
          >
            {(v.xKpis || []).map((k, $index) => {
              return (
                <div
                  key={$index}
                  style={css(
                    "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:16px;display:flex;flex-direction:column;gap:5px",
                  )}
                >
                  <div
                    style={css(
                      "display:flex;align-items:center;justify-content:space-between;gap:7px;font-size:11px;color:#6E6668",
                    )}
                  >
                    <span>{display(k.label)}</span>
                    <span
                      style={css(
                        "width:26px;height:26px;border-radius:9px;background:" +
                          (k.bg ?? "") +
                          ";color:" +
                          (k.fg ?? "") +
                          ";display:grid;place-items:center",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:16px",
                        )}
                      >
                        {display(k.icon)}
                      </span>
                    </span>
                  </div>
                  <div
                    style={css(
                      "font-size:21px;font-weight:600;letter-spacing:-.02em;color:" +
                        (k.fg ?? "") +
                        "",
                    )}
                  >
                    {display(k.val)}
                  </div>
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {display(k.sub)}
                  </div>
                </div>
              );
            })}
          </div>
          <div
            style={css(
              "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:14px 18px;display:flex;flex-direction:column;gap:9px",
            )}
          >
            <div
              style={css(
                "display:flex;justify-content:space-between;gap:11px;flex-wrap:wrap;font-size:12px",
              )}
            >
              <span style={css("font-weight:600")}>{display(v.xProgL)}</span>
              <span style={css("color:#6E6668")}>{display(v.xProgN)}</span>
            </div>
            <div
              style={css(
                "display:flex;height:9px;border-radius:87px;overflow:hidden;background:#F4F0F1",
              )}
            >
              <div
                style={css(
                  "width:" + (v.xPaidPct ?? "") + ";background:#3E9A6A",
                )}
              />
              <div
                style={css(
                  "width:" + (v.xOpenPct ?? "") + ";background:#F2C27B",
                )}
              />
            </div>
            <div
              style={css(
                "display:flex;gap:14px;font-size:11px;color:#6E6668;flex-wrap:wrap",
              )}
            >
              <span
                style={css("display:inline-flex;align-items:center;gap:5px")}
              >
                <span
                  style={css(
                    "width:9px;height:9px;border-radius:3px;background:#3E9A6A",
                  )}
                />
                {translateUi("Pago")}
              </span>
              <span
                style={css("display:inline-flex;align-items:center;gap:5px")}
              >
                <span
                  style={css(
                    "width:9px;height:9px;border-radius:3px;background:#F2C27B",
                  )}
                />
                {translateUi("Por pagar e previsto")}
              </span>
            </div>
          </div>
          <div
            style={css(
              "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,368px),1fr));gap:18px;align-items:start",
            )}
          >
            <div
              style={css(
                "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);overflow:hidden",
              )}
            >
              <div
                style={css(
                  "display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #ECE7E8;gap:11px",
                )}
              >
                <div>
                  <div style={css("font-weight:600;font-size:14px")}>
                    {translateUi("A seguir")}
                  </div>
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {translateUi("Dívidas e despesas previstas por confirmar")}
                  </div>
                </div>
              </div>
              {(v.xGroups || []).map((g, $index) => {
                const v67 = {
                  ...v,
                  g,
                  $index,
                };
                return (
                  <React.Fragment key={$index}>
                    <div
                      style={css(
                        "display:flex;align-items:center;justify-content:space-between;gap:11px;padding:9px 18px;background:#FBFAFA;border-bottom:1px solid #F1ECED;font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase",
                      )}
                    >
                      <span style={css("color:" + (v67.g.fg ?? "") + "")}>
                        {display(v67.g.label)}
                        {" " + translateUi("·") + " "}
                        {display(v67.g.n)}
                      </span>
                      <span style={css("color:#1F1A1C")}>
                        {display(v67.g.sum)}
                      </span>
                    </div>
                    {(v67.g.items || []).map((e, $index) => {
                      const v68 = {
                        ...v67,
                        e,
                        $index,
                      };
                      return (
                        <div
                          key={$index}
                          className="om-81b864554d"
                          role="button"
                          onClick={v68.e.onOpen}
                          style={css(
                            "display:flex;align-items:center;gap:11px;padding:9px 18px;border-bottom:1px solid #F4F0F1;cursor:pointer;flex-wrap:wrap;transition:background .15s ease",
                          )}
                        >
                          <div
                            style={css(
                              "width:40px;text-align:center;flex-shrink:0",
                            )}
                          >
                            <div
                              style={css(
                                "font-size:14px;font-weight:600;line-height:1.1",
                              )}
                            >
                              {display(v68.e.dueL)}
                            </div>
                          </div>
                          <span
                            style={css(
                              "width:30px;height:30px;border-radius:9px;background:" +
                                (v68.e.cBg ?? "") +
                                ";color:" +
                                (v68.e.cFg ?? "") +
                                ";display:grid;place-items:center;flex-shrink:0",
                            )}
                          >
                            <span
                              style={css(
                                "font-family:'Material Symbols Rounded';font-size:16px",
                              )}
                            >
                              {display(v68.e.icon)}
                            </span>
                          </span>
                          <div style={css("flex:1;min-width:123px")}>
                            <div
                              style={css(
                                "font-weight:500;display:flex;align-items:center;gap:5px",
                              )}
                            >
                              {display(v68.e.title)}
                              {v68.e.isRec ? (
                                <span
                                  title={translateUi("Recorrente")}
                                  style={css(
                                    "font-family:'Material Symbols Rounded';font-size:13px;color:#8A8083",
                                  )}
                                >
                                  {translateUi("autorenew")}
                                </span>
                              ) : null}
                            </div>
                            <div
                              style={css(
                                "font-size:11px;color:#6E6668;display:flex;gap:5px;align-items:center;flex-wrap:wrap",
                              )}
                            >
                              {display(v68.e.amtL)}
                              {" " + translateUi("·") + " "}
                              <span
                                style={css(
                                  "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                                    (v68.e.stBg ?? "") +
                                    ";color:" +
                                    (v68.e.stFg ?? "") +
                                    ";white-space:nowrap",
                                )}
                              >
                                {display(v68.e.stL)}
                              </span>
                            </div>
                          </div>
                          <div
                            className="m-end"
                            style={css(
                              "display:flex;align-items:center;gap:2px",
                            )}
                          >
                            {v68.e.canDebt ? (
                              <button
                                className="om-94510c447a"
                                onClick={v68.e.onDebt}
                                title={translateUi("Marcar como dívida")}
                                style={css(
                                  "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
                                )}
                              >
                                <span
                                  style={css(
                                    "font-family:'Material Symbols Rounded';font-size:17px",
                                  )}
                                >
                                  {translateUi("pending_actions")}
                                </span>
                              </button>
                            ) : null}
                            {v68.e.canCancel ? (
                              <button
                                className="om-ec4fb52db1"
                                onClick={v68.e.onCancel}
                                title={translateUi("Cancelar despesa")}
                                style={css(
                                  "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
                                )}
                              >
                                <span
                                  style={css(
                                    "font-family:'Material Symbols Rounded';font-size:17px",
                                  )}
                                >
                                  {translateUi("block")}
                                </span>
                              </button>
                            ) : null}
                            {v68.e.canPay ? (
                              <button
                                className="om-f2f98c58d1 om-121e9873ad"
                                onClick={v68.e.onPay}
                                style={css(
                                  "background:#D9123F;color:#fff;border:0;border-radius:999px;font-weight:500;padding:6px 11px;font-size:11px;margin-left:2px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                                )}
                              >
                                <span
                                  style={css(
                                    "font-family:'Material Symbols Rounded';font-size:14px",
                                  )}
                                >
                                  {translateUi("check")}
                                </span>
                                {translateUi("Pagar")}
                              </button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </React.Fragment>
                );
              })}
              {v.xNoGroups ? (
                <div
                  style={css(
                    "padding:28px 18px;text-align:center;color:#6E6668;font-size:12px",
                  )}
                >
                  {translateUi("Sem despesas pendentes. Está tudo em dia.")}
                </div>
              ) : null}
              <button
                className="om-b7add82c7b"
                onClick={v.goRec}
                style={css(
                  "width:100%;display:flex;align-items:center;gap:11px;padding:12px 18px;border:0;background:#FBF8F8;cursor:pointer;text-align:left;font:inherit;color:inherit;transition:background .15s ease",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:18px;color:#6E6668",
                  )}
                >
                  {translateUi("event_upcoming")}
                </span>
                <div style={css("flex:1;min-width:0")}>
                  <div style={css("font-weight:500")}>{display(v.xNextL)}</div>
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {display(v.xNextN)}
                  </div>
                </div>
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:18px;color:#B5ABAE",
                  )}
                >
                  {translateUi("chevron_right")}
                </span>
              </button>
            </div>
            <div
              style={css(
                "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);overflow:hidden",
              )}
            >
              <div
                style={css(
                  "display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #ECE7E8;gap:11px",
                )}
              >
                <div>
                  <div style={css("font-weight:600;font-size:14px")}>
                    {translateUi("Por categoria")}
                  </div>
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {display(v.xMonthL)}
                    {" " + translateUi("· clique para ver o histórico")}
                  </div>
                </div>
                <button
                  className="om-17278d0c8b"
                  onClick={v.goRep}
                  style={css(
                    "border:0;background:transparent;color:#B50F35;font-weight:500;cursor:pointer;font-size:11px;padding:5px 9px;border-radius:999px;display:inline-flex;align-items:center;gap:4px",
                  )}
                >
                  {translateUi("Relatório")}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:14px",
                    )}
                  >
                    {translateUi("arrow_forward")}
                  </span>
                </button>
              </div>
              <div
                style={css(
                  "display:flex;flex-direction:column;padding:7px 9px",
                )}
              >
                {(v.mCatRows || []).map((c, $index) => {
                  return (
                    <button
                      key={$index}
                      className="om-81b864554d"
                      onClick={c.onClick}
                      style={css(
                        "display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:11px;align-items:center;padding:8px 9px;border:0;background:transparent;border-radius:12px;cursor:pointer;text-align:left;font:inherit;color:inherit;transition:background .15s ease",
                      )}
                    >
                      <span
                        style={css(
                          "width:30px;height:30px;border-radius:9px;background:" +
                            (c.bg ?? "") +
                            ";color:" +
                            (c.fg ?? "") +
                            ";display:grid;place-items:center",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:16px",
                          )}
                        >
                          {display(c.icon)}
                        </span>
                      </span>
                      <div
                        style={css(
                          "min-width:0;display:flex;flex-direction:column;gap:4px",
                        )}
                      >
                        <div
                          style={css(
                            "display:flex;justify-content:space-between;gap:7px;font-size:12px",
                          )}
                        >
                          <span
                            style={css(
                              "font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                            )}
                          >
                            {display(c.label)}
                          </span>
                          <span
                            style={css(
                              "color:#6E6668;font-size:11px;white-space:nowrap",
                            )}
                          >
                            {display(c.n)}
                            {" " + translateUi("·") + " "}
                            {display(c.share)}
                          </span>
                        </div>
                        <div
                          style={css(
                            "height:5px;border-radius:8px;background:#F4F0F1;overflow:hidden",
                          )}
                        >
                          <div
                            style={css(
                              "height:100%;width:" +
                                (c.pct ?? "") +
                                ";background:" +
                                (c.fg ?? "") +
                                ";border-radius:8px",
                            )}
                          />
                        </div>
                      </div>
                      <span
                        style={css(
                          "font-weight:600;white-space:nowrap;min-width:79px;text-align:right",
                        )}
                      >
                        {display(c.sumL)}
                      </span>
                    </button>
                  );
                })}
                {v.xNoCats ? (
                  <div
                    style={css(
                      "padding:21px;text-align:center;color:#6E6668;font-size:12px",
                    )}
                  >
                    {translateUi(
                      v.xOneMonth
                        ? "Sem despesas neste mês."
                        : "Sem despesas neste período.",
                    )}
                  </div>
                ) : null}
                {v.xMoreCats ? (
                  <button
                    className="om-b7add82c7b"
                    onClick={v.toggleAllCats}
                    style={css(
                      "border:0;background:transparent;color:#4A4245;font-weight:500;cursor:pointer;font-size:11px;padding:9px;border-radius:11px",
                    )}
                  >
                    {display(v.xMoreCatsL)}
                  </button>
                ) : null}
              </div>
            </div>
          </div>
          <div
            style={css(
              "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);overflow:hidden",
            )}
          >
            <div
              style={css(
                "display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #ECE7E8;gap:11px;flex-wrap:wrap",
              )}
            >
              <div>
                <div style={css("font-weight:600;font-size:14px")}>
                  {translateUi("Pagas em") + " "}
                  {display(v.xMonthIn)}
                </div>
                <div style={css("font-size:11px;color:#6E6668")}>
                  {display(v.xmpN)}
                  {" " + translateUi("· mais recentes primeiro")}
                </div>
              </div>
              <div style={css("font-weight:600;font-size:16px;color:#1E6B43")}>
                {display(v.xmpTot)}
              </div>
            </div>
            {(v.xmpRows || []).map((e, $index) => {
              return (
                <div
                  key={$index}
                  className="om-81b864554d"
                  role="button"
                  onClick={e.onOpen}
                  style={css(
                    "display:flex;align-items:center;gap:11px;padding:9px 18px;border-bottom:1px solid #F4F0F1;cursor:pointer;flex-wrap:wrap;transition:background .15s ease",
                  )}
                >
                  <div style={css("width:46px;flex-shrink:0")}>
                    <div style={css("font-weight:600")}>{display(e.date)}</div>
                  </div>
                  <span
                    style={css(
                      "width:30px;height:30px;border-radius:9px;background:" +
                        (e.cBg ?? "") +
                        ";color:" +
                        (e.cFg ?? "") +
                        ";display:grid;place-items:center;flex-shrink:0",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px",
                      )}
                    >
                      {display(e.icon)}
                    </span>
                  </span>
                  <div style={css("flex:1;min-width:140px")}>
                    <div
                      style={css(
                        "font-weight:500;display:flex;align-items:center;gap:5px",
                      )}
                    >
                      {display(e.title)}
                      {e.isRec ? (
                        <span
                          title={translateUi("Recorrente")}
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:13px;color:#8A8083",
                          )}
                        >
                          {translateUi("autorenew")}
                        </span>
                      ) : null}
                    </div>
                    <div style={css("font-size:11px;color:#6E6668")}>
                      {display(e.catL)}
                      {" " + translateUi("·") + " "}
                      {display(e.method)}
                    </div>
                  </div>
                  <div style={css("font-weight:600;white-space:nowrap")}>
                    {display(e.amtL)}
                  </div>
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:18px;color:#B5ABAE",
                    )}
                  >
                    {translateUi("chevron_right")}
                  </span>
                </div>
              );
            })}
            {v.xmpEmpty ? (
              <div
                style={css(
                  "padding:25px 18px;text-align:center;color:#6E6668;font-size:12px",
                )}
              >
                {translateUi(
                  v.xOneMonth
                    ? "Ainda sem despesas pagas neste mês."
                    : "Ainda sem despesas pagas neste período.",
                )}
              </div>
            ) : null}
            {v.xmpPg.has ? (
              <div
                className="m-pager"
                style={css(
                  "display:flex;align-items:center;gap:11px;padding:11px 14px;flex-wrap:wrap;font-size:11px;color:#6E6668",
                )}
              >
                <span>
                  {translateUi("A mostrar") + " "}
                  {display(v.xmpPg.range)}
                </span>
                <div style={css("position:relative")}>
                  <select
                    value={v.xmpPg.sizeV}
                    onChange={v.xmpPg.onSize}
                    style={css(
                      "appearance:none;-webkit-appearance:none;height:30px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 26px 0 11px;cursor:pointer;font:inherit;font-size:11px",
                    )}
                  >
                    <option value="8">{translateUi("8 por página")}</option>
                    <option value="10">{translateUi("10 por página")}</option>
                    <option value="25">{translateUi("25 por página")}</option>
                    <option value="50">{translateUi("50 por página")}</option>
                  </select>
                  <span
                    style={css(
                      "position:absolute;right:9px;top:50%;transform:translateY(-50%);pointer-events:none;font-family:'Material Symbols Rounded';font-size:16px;color:#6E6668",
                    )}
                  >
                    {translateUi("expand_more")}
                  </span>
                </div>
                <div style={css("flex:1")} />
                <div style={css("display:flex;align-items:center;gap:4px")}>
                  <button
                    className="om-5aa0d55904"
                    onClick={v.xmpPg.prev}
                    title={translateUi("Anterior")}
                    style={css(
                      "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                        (v.xmpPg.prevOp ?? "") +
                        "",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:18px",
                      )}
                    >
                      {translateUi("chevron_left")}
                    </span>
                  </button>
                  {(v.xmpPg.pages || []).map((p, $index) => {
                    return (
                      <button
                        key={$index}
                        className="om-c436fafbd3"
                        onClick={p.onClick}
                        style={css(
                          "border:0;background:" +
                            (p.bg ?? "") +
                            ";color:" +
                            (p.fg ?? "") +
                            ";min-width:30px;height:30px;border-radius:999px;cursor:pointer;font:inherit;font-size:11px;font-weight:500",
                        )}
                      >
                        {display(p.label)}
                      </button>
                    );
                  })}
                  <button
                    className="om-5aa0d55904"
                    onClick={v.xmpPg.next}
                    title={translateUi("Seguinte")}
                    style={css(
                      "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                        (v.xmpPg.nextOp ?? "") +
                        "",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:18px",
                      )}
                    >
                      {translateUi("chevron_right")}
                    </span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
      {v.xIsList ? (
        <div
          style={css(
            "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);overflow:hidden",
          )}
        >
          <div
            ref={tabRow}
            className="m-tabs"
            style={css(
              "display:flex;align-items:center;gap:5px;padding:11px 14px;border-bottom:1px solid #ECE7E8;flex-wrap:wrap",
            )}
          >
            {(v.xStTabs || []).map((t, $index) => {
              return (
                <button
                  key={$index}
                  className="om-1dcbb34574"
                  onClick={t.onClick}
                  aria-pressed={t.on}
                  style={css(
                    "border:0;background:" +
                      (t.bg ?? "") +
                      ";color:" +
                      (t.fg ?? "") +
                      ";border-radius:999px;padding:7px 11px;cursor:pointer;font-weight:500;font-size:12px;transition:all .18s ease",
                  )}
                >
                  {display(t.label)}{" "}
                  <span style={css("opacity:.65")}>{display(t.n)}</span>
                </button>
              );
            })}
            <div style={css("flex:1")} />
            <button
              className="om-68465076a1 om-121e9873ad m-tabs-end"
              onClick={v.xExport}
              style={css(
                "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:7px 12px;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
              )}
            >
              <span
                style={css(
                  "font-family:'Material Symbols Rounded';font-size:16px",
                )}
              >
                {translateUi("download")}
              </span>
              {translateUi("Exportar")}
            </button>
          </div>
          <div
            className="m-filters"
            style={css(
              "display:flex;align-items:center;gap:7px;padding:11px 14px;border-bottom:1px solid #ECE7E8;flex-wrap:wrap",
            )}
          >
            <div
              className="m-search"
              style={css("position:relative;flex:1 1 228px;max-width:368px")}
            >
              <span
                style={css(
                  "position:absolute;left:11px;top:50%;transform:translateY(-50%);font-family:'Material Symbols Rounded';font-size:18px;color:#8A8083;pointer-events:none",
                )}
              >
                {translateUi("search")}
              </span>
              <input
                maxLength={LIMITS.search}
                className="om-af5a0dda1a om-bc94bb4ee8"
                value={v.xqV}
                onChange={v.onXq}
                placeholder={translateUi(
                  "Procurar descrição, fornecedor, referência ou notas…",
                )}
                style={css(
                  "height:35px;width:100%;border:1px solid transparent;background:#F5F2F3;border-radius:999px;padding:0 32px 0 35px;font:inherit;font-size:12px;transition:all .18s ease",
                )}
              />
              {v.xqHas ? (
                <button
                  className="om-509a9d3b9f"
                  onClick={v.clearXq}
                  style={css(
                    "position:absolute;right:5px;top:50%;transform:translateY(-50%);border:0;background:transparent;width:25px;height:25px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:14px",
                    )}
                  >
                    {translateUi("close")}
                  </span>
                </button>
              ) : null}
            </div>
            <div style={css("position:relative")}>
              <select
                value={v.xF.cat}
                onChange={v.onXCat}
                style={css(
                  "appearance:none;-webkit-appearance:none;height:35px;border:1px solid " +
                    (v.xCatBd ?? "") +
                    ";background:#fff;border-radius:999px;padding:0 30px 0 12px;cursor:pointer;font:inherit;font-size:11px;max-width:210px",
                )}
              >
                <option value="all">
                  {translateUi("Todas as categorias")}
                </option>
                {(v.xCatOpts || []).map((o, $index) => {
                  return (
                    <option key={$index} value={o.id}>
                      {display(o.label)}
                    </option>
                  );
                })}
              </select>
              <span
                style={css(
                  "position:absolute;right:9px;top:50%;transform:translateY(-50%);pointer-events:none;font-family:'Material Symbols Rounded';font-size:16px;color:#6E6668",
                )}
              >
                {translateUi("expand_more")}
              </span>
            </div>
            <button
              className="om-81b864554d"
              onClick={v.toggleXF}
              style={css(
                "border:1px solid " +
                  (v.xFBd ?? "") +
                  ";background:#fff;border-radius:999px;height:35px;padding:0 12px;cursor:pointer;font:inherit;font-size:11px;font-weight:500;display:inline-flex;align-items:center;gap:5px;transition:all .18s ease",
              )}
            >
              <span
                style={css(
                  "font-family:'Material Symbols Rounded';font-size:16px",
                )}
              >
                {translateUi("tune")}
              </span>
              {translateUi("Mais filtros")}
              {v.xFHas ? (
                <span
                  style={css(
                    "min-width:16px;height:16px;border-radius:87px;background:#1F1A1C;color:#fff;font-size:10px;display:grid;place-items:center;padding:0 4px",
                  )}
                >
                  {display(v.xFCount)}
                </span>
              ) : null}
            </button>
            {v.xFHas ? (
              <button
                className="om-5aa0d55904"
                onClick={v.clearXF}
                style={css(
                  "border:0;background:transparent;color:#4A4245;cursor:pointer;font:inherit;font-size:11px;font-weight:500;height:35px;padding:0 11px;border-radius:999px;display:inline-flex;align-items:center;gap:4px",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:16px",
                  )}
                >
                  {translateUi("close")}
                </span>
                {translateUi("Limpar")}
              </button>
            ) : null}
          </div>
          {v.xFOpen ? (
            <div
              style={css(
                "display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:11px;padding:12px 14px;border-bottom:1px solid #ECE7E8;background:#FBFAFA;align-items:end",
              )}
            >
              <label
                style={css(
                  "display:flex;flex-direction:column;gap:5px;font-size:11px;color:#6E6668",
                )}
              >
                {translateUi("Data de")}
                <input
                  className="om-4353988269"
                  type="date"
                  value={v.xF.from}
                  onChange={v.onXFrom}
                  style={css(
                    "height:35px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 11px;font:inherit;font-size:11px;transition:all .18s ease",
                  )}
                />
              </label>
              <label
                style={css(
                  "display:flex;flex-direction:column;gap:5px;font-size:11px;color:#6E6668",
                )}
              >
                {translateUi("Data até")}
                <input
                  className="om-4353988269"
                  type="date"
                  value={v.xF.to}
                  onChange={v.onXTo}
                  style={css(
                    "height:35px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 11px;font:inherit;font-size:11px;transition:all .18s ease",
                  )}
                />
              </label>
              <label
                style={css(
                  "display:flex;flex-direction:column;gap:5px;font-size:11px;color:#6E6668",
                )}
              >
                {translateUi("Valor mínimo (MT)")}
                <input
                  className="om-4353988269"
                  type="number"
                  min="0"
                  value={v.xF.min}
                  onChange={v.onXMin}
                  placeholder={translateUi("0")}
                  style={css(
                    "height:35px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 11px;font:inherit;font-size:11px;transition:all .18s ease",
                  )}
                />
              </label>
              <label
                style={css(
                  "display:flex;flex-direction:column;gap:5px;font-size:11px;color:#6E6668",
                )}
              >
                {translateUi("Valor máximo (MT)")}
                <input
                  className="om-4353988269"
                  type="number"
                  min="0"
                  value={v.xF.max}
                  onChange={v.onXMax}
                  placeholder={translateUi("Sem limite")}
                  style={css(
                    "height:35px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 11px;font:inherit;font-size:11px;transition:all .18s ease",
                  )}
                />
              </label>
              <label
                style={css(
                  "display:flex;flex-direction:column;gap:5px;font-size:11px;color:#6E6668",
                )}
              >
                {translateUi("Método")}
                <div style={css("position:relative")}>
                  <select
                    value={v.xF.meth}
                    onChange={v.onXMeth}
                    style={css(
                      "appearance:none;-webkit-appearance:none;height:35px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 30px 0 12px;cursor:pointer;font:inherit;font-size:11px;max-width:210px;width:100%;max-width:none",
                    )}
                  >
                    <option value="all">{translateUi("Todos")}</option>
                    {(v.xMethOpts || []).map((m, $index) => {
                      return (
                        <option key={$index} value={m}>
                          {display(m)}
                        </option>
                      );
                    })}
                  </select>
                  <span
                    style={css(
                      "position:absolute;right:9px;top:50%;transform:translateY(-50%);pointer-events:none;font-family:'Material Symbols Rounded';font-size:16px;color:#6E6668",
                    )}
                  >
                    {translateUi("expand_more")}
                  </span>
                </div>
              </label>
              <label
                style={css(
                  "display:flex;flex-direction:column;gap:5px;font-size:11px;color:#6E6668",
                )}
              >
                {translateUi("Tipo")}
                <div style={css("position:relative")}>
                  <select
                    value={v.xF.rec}
                    onChange={v.onXRec}
                    style={css(
                      "appearance:none;-webkit-appearance:none;height:35px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 30px 0 12px;cursor:pointer;font:inherit;font-size:11px;max-width:210px;width:100%;max-width:none",
                    )}
                  >
                    <option value="all">
                      {translateUi("Recorrentes e pontuais")}
                    </option>
                    <option value="rec">{translateUi("Só recorrentes")}</option>
                    <option value="one">{translateUi("Só pontuais")}</option>
                  </select>
                  <span
                    style={css(
                      "position:absolute;right:9px;top:50%;transform:translateY(-50%);pointer-events:none;font-family:'Material Symbols Rounded';font-size:16px;color:#6E6668",
                    )}
                  >
                    {translateUi("expand_more")}
                  </span>
                </div>
              </label>
            </div>
          ) : null}
          <div style={css("overflow-x:auto")}>
            <div className="m-table" style={css("min-width:823px")}>
              <div
                className="m-head"
                style={css(
                  "display:grid;grid-template-columns:79px minmax(0,2.4fr) minmax(0,1.6fr) 1fr 1fr 147px;gap:11px;padding:11px 18px;font-size:11px;font-weight:600;color:#6E6668;letter-spacing:.04em;text-transform:uppercase;background:#FBFAFA;border-bottom:1px solid #ECE7E8",
                )}
              >
                <div>
                  <button
                    className="om-38d359d5ab"
                    onClick={v.xLHd.date.onClick}
                    style={css(
                      "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                        (v.xLHd.date.fg ?? "") +
                        ";justify-self:start;text-align:left;transition:opacity .18s ease",
                    )}
                  >
                    {display(v.xLHd.date.label)}
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:13px",
                      )}
                    >
                      {display(v.xLHd.date.icon)}
                    </span>
                  </button>
                </div>
                <div>
                  <button
                    className="om-38d359d5ab"
                    onClick={v.xLHd.title.onClick}
                    style={css(
                      "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                        (v.xLHd.title.fg ?? "") +
                        ";justify-self:start;text-align:left;transition:opacity .18s ease",
                    )}
                  >
                    {display(v.xLHd.title.label)}
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:13px",
                      )}
                    >
                      {display(v.xLHd.title.icon)}
                    </span>
                  </button>
                </div>
                <div>
                  <button
                    className="om-38d359d5ab"
                    onClick={v.xLHd.cat.onClick}
                    style={css(
                      "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                        (v.xLHd.cat.fg ?? "") +
                        ";justify-self:start;text-align:left;transition:opacity .18s ease",
                    )}
                  >
                    {display(v.xLHd.cat.label)}
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:13px",
                      )}
                    >
                      {display(v.xLHd.cat.icon)}
                    </span>
                  </button>
                </div>
                <div>
                  <button
                    className="om-38d359d5ab"
                    onClick={v.xLHd.amt.onClick}
                    style={css(
                      "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                        (v.xLHd.amt.fg ?? "") +
                        ";justify-self:start;text-align:left;transition:opacity .18s ease",
                    )}
                  >
                    {display(v.xLHd.amt.label)}
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:13px",
                      )}
                    >
                      {display(v.xLHd.amt.icon)}
                    </span>
                  </button>
                </div>
                <div>
                  <button
                    className="om-38d359d5ab"
                    onClick={v.xLHd.st.onClick}
                    style={css(
                      "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                        (v.xLHd.st.fg ?? "") +
                        ";justify-self:start;text-align:left;transition:opacity .18s ease",
                    )}
                  >
                    {display(v.xLHd.st.label)}
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:13px",
                      )}
                    >
                      {display(v.xLHd.st.icon)}
                    </span>
                  </button>
                </div>
                <div style={css("text-align:right")}>
                  {translateUi("Acções")}
                </div>
              </div>
              {(v.xRows || []).map((e, $index) => {
                return (
                  <div
                    key={$index}
                    className="om-81b864554d m-row m-row-expense"
                    role="button"
                    onClick={e.onOpen}
                    style={css(
                      "display:grid;grid-template-columns:79px minmax(0,2.4fr) minmax(0,1.6fr) 1fr 1fr 147px;gap:11px;align-items:center;padding:10px 18px;border-bottom:1px solid #F4F0F1;cursor:pointer;transition:background .15s ease",
                    )}
                  >
                    <div>
                      <div style={css("font-weight:500")}>
                        {display(e.date)}
                      </div>
                      <div style={css("font-size:11px;color:#8A8083")}>
                        {display(e.dateSub)}
                      </div>
                    </div>
                    <div style={css("min-width:0")}>
                      <div
                        style={css(
                          "font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:5px",
                        )}
                      >
                        <span
                          style={css("overflow:hidden;text-overflow:ellipsis")}
                        >
                          {display(e.title)}
                        </span>
                        {e.isRec ? (
                          <span
                            title={translateUi("Recorrente")}
                            style={css(
                              "font-family:'Material Symbols Rounded';font-size:13px;color:#8A8083",
                            )}
                          >
                            {translateUi("autorenew")}
                          </span>
                        ) : null}
                      </div>
                      <div
                        style={css(
                          "font-size:11px;color:#6E6668;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                        )}
                      >
                        {display(e.supplier)}
                      </div>
                    </div>
                    <span
                      style={css(
                        "display:inline-flex;align-items:center;gap:5px;min-width:0;font-size:11px",
                      )}
                    >
                      <span
                        style={css(
                          "width:23px;height:23px;border-radius:7px;background:" +
                            (e.cBg ?? "") +
                            ";color:" +
                            (e.cFg ?? "") +
                            ";display:grid;place-items:center;flex-shrink:0",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:14px",
                          )}
                        >
                          {display(e.icon)}
                        </span>
                      </span>
                      <span
                        style={css(
                          "white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                        )}
                      >
                        {display(e.catL)}
                      </span>
                    </span>
                    <div style={css("font-weight:600;white-space:nowrap")}>
                      {display(e.amtL)}
                    </div>
                    <div>
                      <span
                        style={css(
                          "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                            (e.stBg ?? "") +
                            ";color:" +
                            (e.stFg ?? "") +
                            ";white-space:nowrap",
                        )}
                      >
                        {display(e.stL)}
                      </span>
                    </div>
                    <div
                      style={css(
                        "display:flex;justify-content:flex-end;align-items:center;gap:2px",
                      )}
                    >
                      {e.canDebt ? (
                        <button
                          className="om-94510c447a"
                          onClick={e.onDebt}
                          title={translateUi("Marcar como dívida")}
                          style={css(
                            "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
                          )}
                        >
                          <span
                            style={css(
                              "font-family:'Material Symbols Rounded';font-size:17px",
                            )}
                          >
                            {translateUi("pending_actions")}
                          </span>
                        </button>
                      ) : null}
                      {e.canCancel ? (
                        <button
                          className="om-ec4fb52db1"
                          onClick={e.onCancel}
                          title={translateUi("Cancelar despesa")}
                          style={css(
                            "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
                          )}
                        >
                          <span
                            style={css(
                              "font-family:'Material Symbols Rounded';font-size:17px",
                            )}
                          >
                            {translateUi("block")}
                          </span>
                        </button>
                      ) : null}
                      {e.canPay ? (
                        <button
                          className="om-f2f98c58d1 om-121e9873ad"
                          onClick={e.onPay}
                          style={css(
                            "background:#D9123F;color:#fff;border:0;border-radius:999px;font-weight:500;padding:6px 11px;font-size:11px;margin-left:2px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                          )}
                        >
                          <span
                            style={css(
                              "font-family:'Material Symbols Rounded';font-size:14px",
                            )}
                          >
                            {translateUi("check")}
                          </span>
                          {translateUi("Pagar")}
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
              {v.xEmpty ? (
                <div
                  style={css(
                    "padding:35px 18px;text-align:center;color:#6E6668;font-size:12px;display:flex;flex-direction:column;align-items:center;gap:5px",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:25px;color:#C9BFC2",
                    )}
                  >
                    {translateUi("search_off")}
                  </span>
                  {translateUi("Nenhuma despesa corresponde aos filtros.")}
                </div>
              ) : null}
            </div>
          </div>
          <div
            style={css(
              "display:flex;justify-content:space-between;gap:11px;padding:11px 18px;border-bottom:1px solid #F4F0F1;font-size:11px;flex-wrap:wrap",
            )}
          >
            <span style={css("color:#6E6668")}>
              {display(v.xFiltN)}
              {" " + translateUi("· excluindo canceladas")}
            </span>
            <span style={css("font-weight:600")}>
              {translateUi("Total") + " "}
              {display(v.xFiltTot)}
            </span>
          </div>
          {v.xLPg.has ? (
            <div
              className="m-pager"
              style={css(
                "display:flex;align-items:center;gap:11px;padding:11px 14px;flex-wrap:wrap;font-size:11px;color:#6E6668",
              )}
            >
              <span>
                {translateUi("A mostrar") + " "}
                {display(v.xLPg.range)}
              </span>
              <div style={css("position:relative")}>
                <select
                  value={v.xLPg.sizeV}
                  onChange={v.xLPg.onSize}
                  style={css(
                    "appearance:none;-webkit-appearance:none;height:30px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 26px 0 11px;cursor:pointer;font:inherit;font-size:11px",
                  )}
                >
                  <option value="8">{translateUi("8 por página")}</option>
                  <option value="10">{translateUi("10 por página")}</option>
                  <option value="25">{translateUi("25 por página")}</option>
                  <option value="50">{translateUi("50 por página")}</option>
                </select>
                <span
                  style={css(
                    "position:absolute;right:9px;top:50%;transform:translateY(-50%);pointer-events:none;font-family:'Material Symbols Rounded';font-size:16px;color:#6E6668",
                  )}
                >
                  {translateUi("expand_more")}
                </span>
              </div>
              <div style={css("flex:1")} />
              <div style={css("display:flex;align-items:center;gap:4px")}>
                <button
                  className="om-5aa0d55904"
                  onClick={v.xLPg.prev}
                  title={translateUi("Anterior")}
                  style={css(
                    "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                      (v.xLPg.prevOp ?? "") +
                      "",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:18px",
                    )}
                  >
                    {translateUi("chevron_left")}
                  </span>
                </button>
                {(v.xLPg.pages || []).map((p, $index) => {
                  return (
                    <button
                      key={$index}
                      className="om-c436fafbd3"
                      onClick={p.onClick}
                      style={css(
                        "border:0;background:" +
                          (p.bg ?? "") +
                          ";color:" +
                          (p.fg ?? "") +
                          ";min-width:30px;height:30px;border-radius:999px;cursor:pointer;font:inherit;font-size:11px;font-weight:500",
                      )}
                    >
                      {display(p.label)}
                    </button>
                  );
                })}
                <button
                  className="om-5aa0d55904"
                  onClick={v.xLPg.next}
                  title={translateUi("Seguinte")}
                  style={css(
                    "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                      (v.xLPg.nextOp ?? "") +
                      "",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:18px",
                    )}
                  >
                    {translateUi("chevron_right")}
                  </span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
      {v.xIsRec ? (
        <div
          style={css(
            "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);overflow:hidden",
          )}
        >
          <div
            style={css(
              "display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #ECE7E8;gap:11px;flex-wrap:wrap",
            )}
          >
            <div>
              <div style={css("font-weight:600;font-size:14px")}>
                {translateUi("Despesas recorrentes ·") + " "}
                {display(v.xRecTot)}
                {" " + translateUi("por mês")}
              </div>
              <div style={css("font-size:11px;color:#6E6668")}>
                {display(v.xRecN)}
                {" " +
                  translateUi(
                    "· geradas automaticamente todos os meses como “Previstas”, à espera de confirmação",
                  )}
              </div>
            </div>
            <button
              className="om-68465076a1 om-121e9873ad"
              onClick={v.openExpRec}
              style={css(
                "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:8px 12px;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
              )}
            >
              <span
                style={css(
                  "font-family:'Material Symbols Rounded';font-size:16px",
                )}
              >
                {translateUi("add")}
              </span>
              {translateUi("Nova recorrente")}
            </button>
          </div>
          {(v.recRows || []).map((r, $index) => {
            return (
              <div
                key={$index}
                style={css(
                  "display:flex;align-items:center;gap:12px;padding:12px 18px;border-bottom:1px solid #F4F0F1;flex-wrap:wrap;opacity:" +
                    (r.op ?? "") +
                    "",
                )}
              >
                <span
                  style={css(
                    "width:35px;height:35px;border-radius:11px;background:" +
                      (r.bg ?? "") +
                      ";color:" +
                      (r.fg ?? "") +
                      ";display:grid;place-items:center;flex-shrink:0",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:18px",
                    )}
                  >
                    {display(r.icon)}
                  </span>
                </span>
                <div style={css("flex:2 1 193px;min-width:0")}>
                  <div
                    style={css(
                      "font-weight:600;display:flex;align-items:center;gap:7px;flex-wrap:wrap",
                    )}
                  >
                    {display(r.title)}
                    {r.paused ? (
                      <span
                        style={css(
                          "font-size:10px;font-weight:600;padding:2px 7px;border-radius:87px;background:#F3EEEF;color:#6E6668",
                        )}
                      >
                        {translateUi("Pausada")}
                      </span>
                    ) : null}
                  </div>
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {display(r.supplier)}
                    {" " + translateUi("·") + " "}
                    {display(r.catL)}
                  </div>
                </div>
                <div style={css("flex:1 1 123px")}>
                  <div style={css("font-weight:600")}>{display(r.amtL)}</div>
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {display(r.freq)}
                  </div>
                </div>
                <div style={css("flex:1.4 1 175px;min-width:0")}>
                  {r.hasCur ? (
                    <div
                      style={css(
                        "display:flex;align-items:center;gap:5px;flex-wrap:wrap",
                      )}
                    >
                      <span
                        style={css(
                          "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                            (r.curBg ?? "") +
                            ";color:" +
                            (r.curFg ?? "") +
                            "",
                        )}
                      >
                        {display(r.curSt)}
                      </span>
                      <span style={css("font-size:11px")}>
                        {display(r.curL)}
                      </span>
                    </div>
                  ) : null}
                  <div
                    style={css("font-size:11px;color:#6E6668;margin-top:3px")}
                  >
                    {display(r.last)}
                    {" " + translateUi("·") + " "}
                    {display(r.ytd)}
                  </div>
                </div>
                <div
                  style={css(
                    "display:flex;align-items:center;gap:2px;margin-left:auto",
                  )}
                >
                  {r.cur.canDebt ? (
                    <button
                      className="om-94510c447a"
                      onClick={r.cur.onDebt}
                      title={translateUi("Marcar como dívida")}
                      style={css(
                        "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:17px",
                        )}
                      >
                        {translateUi("pending_actions")}
                      </span>
                    </button>
                  ) : null}
                  {r.cur.canCancel ? (
                    <button
                      className="om-ec4fb52db1"
                      onClick={r.cur.onCancel}
                      title={translateUi("Cancelar despesa")}
                      style={css(
                        "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:17px",
                        )}
                      >
                        {translateUi("block")}
                      </span>
                    </button>
                  ) : null}
                  {r.cur.canPay ? (
                    <button
                      className="om-f2f98c58d1 om-121e9873ad"
                      onClick={r.cur.onPay}
                      style={css(
                        "background:#D9123F;color:#fff;border:0;border-radius:999px;font-weight:500;padding:6px 11px;font-size:11px;margin-left:2px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:14px",
                        )}
                      >
                        {translateUi("check")}
                      </span>
                      {translateUi("Pagar")}
                    </button>
                  ) : null}
                  <button
                    className="om-e899c3875b"
                    onClick={r.onHist}
                    title={translateUi("Ver histórico")}
                    style={css(
                      "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:17px",
                      )}
                    >
                      {translateUi("history")}
                    </span>
                  </button>
                  <button
                    className="om-e899c3875b"
                    onClick={r.onToggle}
                    title={r.toggleL}
                    style={css(
                      "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:17px",
                      )}
                    >
                      {display(r.toggleIcon)}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  ) : null;
}
