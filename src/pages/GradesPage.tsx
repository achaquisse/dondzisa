import { useTranslation } from "react-i18next";
import { css } from "../style.ts";
import { display } from "../components/render.ts";
import { ClassSelector } from "../components/ClassSelector.tsx";
import { LIMITS } from "../data/inputRules.ts";
export function GradesPage({ v }) {
  const { t: translateUi } = useTranslation();
  return v.isGrades ? (
    <div
      style={css(
        "display:flex;flex-direction:column;gap:18px;animation:fadeUp .45s cubic-bezier(.2,.8,.2,1) backwards",
      )}
    >
      <ClassSelector classes={v.gradeTurmas} />
      <div
        style={css(
          "display:flex;gap:9px;padding:11px 14px;background:#fff;border:1px solid #EFEAEB;border-radius:18px;font-size:11px;color:#4A4245;flex-wrap:wrap;align-items:center",
        )}
      >
        <span
          style={css(
            "font-family:'Material Symbols Rounded';font-size:18px;color:#D9123F",
          )}
        >
          {translateUi("tune")}
        </span>
        {translateUi(
          "Escala 0–20 · Nota final = 40% média de frequência + 60% exame · Aprovado com ≥ 10",
        ) + "\n    "}
        <div style={css("flex:1")} />
        <span style={css("color:#6E6668")}>
          {translateUi("Exame final: 23 Out 2026")}
        </span>
      </div>
      <div
        style={css(
          "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);overflow-x:auto",
        )}
      >
        <div style={css("min-width:718px")}>
          <div
            style={css(
              "display:grid;grid-template-columns:2.2fr repeat(4,1fr) 1fr 1fr 1.2fr;gap:9px;padding:11px 18px;font-size:11px;font-weight:600;color:#6E6668;letter-spacing:.04em;text-transform:uppercase;background:#FBFAFA;border-bottom:1px solid #ECE7E8;align-items:end",
            )}
          >
            <div>
              <button
                className="om-38d359d5ab"
                onClick={v.grdHd.name.onClick}
                style={css(
                  "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                    (v.grdHd.name.fg ?? "") +
                    ";justify-self:start;text-align:left;transition:opacity .18s ease",
                )}
              >
                {display(v.grdHd.name.label)}
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:13px",
                  )}
                >
                  {display(v.grdHd.name.icon)}
                </span>
              </button>
            </div>
            <div>{translateUi("Teste 1")}</div>
            <div>{translateUi("Teste 2")}</div>
            <div>{translateUi("Trabalho")}</div>
            <div>{translateUi("Exame")}</div>
            <div>
              <button
                className="om-38d359d5ab"
                onClick={v.grdHd.freq.onClick}
                style={css(
                  "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                    (v.grdHd.freq.fg ?? "") +
                    ";justify-self:start;text-align:left;transition:opacity .18s ease",
                )}
              >
                {display(v.grdHd.freq.label)}
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:13px",
                  )}
                >
                  {display(v.grdHd.freq.icon)}
                </span>
              </button>
            </div>
            <div>
              <button
                className="om-38d359d5ab"
                onClick={v.grdHd.fin.onClick}
                style={css(
                  "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                    (v.grdHd.fin.fg ?? "") +
                    ";justify-self:start;text-align:left;transition:opacity .18s ease",
                )}
              >
                {display(v.grdHd.fin.label)}
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:13px",
                  )}
                >
                  {display(v.grdHd.fin.icon)}
                </span>
              </button>
            </div>
            <div>
              <button
                className="om-38d359d5ab"
                onClick={v.grdHd.st.onClick}
                style={css(
                  "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                    (v.grdHd.st.fg ?? "") +
                    ";justify-self:start;text-align:left;transition:opacity .18s ease",
                )}
              >
                {display(v.grdHd.st.label)}
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:13px",
                  )}
                >
                  {display(v.grdHd.st.icon)}
                </span>
              </button>
            </div>
          </div>
          {(v.gradeRows || []).map((r, $index) => {
            const v54 = {
              ...v,
              r,
              $index,
            };
            return (
              <div
                key={$index}
                style={css(
                  "display:grid;grid-template-columns:2.2fr repeat(4,1fr) 1fr 1fr 1.2fr;gap:9px;align-items:center;padding:9px 18px;border-bottom:1px solid #F4F0F1",
                )}
              >
                <div style={css("font-weight:500")}>{display(v54.r.name)}</div>
                {(v54.r.cells || []).map((c, $index) => {
                  const v55 = {
                    ...v54,
                    c,
                    $index,
                  };
                  return (
                    <input
                      maxLength={LIMITS.examGrade}
                      key={$index}
                      className="om-af5a0dda1a om-bc94bb4ee8"
                      value={v55.c.v}
                      onChange={v55.c.onChange}
                      inputMode="decimal"
                      style={css(
                        "height:33px;width:100%;max-width:63px;border:1px solid transparent;background:#F7F4F5;border-radius:11px;padding:0 9px;text-align:center;transition:all .18s ease",
                      )}
                    />
                  );
                })}
                <div style={css("font-weight:500")}>{display(v54.r.freq)}</div>
                <div style={css("font-weight:600;font-size:14px")}>
                  {display(v54.r.final)}
                </div>
                <div>
                  <span
                    style={css(
                      "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                        (v54.r.stBg ?? "") +
                        ";color:" +
                        (v54.r.stFg ?? "") +
                        "",
                    )}
                  >
                    {display(v54.r.st)}
                  </span>
                </div>
              </div>
            );
          })}
          {v.grdPg.has ? (
            <div
              style={css(
                "display:flex;align-items:center;gap:11px;padding:11px 14px;flex-wrap:wrap;font-size:11px;color:#6E6668",
              )}
            >
              <span>
                {translateUi("A mostrar") + " "}
                {display(v.grdPg.range)}
              </span>
              <div style={css("position:relative")}>
                <select
                  value={v.grdPg.sizeV}
                  onChange={v.grdPg.onSize}
                  style={css(
                    "appearance:none;-webkit-appearance:none;height:30px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 26px 0 11px;cursor:pointer;font:inherit;font-size:11px",
                  )}
                >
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
                  onClick={v.grdPg.prev}
                  title={translateUi("Anterior")}
                  style={css(
                    "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                      (v.grdPg.prevOp ?? "") +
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
                {(v.grdPg.pages || []).map((p, $index) => {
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
                          ";min-width:30px;height:30px;border-radius:999px;cursor:pointer;font:inherit;font-size:11px;font-weight:500;transition:all .15s ease",
                      )}
                    >
                      {display(p.label)}
                    </button>
                  );
                })}
                <button
                  className="om-5aa0d55904"
                  onClick={v.grdPg.next}
                  title={translateUi("Seguinte")}
                  style={css(
                    "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                      (v.grdPg.nextOp ?? "") +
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
      </div>
      <div
        style={css(
          "display:flex;justify-content:flex-end;gap:9px;flex-wrap:wrap",
        )}
      >
        <button
          className="om-445d9d1e8b om-121e9873ad"
          onClick={v.exportPauta}
          style={css(
            "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;padding:10px 16px;font-weight:500;cursor:pointer;display:inline-flex;gap:5px;align-items:center;transition:all .2s cubic-bezier(.2,.8,.2,1)",
          )}
        >
          <span
            style={css("font-family:'Material Symbols Rounded';font-size:16px")}
          >
            {translateUi("picture_as_pdf")}
          </span>
          {translateUi("Pauta em PDF")}
        </button>
        <button
          className="om-2b6c6464b2 om-121e9873ad"
          onClick={v.saveGrades}
          style={css(
            "background:#D9123F;color:#fff;border:0;border-radius:999px;padding:10px 16px;font-weight:500;cursor:pointer;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
          )}
        >
          {translateUi("Guardar notas")}
        </button>
      </div>
    </div>
  ) : null;
}
