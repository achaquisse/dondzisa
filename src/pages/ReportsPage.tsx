import { useTranslation } from "react-i18next";
import { css } from "../style.ts";
import { display } from "../components/render.ts";
import { ReportTabs } from "../components/ReportTabs.tsx";
export function ReportsPage({ v }) {
  const { t: translateUi } = useTranslation();
  return v.isReports ? (
    <div
      style={css(
        "display:flex;flex-direction:column;gap:18px;animation:fadeUp .45s cubic-bezier(.2,.8,.2,1) backwards",
      )}
    >
      <div
        className="m-bar"
        style={css("display:flex;gap:7px;flex-wrap:wrap;align-items:center")}
      >
        <ReportTabs v={v} />
        <div style={css("flex:1")} />
        <div
          className="m-tools"
          style={css("display:flex;gap:7px;align-items:center;flex-wrap:wrap")}
        >
          <div className="range-pop">
            <button
              className="range-trigger"
              onClick={v.toggleRepRange}
              aria-expanded={v.repRangeOpen}
              aria-haspopup="dialog"
              aria-label={translateUi("Período do relatório: {{range}}", {
                range: v.repRangeLabel,
              })}
            >
              <span aria-hidden="true" className="range-icon">
                date_range
              </span>
              {display(v.repRangeLabel)}
              <span aria-hidden="true" className="range-icon range-chevron">
                expand_more
              </span>
            </button>
            {v.repRangeOpen ? (
              <>
                <div
                  aria-hidden="true"
                  className="range-scrim"
                  onClick={v.closeRepRange}
                />
                <div
                  role="dialog"
                  aria-label={translateUi("Escolher período")}
                  className="range-panel"
                >
                  <div className="range-presets">
                    {(v.rangePresets || []).map((p) => (
                      <button
                        key={p.label}
                        className={
                          "range-preset" + (p.active ? " range-preset-on" : "")
                        }
                        aria-pressed={p.active}
                        onClick={p.onClick}
                      >
                        {translateUi(p.label)}
                      </button>
                    ))}
                  </div>
                  <div className="range-custom">
                    <label>
                      {translateUi("De")}
                      <input
                        type="month"
                        value={v.repDraftFrom}
                        onChange={v.onRepDraft("from")}
                      />
                    </label>
                    <label>
                      {translateUi("Até")}
                      <input
                        type="month"
                        value={v.repDraftTo}
                        onChange={v.onRepDraft("to")}
                      />
                    </label>
                  </div>
                  <div className="range-actions">
                    <button className="range-cancel" onClick={v.closeRepRange}>
                      {translateUi("Cancelar")}
                    </button>
                    <button className="range-apply" onClick={v.applyRepRange}>
                      {translateUi("Aplicar")}
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
          {v.repIsStd ? (
            <>
              <button
                className="om-445d9d1e8b om-121e9873ad"
                onClick={v.exportXls}
                style={css(
                  "background:#fff;border:1px solid #E7E1E2;border-radius:999px;height:35px;padding:0 11px;cursor:pointer;font-weight:500;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                )}
              >
                {translateUi("Excel")}
              </button>
              <button
                className="om-2b6c6464b2 om-121e9873ad"
                onClick={v.exportPdf}
                style={css(
                  "background:#D9123F;color:#fff;border:0;border-radius:999px;height:35px;padding:0 12px;cursor:pointer;font-weight:500;display:inline-flex;gap:5px;align-items:center;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:16px",
                  )}
                >
                  {translateUi("download")}
                </span>
                {translateUi("PDF")}
              </button>
            </>
          ) : null}
        </div>
      </div>
      {v.repIsDesp ? (
        <>
          <div
            className="m-filters"
            style={css(
              "display:flex;align-items:center;gap:7px;flex-wrap:wrap",
            )}
          >
            <div style={css("position:relative")}>
              <select
                value={v.xRCatV}
                onChange={v.onXRCat}
                style={css(
                  "appearance:none;-webkit-appearance:none;height:35px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 30px 0 12px;cursor:pointer;font:inherit;font-size:11px;max-width:210px",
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
            <div style={css("flex:1")} />
            <button
              className="om-68465076a1 om-121e9873ad"
              onClick={v.xXls}
              style={css(
                "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;height:35px;padding:0 12px;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
              )}
            >
              <span
                style={css(
                  "font-family:'Material Symbols Rounded';font-size:16px",
                )}
              >
                {translateUi("table_view")}
              </span>
              {translateUi("Excel")}
            </button>
            <button
              className="om-68465076a1 om-121e9873ad"
              onClick={v.xPdf}
              style={css(
                "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;height:35px;padding:0 12px;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
              )}
            >
              <span
                style={css(
                  "font-family:'Material Symbols Rounded';font-size:16px",
                )}
              >
                {translateUi("picture_as_pdf")}
              </span>
              {translateUi("PDF")}
            </button>
          </div>
          <div
            className="m-kpis"
            style={css(
              "display:grid;grid-template-columns:repeat(auto-fit,minmax(184px,1fr));gap:12px",
            )}
          >
            {(v.xRepKpis || []).map((k, $index) => {
              return (
                <div
                  key={$index}
                  style={css(
                    "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:16px;display:flex;flex-direction:column;gap:4px",
                  )}
                >
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {display(k.label)}
                  </div>
                  <div
                    style={css(
                      "font-size:19px;font-weight:600;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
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
              "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:18px;display:flex;flex-direction:column;gap:14px",
            )}
            data-om-raster="true"
          >
            <div
              style={css(
                "display:flex;justify-content:space-between;gap:11px;flex-wrap:wrap",
              )}
            >
              <div>
                <div style={css("font-weight:600;font-size:14px")}>
                  {translateUi("Despesas por mês")}
                </div>
                <div style={css("font-size:11px;color:#6E6668")}>
                  {translateUi("Por data de vencimento · excluindo canceladas")}
                </div>
              </div>
              <div
                style={css(
                  "display:flex;gap:14px;font-size:11px;color:#6E6668;align-items:center",
                )}
              >
                <span
                  style={css("display:inline-flex;align-items:center;gap:5px")}
                >
                  <span
                    style={css(
                      "width:9px;height:9px;border-radius:3px;background:#1F1A1C",
                    )}
                  />
                  {translateUi("Pago")}
                </span>
                <span
                  style={css("display:inline-flex;align-items:center;gap:5px")}
                >
                  <span
                    style={css(
                      "width:9px;height:9px;border-radius:3px;background:#F4A3B5",
                    )}
                  />
                  {translateUi("Por pagar / previsto")}
                </span>
              </div>
            </div>
            <div
              style={css(
                "display:grid;grid-template-columns:35px minmax(0,1fr);gap:7px",
              )}
            >
              <div
                style={css(
                  "height:193px;display:flex;flex-direction:column;justify-content:space-between;font-size:10px;color:#A39A9D;text-align:right;padding-bottom:19px",
                )}
              >
                <span>{display(v.xRepMaxL)}</span>
                <span>{display(v.xRepMidL)}</span>
                <span>{translateUi("0")}</span>
              </div>
              <div
                style={css(
                  "display:flex;gap:9px;align-items:flex-end;height:193px;border-bottom:1px solid #ECE7E8;background:linear-gradient(#F4F0F1,#F4F0F1) 0 0/100% 1px no-repeat,linear-gradient(#F4F0F1,#F4F0F1) 0 50%/100% 1px no-repeat",
                )}
              >
                {(v.xRepBars || []).map((b, $index) => {
                  return (
                    <div
                      key={$index}
                      title={b.title}
                      style={css(
                        "flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;gap:5px",
                      )}
                    >
                      <div
                        style={css(
                          "flex:1;width:100%;max-width:40px;display:flex;flex-direction:column;justify-content:flex-end;position:relative",
                        )}
                      >
                        <div
                          style={css(
                            "font-size:10px;color:#4A4245;text-align:center;font-weight:500;margin-bottom:4px",
                          )}
                        >
                          {display(b.tot)}
                        </div>
                        <div
                          style={css(
                            "height:" +
                              (b.hOpen ?? "") +
                              ";background:#F4A3B5;border-radius:5px 5px 0 0",
                          )}
                        />
                        <div
                          style={css(
                            "height:" +
                              (b.hPaid ?? "") +
                              ";background:#1F1A1C;border-radius:2px",
                          )}
                        />
                      </div>
                      <div
                        style={css(
                          "font-size:11px;color:#6E6668;font-weight:" +
                            (b.fw ?? "") +
                            ";height:14px",
                        )}
                      >
                        {display(b.label)}
                      </div>
                    </div>
                  );
                })}
              </div>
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
                style={css("padding:14px 18px;border-bottom:1px solid #ECE7E8")}
              >
                <div style={css("font-weight:600;font-size:14px")}>
                  {translateUi("Por categoria")}
                </div>
                <div style={css("font-size:11px;color:#6E6668")}>
                  {translateUi(
                    "Total, peso, média mensal e variação face ao período anterior",
                  )}
                </div>
              </div>
              <div style={css("overflow-x:auto")}>
                <div className="m-table" style={css("min-width:455px")}>
                  <div
                    className="m-head-plain"
                    style={css(
                      "display:grid;grid-template-columns:minmax(0,2.2fr) 1fr 1fr 56px;gap:9px;padding:9px 18px;font-size:11px;font-weight:600;color:#6E6668;letter-spacing:.04em;text-transform:uppercase;background:#FBFAFA;border-bottom:1px solid #ECE7E8",
                    )}
                  >
                    <div>{translateUi("Categoria")}</div>
                    <div>{translateUi("Total")}</div>
                    <div>{translateUi("Média/mês")}</div>
                    <div style={css("text-align:right")}>
                      {translateUi("Var.")}
                    </div>
                  </div>
                  {(v.xRepCats || []).map((c, $index) => {
                    return (
                      <button
                        key={$index}
                        className="om-81b864554d m-row m-row-category"
                        onClick={c.onClick}
                        style={css(
                          "width:100%;display:grid;grid-template-columns:minmax(0,2.2fr) 1fr 1fr 56px;gap:9px;align-items:center;padding:9px 18px;border:0;border-bottom:1px solid #F4F0F1;background:#fff;cursor:pointer;text-align:left;font:inherit;color:inherit;transition:background .15s ease",
                        )}
                      >
                        <div
                          style={css(
                            "min-width:0;display:flex;align-items:center;gap:9px",
                          )}
                        >
                          <span
                            style={css(
                              "width:26px;height:26px;border-radius:8px;background:" +
                                (c.bg ?? "") +
                                ";color:" +
                                (c.fg ?? "") +
                                ";display:grid;place-items:center;flex-shrink:0",
                            )}
                          >
                            <span
                              style={css(
                                "font-family:'Material Symbols Rounded';font-size:15px",
                              )}
                            >
                              {display(c.icon)}
                            </span>
                          </span>
                          <div
                            style={css(
                              "min-width:0;flex:1;display:flex;flex-direction:column;gap:4px",
                            )}
                          >
                            <div
                              style={css(
                                "display:flex;justify-content:space-between;gap:5px;font-size:11px",
                              )}
                            >
                              <span
                                style={css(
                                  "font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                                )}
                              >
                                {display(c.label)}
                              </span>
                              <span style={css("color:#6E6668;font-size:11px")}>
                                {display(c.share)}
                              </span>
                            </div>
                            <div
                              style={css(
                                "height:4px;border-radius:8px;background:#F4F0F1;overflow:hidden",
                              )}
                            >
                              <div
                                style={css(
                                  "height:100%;width:" +
                                    (c.pct ?? "") +
                                    ";background:" +
                                    (c.fg ?? "") +
                                    "",
                                )}
                              />
                            </div>
                          </div>
                        </div>
                        <div style={css("font-weight:600;font-size:11px")}>
                          {display(c.sumL)}
                        </div>
                        <div
                          data-m-label={translateUi("Média/mês")}
                          style={css("font-size:11px;color:#4A4245")}
                        >
                          {display(c.avg)}
                        </div>
                        <div
                          style={css(
                            "text-align:right;font-size:11px;font-weight:600;color:" +
                              (c.dFg ?? "") +
                              "",
                          )}
                        >
                          {display(c.delta)}
                        </div>
                      </button>
                    );
                  })}
                  {v.xRepNoCats ? (
                    <div
                      style={css(
                        "padding:21px;text-align:center;color:#6E6668",
                      )}
                    >
                      {translateUi("Sem dados para o período.")}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
            <div style={css("display:flex;flex-direction:column;gap:18px")}>
              <div
                style={css(
                  "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:18px;display:flex;flex-direction:column;gap:11px",
                )}
              >
                <div style={css("font-weight:600;font-size:14px")}>
                  {translateUi("Fixas vs pontuais")}
                </div>
                <div
                  style={css(
                    "display:flex;height:12px;border-radius:87px;overflow:hidden;background:#F4F0F1",
                  )}
                >
                  <div
                    style={css(
                      "width:" + (v.xRecPct ?? "") + ";background:#5B3BA0",
                    )}
                  />
                  <div
                    style={css(
                      "width:" + (v.xOnePct ?? "") + ";background:#E89A2C",
                    )}
                  />
                </div>
                <div
                  style={css(
                    "display:grid;grid-template-columns:1fr 1fr;gap:11px",
                  )}
                >
                  <div>
                    <div
                      style={css(
                        "display:flex;align-items:center;gap:5px;font-size:11px;color:#6E6668",
                      )}
                    >
                      <span
                        style={css(
                          "width:9px;height:9px;border-radius:3px;background:#5B3BA0",
                        )}
                      />
                      {translateUi("Recorrentes ·") + " "}
                      {display(v.xRecPct)}
                    </div>
                    <div style={css("font-size:16px;font-weight:600")}>
                      {display(v.xRecL)}
                    </div>
                  </div>
                  <div>
                    <div
                      style={css(
                        "display:flex;align-items:center;gap:5px;font-size:11px;color:#6E6668",
                      )}
                    >
                      <span
                        style={css(
                          "width:9px;height:9px;border-radius:3px;background:#E89A2C",
                        )}
                      />
                      {translateUi("Pontuais ·") + " "}
                      {display(v.xOnePct)}
                    </div>
                    <div style={css("font-size:16px;font-weight:600")}>
                      {display(v.xOneL)}
                    </div>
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
                    "padding:14px 18px;border-bottom:1px solid #ECE7E8;font-weight:600;font-size:14px",
                  )}
                >
                  {translateUi("Maiores despesas pontuais")}
                </div>
                {(v.xTopOne || []).map((e, $index) => {
                  return (
                    <button
                      key={$index}
                      className="om-81b864554d"
                      onClick={e.onOpen}
                      style={css(
                        "width:100%;display:flex;align-items:center;gap:11px;padding:10px 18px;border:0;border-bottom:1px solid #F4F0F1;background:#fff;cursor:pointer;text-align:left;font:inherit;color:inherit;transition:background .15s ease",
                      )}
                    >
                      <span
                        style={css(
                          "width:28px;height:28px;border-radius:8px;background:" +
                            (e.cBg ?? "") +
                            ";color:" +
                            (e.cFg ?? "") +
                            ";display:grid;place-items:center;flex-shrink:0",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:15px",
                          )}
                        >
                          {display(e.icon)}
                        </span>
                      </span>
                      <div style={css("flex:1;min-width:0")}>
                        <div
                          style={css(
                            "font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                          )}
                        >
                          {display(e.title)}
                        </div>
                        <div style={css("font-size:11px;color:#6E6668")}>
                          {display(e.dateFull)}
                          {" " + translateUi("·") + " "}
                          {display(e.supplier)}
                        </div>
                      </div>
                      <span style={css("font-weight:600;white-space:nowrap")}>
                        {display(e.amtL)}
                      </span>
                    </button>
                  );
                })}
                {v.xNoTop ? (
                  <div
                    style={css("padding:21px;text-align:center;color:#6E6668")}
                  >
                    {translateUi("Sem despesas pontuais.")}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.repIsStd ? (
        <div style={css("display:flex;flex-direction:column;gap:18px")}>
          <div
            className="m-kpis"
            style={css(
              "display:grid;grid-template-columns:repeat(auto-fit,minmax(166px,1fr));gap:12px",
            )}
          >
            {(v.repKpis || []).map((k, $index) => {
              return (
                <div
                  key={$index}
                  style={css(
                    "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:16px",
                  )}
                >
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {display(k.label)}
                  </div>
                  <div style={css("font-size:21px;font-weight:600")}>
                    {display(k.val)}
                  </div>
                  <div
                    style={css("font-size:11px;color:" + (k.subFg ?? "") + "")}
                  >
                    {display(k.sub)}
                  </div>
                </div>
              );
            })}
          </div>
          <div
            style={css(
              "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,368px),1fr));gap:18px",
            )}
          >
            <div
              style={css(
                "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:18px;display:flex;flex-direction:column;gap:14px",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;gap:9px;flex-wrap:wrap",
                )}
              >
                <div style={css("font-weight:600;font-size:14px")}>
                  {display(v.repChartTitle)}
                </div>
                <div
                  style={css(
                    "display:flex;gap:12px;font-size:11px;color:#6E6668",
                  )}
                >
                  <span style={css("display:flex;align-items:center;gap:5px")}>
                    <span
                      style={css(
                        "width:9px;height:9px;border-radius:3px;background:#E8183F",
                      )}
                    />
                    {display(v.repLegA)}
                  </span>
                  <span style={css("display:flex;align-items:center;gap:5px")}>
                    <span
                      style={css(
                        "width:9px;height:9px;border-radius:3px;background:#DCD2D4",
                      )}
                    />
                    {display(v.repLegB)}
                  </span>
                  {v.repHasForecast ? (
                    <span
                      style={css("display:flex;align-items:center;gap:5px")}
                    >
                      <span
                        style={css(
                          "width:9px;height:9px;border-radius:3px;background:#F4A0B2",
                        )}
                      />
                      {translateUi("Mais claro: previsto")}
                    </span>
                  ) : null}
                </div>
              </div>
              <div
                style={css(
                  "display:flex;align-items:flex-end;gap:9px;height:193px",
                )}
              >
                {(v.repBars || []).map((m, $index) => {
                  return (
                    <div
                      key={$index}
                      style={css(
                        "flex:1;display:flex;flex-direction:column;align-items:center;gap:7px;height:100%",
                      )}
                    >
                      <div style={css("font-size:10px;color:#6E6668")}>
                        {display(m.top)}
                      </div>
                      <div
                        style={css(
                          "flex:1;width:100%;display:flex;align-items:flex-end;justify-content:center;gap:4px",
                        )}
                      >
                        <div
                          style={css(
                            "width:42%;max-width:21px;height:" +
                              (m.hA ?? "") +
                              ";background:#E8183F;border-radius:5px 5px 2px 2px;opacity:" +
                              (m.soft ? ".4" : "1"),
                          )}
                        />
                        <div
                          style={css(
                            "width:42%;max-width:21px;height:" +
                              (m.hB ?? "") +
                              ";background:#DCD2D4;border-radius:5px 5px 2px 2px;opacity:" +
                              (m.soft ? ".5" : "1"),
                          )}
                        />
                      </div>
                      <div style={css("font-size:11px;color:#6E6668")}>
                        {display(m.m)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div
              style={css(
                "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:18px;display:flex;flex-direction:column;gap:12px",
              )}
            >
              <div style={css("font-weight:600;font-size:14px")}>
                {display(v.repBreakTitle)}
              </div>
              {!(v.repBreak || []).length ? (
                <div style={css("color:#6E6668;font-size:12px")}>
                  {translateUi("Sem dados para o período.")}
                </div>
              ) : null}
              {(v.repBreak || []).map((b, $index) => {
                return (
                  <div
                    key={$index}
                    style={css("display:flex;flex-direction:column;gap:5px")}
                  >
                    <div
                      style={css(
                        "display:flex;justify-content:space-between;gap:9px;font-size:11px",
                      )}
                    >
                      <span>{display(b.name)}</span>
                      <span style={css("font-weight:500")}>
                        {display(b.val)}
                      </span>
                    </div>
                    <div
                      style={css(
                        "height:7px;border-radius:8px;background:#F4F0F1;overflow:hidden",
                      )}
                    >
                      <div
                        style={css(
                          "height:100%;width:" +
                            (b.pct ?? "") +
                            ";background:" +
                            (b.color ?? "") +
                            ";border-radius:8px",
                        )}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {v.repHasDisc ? (
            <section className="rep-disc">
              <div className="rep-disc-head">
                <div>
                  <h3>{translateUi("Descontos por motivo")}</h3>
                  <p>
                    {translateUi(
                      "Concedidos em cobranças pagas no período · valor que deixou de ser facturado",
                    )}
                  </p>
                </div>
                <strong>{display(v.repDiscTotalL)}</strong>
              </div>
              {(v.repDiscRows || []).map((row) => (
                <div key={row.reason} className="rep-disc-row">
                  <div className="rep-disc-label">
                    <span>{display(row.reason)}</span>
                    <em>
                      {display(row.count)}{" "}
                      {translateUi(row.count === 1 ? "cobrança" : "cobranças")}
                    </em>
                  </div>
                  <div className="rep-disc-bar" aria-hidden="true">
                    <span style={{ width: row.pct }} />
                  </div>
                  <div className="rep-disc-value">
                    {display(row.amountL)}
                    <em>{display(row.share)}</em>
                  </div>
                </div>
              ))}
            </section>
          ) : null}
          <div
            style={css(
              "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);overflow:hidden",
            )}
          >
            <div
              style={css(
                "padding:14px 18px;border-bottom:1px solid #ECE7E8;font-weight:600;font-size:14px",
              )}
            >
              {display(v.repTableTitle)}
            </div>
            <div style={css("overflow-x:auto")}>
              <div className="m-table" style={css("min-width:560px")}>
                <div
                  className="m-head-plain"
                  style={css(
                    "display:grid;grid-template-columns:2fr 1fr 1fr 1fr 1fr;gap:11px;padding:11px 18px;font-size:11px;font-weight:600;color:#6E6668;letter-spacing:.04em;text-transform:uppercase;background:#FBFAFA;border-bottom:1px solid #ECE7E8",
                  )}
                >
                  {(v.repCols || []).map((c, $index) => {
                    return <div key={$index}>{display(c)}</div>;
                  })}
                </div>
                {(v.repRows || []).map((r, $index) => {
                  return (
                    <div
                      key={$index}
                      className="m-row m-row-report"
                      style={css(
                        "display:grid;grid-template-columns:2fr 1fr 1fr 1fr 1fr;gap:11px;padding:11px 18px;border-bottom:1px solid #F4F0F1;align-items:center",
                      )}
                    >
                      <div style={css("font-weight:500")}>{display(r.a)}</div>
                      <div data-m-label={display(v.repCols[1])}>
                        {display(r.b)}
                      </div>
                      <div data-m-label={display(v.repCols[2])}>
                        {display(r.c)}
                      </div>
                      <div data-m-label={display(v.repCols[3])}>
                        {display(r.d)}
                      </div>
                      <div
                        data-m-label={display(v.repCols[4])}
                        style={css(
                          "color:" + (r.eFg ?? "") + ";font-weight:500",
                        )}
                      >
                        {display(r.e)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  ) : null;
}
