import { useTranslation } from "react-i18next";
import { css } from "../style.ts";
import { ClassOptionCard } from "./ClassOptionCard.tsx";
import { display } from "./render.ts";
import { StudentPhoto } from "./StudentPhoto.tsx";
import { StudentInfoForm } from "./StudentInfoForm.tsx";
import { DiscountEditor } from "./DiscountEditor.tsx";
import { BrandLogo } from "./BrandLogo.tsx";
import { LIMITS } from "../data/inputRules.ts";
import { ReceiptActions, ReceiptDeliveryNote } from "./ReceiptActions.tsx";
export function CommonOverlays({ v }) {
  const { t: translateUi } = useTranslation();
  return (
    <>
      {v.tenantOpen ? (
        <>
          <div
            onClick={v.closeTenant}
            style={css(
              "position:fixed;inset:0;z-index:95;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            style={css(
              "position:fixed;inset:0;z-index:96;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:385px;background:#fff;border-radius:26px;padding:18px;display:flex;flex-direction:column;gap:5px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .3s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:center;padding:0 4px 7px",
                )}
              >
                <div>
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {translateUi("Mudar de centro")}
                  </div>
                  <div style={css("font-size:11px;color:#7A7174")}>
                    {translateUi("Os dados de cada centro são independentes")}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeTenant}
                  style={css(
                    "border:0;background:#F4F0F1;border-radius:50%;width:35px;height:35px;cursor:pointer;display:grid;place-items:center;flex-shrink:0;transition:all .18s ease",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:18px;line-height:1",
                    )}
                  >
                    {translateUi("close")}
                  </span>
                </button>
              </div>
              {(v.tenants || []).map((t, $index) => {
                return (
                  <button
                    key={$index}
                    className="om-b20ad4ff23"
                    onClick={t.onClick}
                    style={css(
                      "display:flex;align-items:center;gap:11px;padding:9px;border:0;border-radius:16px;background:" +
                        (t.bg ?? "") +
                        ";cursor:pointer;text-align:left;transition:all .18s ease",
                    )}
                  >
                    <div
                      style={css(
                        "width:37px;height:37px;border-radius:12px;background:#1F1A1C;color:#fff;display:grid;place-items:center;font-weight:600;font-size:11px;flex-shrink:0",
                      )}
                    >
                      {display(t.ini)}
                    </div>
                    <div style={css("flex:1;min-width:0")}>
                      <div style={css("font-weight:500")}>
                        {display(t.name)}
                      </div>
                      <div style={css("font-size:11px;color:#6E6668")}>
                        {display(t.city)}
                        {" " + translateUi("·") + " "}
                        {display(t.n)}
                        {" " + translateUi("alunos")}
                      </div>
                    </div>
                    {t.active ? (
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:18px;color:#D9123F",
                        )}
                      >
                        {translateUi("check_circle")}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      ) : null}
      {v.drawerBackdrop ? (
        <>
          <div
            onClick={v.closeDrawer}
            style={css(
              "position:fixed;inset:0;z-index:85;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            style={css(
              "position:fixed;left:0;right:0;bottom:0;z-index:86;background:#fff;border-radius:26px 26px 0 0;padding:9px 14px 25px;max-height:86vh;overflow-y:auto;display:flex;flex-direction:column;gap:14px;animation:sheetUp .34s cubic-bezier(.2,.8,.2,1) backwards",
            )}
          >
            <div
              style={css(
                "width:35px;height:4px;border-radius:8px;background:#E3DCDE;align-self:center",
              )}
            />
            <button
              className="om-a9621c5dfb om-121e9873ad"
              onClick={v.toggleTenant}
              style={css(
                "display:flex;align-items:center;gap:11px;padding:9px;border:0;border-radius:16px;background:#F6F3F4;cursor:pointer;text-align:left;transition:all .2s cubic-bezier(.2,.8,.2,1)",
              )}
            >
              <div
                style={css(
                  "width:35px;height:35px;border-radius:11px;background:#1F1A1C;color:#fff;display:grid;place-items:center;font-weight:600;font-size:11px",
                )}
              >
                {display(v.tenant.ini)}
              </div>
              <div style={css("flex:1")}>
                <div style={css("font-weight:600")}>
                  {display(v.tenant.name)}
                </div>
                <div style={css("font-size:11px;color:#6E6668")}>
                  {display(v.tenant.city)}
                </div>
              </div>
              <span
                style={css(
                  "font-family:'Material Symbols Rounded';font-size:18px;line-height:1",
                )}
              >
                {translateUi("unfold_more")}
              </span>
            </button>
            <div
              style={css(
                "display:grid;grid-template-columns:repeat(3,1fr);gap:7px",
              )}
            >
              {(v.navItems || []).map((n, $index) => {
                return (
                  <button
                    key={$index}
                    className="om-a9621c5dfb om-9317d7444d"
                    onClick={n.onClick}
                    style={css(
                      "display:flex;flex-direction:column;align-items:center;gap:5px;padding:12px 5px;border:0;border-radius:18px;background:" +
                        (n.tileBg ?? "") +
                        ";color:" +
                        (n.tileFg ?? "") +
                        ";cursor:pointer;font-size:11px;font-weight:500;text-align:center;min-height:74px;transition:all .18s ease",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:21px",
                      )}
                    >
                      {display(n.icon)}
                    </span>
                    {display(n.label)}
                  </button>
                );
              })}
            </div>
            <div style={css("display:flex;flex-direction:column;gap:4px")}>
              <div
                style={css(
                  "font-size:10px;font-weight:500;letter-spacing:.08em;text-transform:uppercase;color:#A39A9D;padding:0 4px 4px",
                )}
              >
                {translateUi("Ver protótipo como")}
              </div>
              {(v.roles || []).map((r, $index) => {
                return (
                  <button
                    key={$index}
                    className="om-a9621c5dfb om-121e9873ad"
                    onClick={r.onClick}
                    style={css(
                      "display:flex;flex-direction:column;gap:1px;padding:11px 12px;border:0;border-radius:14px;background:" +
                        (r.bg ?? "") +
                        ";cursor:pointer;text-align:left;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                    )}
                  >
                    <span style={css("font-weight:500")}>
                      {display(r.label)}
                    </span>
                    <span style={css("font-size:11px;color:#6E6668")}>
                      {display(r.sub)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      ) : null}
      {v.spotOpen ? (
        <>
          <div
            onClick={v.closeSpot}
            style={css(
              "position:fixed;inset:0;z-index:97;background:rgba(31,26,28,.30);backdrop-filter:blur(7px);animation:fade .18s ease backwards",
            )}
          />
          <div
            style={css(
              "position:fixed;inset:0;z-index:98;display:flex;justify-content:center;align-items:flex-start;padding:min(14vh,105px) 14px 14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:560px;background:rgba(255,255,255,.96);backdrop-filter:blur(18px);border-radius:25px;box-shadow:0 35px 79px -26px rgba(31,26,28,.5),0 0 0 1px rgba(31,26,28,.04);overflow:hidden;animation:pop .26s cubic-bezier(.2,.8,.2,1) backwards;display:flex;flex-direction:column;max-height:calc(100vh - 28px)",
              )}
            >
              <div
                style={css(
                  "display:flex;align-items:center;gap:11px;padding:0 16px;height:56px;border-bottom:1px solid #F1ECED;flex-shrink:0",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:21px;color:#D9123F",
                  )}
                >
                  {translateUi("search")}
                </span>
                <input
                  maxLength={LIMITS.search}
                  className="om-998a712c90"
                  autoFocus={v.true}
                  value={v.sq}
                  onChange={v.onSpotInput}
                  onKeyDown={v.onSpotKey}
                  placeholder={translateUi(
                    "Procurar estudantes (nome, código, BI, telefone) ou turmas…",
                  )}
                  style={css(
                    "flex:1;min-width:0;height:100%;border:0;outline:0;background:transparent;font-size:16px",
                  )}
                />
                <span
                  style={css(
                    "font-size:11px;font-weight:500;padding:4px 7px;border-radius:7px;background:#F4F0F1;color:#6E6668",
                  )}
                >
                  {translateUi("esc")}
                </span>
              </div>
              <div style={css("overflow-y:auto;padding:9px")}>
                {v.spotHeading ? (
                  <div
                    style={css(
                      "font-size:10px;font-weight:500;letter-spacing:.08em;text-transform:uppercase;color:#A39A9D;padding:7px 11px 5px",
                    )}
                  >
                    {display(v.spotHeading)}
                  </div>
                ) : null}
                {(v.spotRows || []).map((r, $index) => {
                  return (
                    <button
                      key={$index}
                      onClick={r.onClick}
                      onMouseEnter={r.onHover}
                      style={css(
                        "width:100%;display:flex;align-items:center;gap:11px;padding:9px 11px;border:0;border-radius:14px;background:" +
                          (r.bg ?? "") +
                          ";cursor:pointer;text-align:left;transition:background .12s ease",
                      )}
                    >
                      <div
                        style={css(
                          "width:35px;height:35px;border-radius:50%;background:" +
                            (r.avBg ?? "") +
                            ";color:" +
                            (r.avFg ?? "") +
                            ";display:grid;place-items:center;font-size:11px;font-weight:600;flex-shrink:0;overflow:hidden",
                        )}
                      >
                        <StudentPhoto student={r} />
                      </div>
                      <div style={css("flex:1;min-width:0")}>
                        <div
                          style={css(
                            "font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                          )}
                        >
                          {display(r.name)}
                        </div>
                        <div
                          style={css(
                            "font-size:11px;color:#6E6668;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                          )}
                        >
                          {display(r.sub)}
                        </div>
                      </div>
                      <span
                        style={css(
                          "font-size:11px;color:#8A8083;white-space:nowrap",
                        )}
                      >
                        {display(r.meta)}
                      </span>
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:16px;color:" +
                            (r.arrow ?? "") +
                            "",
                        )}
                      >
                        {translateUi("keyboard_return")}
                      </span>
                    </button>
                  );
                })}
                {(v.spotClassRows || []).length ? (
                  <div
                    style={css(
                      "font-size:10px;font-weight:500;letter-spacing:.08em;text-transform:uppercase;color:#A39A9D;padding:12px 11px 5px",
                    )}
                  >
                    {translateUi("Turmas")}
                  </div>
                ) : null}
                {(v.spotClassRows || []).map((r, $index) => (
                  <button
                    key={"c" + $index}
                    onClick={r.onClick}
                    onMouseEnter={r.onHover}
                    style={css(
                      "width:100%;display:flex;align-items:center;gap:11px;padding:9px 11px;border:0;border-radius:14px;background:" +
                        (r.bg ?? "") +
                        ";cursor:pointer;text-align:left;transition:background .12s ease",
                    )}
                  >
                    <div
                      style={css(
                        "width:35px;height:35px;border-radius:12px;background:#FDECEF;color:#D9123F;display:grid;place-items:center;flex-shrink:0",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:18px",
                        )}
                      >
                        {translateUi("school")}
                      </span>
                    </div>
                    <div style={css("flex:1;min-width:0")}>
                      <div
                        style={css(
                          "font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                        )}
                      >
                        {display(r.name)}
                      </div>
                      <div
                        style={css(
                          "font-size:11px;color:#6E6668;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                        )}
                      >
                        {display(r.sub)}
                      </div>
                    </div>
                    <span
                      aria-hidden="true"
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px;color:" +
                          (r.arrow ?? ""),
                      )}
                    >
                      {translateUi("arrow_forward")}
                    </span>
                  </button>
                ))}
                {v.spotEmpty ? (
                  <div
                    style={css(
                      "padding:25px 11px;text-align:center;color:#6E6668;display:flex;flex-direction:column;align-items:center;gap:5px",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:28px;color:#C9BFC2",
                      )}
                    >
                      {translateUi("person_search")}
                    </span>
                    {translateUi("Nenhum resultado encontrado para “")}
                    {display(v.sq)}
                    {translateUi("”")}
                  </div>
                ) : null}
                {v.spotActions ? (
                  <>
                    <div
                      style={css(
                        "font-size:10px;font-weight:500;letter-spacing:.08em;text-transform:uppercase;color:#A39A9D;padding:12px 11px 5px",
                      )}
                    >
                      {translateUi("Acções rápidas")}
                    </div>
                    {(v.spotQuick || []).map((a, $index) => {
                      return (
                        <button
                          key={$index}
                          className="om-b20ad4ff23"
                          onClick={a.onClick}
                          style={css(
                            "width:100%;display:flex;align-items:center;gap:11px;padding:9px 11px;border:0;border-radius:14px;background:transparent;cursor:pointer;text-align:left;transition:background .12s ease",
                          )}
                        >
                          <div
                            style={css(
                              "width:35px;height:35px;border-radius:12px;background:#FDECEF;color:#D9123F;display:grid;place-items:center;flex-shrink:0",
                            )}
                          >
                            <span
                              style={css(
                                "font-family:'Material Symbols Rounded';font-size:18px",
                              )}
                            >
                              {display(a.icon)}
                            </span>
                          </div>
                          <span style={css("flex:1;font-weight:500")}>
                            {display(a.label)}
                          </span>
                        </button>
                      );
                    })}
                  </>
                ) : null}
              </div>
              <div
                style={css(
                  "display:flex;gap:14px;align-items:center;padding:9px 16px;border-top:1px solid #F1ECED;font-size:11px;color:#8A8083;flex-shrink:0",
                )}
              >
                <span>{translateUi("↑ ↓ navegar")}</span>
                <span>{translateUi("↵ abrir")}</span>
                <span style={css("flex:1")} />
                <span>{display(v.spotCount)}</span>
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.actOpen ? (
        <>
          <div
            onClick={v.closeAct}
            style={css(
              "position:fixed;inset:0;z-index:82;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            style={css(
              "position:fixed;inset:0;z-index:83;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:438px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:16px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:flex-start;gap:11px",
                )}
              >
                <div style={css("min-width:0")}>
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {display(v.actTitle)}
                  </div>
                  <div
                    style={css(
                      "font-size:11px;color:#7A7174;margin-top:2px;text-wrap:pretty",
                    )}
                  >
                    {display(v.actSub)}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeAct}
                  style={css(
                    "border:0;background:#F4F0F1;border-radius:50%;width:35px;height:35px;cursor:pointer;display:grid;place-items:center;flex-shrink:0;transition:all .18s ease",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:18px;line-height:1;",
                    )}
                  >
                    {translateUi("close")}
                  </span>
                </button>
              </div>
              {v.actIntro ? (
                <div
                  style={css("font-size:11px;color:#4A4245;text-wrap:pretty")}
                >
                  {display(v.actIntroText)}
                </div>
              ) : null}
              {v.actIsTransfer ? (
                <div style={css("display:flex;flex-direction:column;gap:7px")}>
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Nova turma")}
                  </span>
                  {(v.actTurmas || []).map((t, $index) => {
                    return (
                      <button
                        key={$index}
                        className="om-456ccd393d"
                        onClick={t.onClick}
                        aria-disabled={t.blocked}
                        style={css(
                          "display:flex;align-items:center;gap:11px;padding:11px 12px;border:1.5px solid " +
                            (t.bd ?? "") +
                            ";background:#fff;border-radius:14px;cursor:pointer;text-align:left;transition:all .18s ease" +
                            (t.blocked
                              ? ";opacity:.55;cursor:not-allowed"
                              : ""),
                        )}
                      >
                        <div style={css("flex:1;min-width:0")}>
                          <div style={css("font-weight:500")}>
                            {display(t.name)}
                          </div>
                          <div style={css("font-size:11px;color:#8A8083")}>
                            {display(t.sub)}
                          </div>
                        </div>
                        <div
                          style={css(
                            "width:18px;height:18px;border-radius:50%;border:2px solid " +
                              (t.rad ?? "") +
                              ";display:grid;place-items:center;flex-shrink:0",
                          )}
                        >
                          <div
                            style={css(
                              "width:9px;height:9px;border-radius:50%;background:" +
                                (t.dot ?? "") +
                                "",
                            )}
                          />
                        </div>
                      </button>
                    );
                  })}
                  {v.actNoTurmas ? (
                    <div
                      style={css(
                        "font-size:11px;color:#8A8083;padding:11px;border-radius:12px;background:#F7F5F5",
                      )}
                    >
                      {translateUi("Não há outras turmas activas deste curso.")}
                    </div>
                  ) : null}
                </div>
              ) : null}
              {v.actHasReason ? (
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Motivo")}
                  </span>
                  <select
                    className="om-af5a0dda1a om-085f976b12"
                    value={v.actReason}
                    onChange={v.onActReason}
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;transition:all .18s ease",
                    )}
                  >
                    {(v.actReasons || []).map((r, $index) => {
                      return <option key={$index}>{display(r)}</option>;
                    })}
                  </select>
                </label>
              ) : null}
              {v.actHasNote ? (
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Observações (opcional)")}
                  </span>
                  <textarea
                    maxLength={LIMITS.reason}
                    className="om-af5a0dda1a om-085f976b12"
                    value={v.actNote}
                    onChange={v.onActNote}
                    rows={3}
                    placeholder={translateUi(
                      "Detalhes para o histórico do estudante",
                    )}
                    style={css(
                      "min-height:74px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:11px 12px;width:100%;resize:vertical;transition:all .18s ease",
                    )}
                  />
                </label>
              ) : null}
              {v.actIsDrop ? (
                <label
                  style={css(
                    "display:flex;align-items:center;gap:9px;font-size:11px;cursor:pointer",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={v.actRefund}
                    onChange={v.onActRefund}
                    style={css("width:16px;height:16px;accent-color:#1F1A1C")}
                  />
                  {translateUi(
                    "Anular mensalidades futuras (a partir de Outubro)",
                  )}
                </label>
              ) : null}
              {v.actAskRefund ? (
                <div
                  role="radiogroup"
                  aria-label={translateUi("Devolução da taxa de matrícula")}
                  style={css("display:flex;flex-direction:column;gap:7px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("A taxa de matrícula paga")}{" "}
                    <b style={css("font-weight:600")}>
                      ({display(v.actRefundAmount)})
                    </b>{" "}
                    {translateUi("é devolvida ao estudante?")}
                  </span>
                  {(v.actRefundOptions || []).map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      role="radio"
                      aria-checked={o.on}
                      data-testid={"refund-" + o.id}
                      onClick={o.pick}
                      style={css(
                        "display:flex;gap:11px;align-items:flex-start;text-align:left;border-radius:14px;padding:11px 12px;cursor:pointer;transition:all .18s ease;border:1.5px solid " +
                          (o.on ? "#1F1A1C" : "#EAE4E5") +
                          ";background:" +
                          (o.on ? "#FBF9F9" : "#fff"),
                      )}
                    >
                      <span
                        aria-hidden="true"
                        style={css(
                          "width:16px;height:16px;border-radius:50%;flex-shrink:0;margin-top:1px;display:grid;place-items:center;border:2px solid " +
                            (o.on ? "#1F1A1C" : "#D6CCCF"),
                        )}
                      >
                        <span
                          style={css(
                            "width:7px;height:7px;border-radius:50%;background:" +
                              (o.on ? "#1F1A1C" : "transparent"),
                          )}
                        />
                      </span>
                      <span>
                        <span
                          style={css(
                            "display:block;font-size:12px;font-weight:500",
                          )}
                        >
                          {display(o.label)}
                        </span>
                        <span
                          style={css(
                            "display:block;font-size:11px;color:#6E6668;margin-top:2px",
                          )}
                        >
                          {translateUi(o.sub)}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              ) : null}
              {v.actHasWarn ? (
                <div
                  style={css(
                    "display:flex;gap:9px;padding:11px 12px;border-radius:14px;background:#FFF4E3;color:#7A4A00;font-size:11px;align-items:flex-start",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:16px;line-height:1;",
                    )}
                  >
                    {translateUi("warning")}
                  </span>
                  <span style={css("text-wrap:pretty")}>
                    {display(v.actWarn)}
                  </span>
                </div>
              ) : null}
              <div
                style={css(
                  "display:flex;justify-content:flex-end;gap:7px;flex-wrap:wrap",
                )}
              >
                <button
                  className="om-68465076a1 om-121e9873ad"
                  onClick={v.closeAct}
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;height:40px;padding:0 16px;font-weight:500;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Cancelar")}
                </button>
                <button
                  className="om-f2f98c58d1 om-121e9873ad"
                  onClick={v.confirmAct}
                  style={css(
                    "background:#D9123F;color:#fff;border:0;border-radius:999px;height:40px;padding:0 18px;font-weight:500;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.6);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {display(v.actCta)}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.photoOpen ? (
        <>
          <div
            onClick={v.closePhoto}
            style={css(
              "position:fixed;inset:0;z-index:82;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            style={css(
              "position:fixed;inset:0;z-index:83;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:368px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:16px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:flex-start;gap:11px",
                )}
              >
                <div style={css("min-width:0")}>
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {translateUi("Fotografia do estudante")}
                  </div>
                  <div
                    style={css(
                      "font-size:11px;color:#7A7174;margin-top:2px;text-wrap:pretty",
                    )}
                  >
                    {display(v.p.name)}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closePhoto}
                  style={css(
                    "border:0;background:#F4F0F1;border-radius:50%;width:35px;height:35px;cursor:pointer;display:grid;place-items:center;flex-shrink:0;transition:all .18s ease",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:18px;line-height:1;",
                    )}
                  >
                    {translateUi("close")}
                  </span>
                </button>
              </div>
              <div
                style={css(
                  "position:relative;width:100%;aspect-ratio:1;max-width:263px;align-self:center;border-radius:28px;overflow:hidden;background:" +
                    (v.p.avBg ?? "") +
                    "",
                )}
              >
                {v.p.imageUrl ? (
                  <img
                    src={v.p.imageUrl}
                    alt={v.p.name}
                    style={css(
                      "position:absolute;inset:0;width:100%;height:100%;object-fit:cover",
                    )}
                  />
                ) : null}
                {!v.p.imageUrl ? (
                  <div
                    style={css(
                      "position:absolute;inset:0;display:grid;place-items:center;font-size:63px;font-weight:600;color:" +
                        (v.p.avFg ?? "") +
                        "",
                    )}
                  >
                    {display(v.p.ini)}
                  </div>
                ) : null}
                {v.pFlash ? (
                  <div
                    style={css(
                      "position:absolute;inset:0;background:#fff;animation:flash .4s ease both",
                    )}
                  />
                ) : null}
              </div>
              <div
                role="status"
                style={css("font-size:11px;color:#6E6668;text-align:center")}
              >
                {display(v.photoMeta)}
              </div>
              {!v.isProf ? (
                <div style={css("display:flex;flex-direction:column;gap:7px")}>
                  <input
                    id="student-profile-photo-file"
                    type="file"
                    hidden
                    accept="image/jpeg,image/png,image/webp"
                    disabled={v.profileImageBusy}
                    onChange={v.onProfilePhotoFile}
                  />
                  <button
                    className="om-68465076a1 om-121e9873ad"
                    onClick={v.uploadPhoto}
                    disabled={v.profileImageBusy}
                    style={css(
                      "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;height:40px;padding:0 16px;font-weight:500;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px;line-height:1;",
                      )}
                    >
                      {translateUi("upload")}
                    </span>
                    {translateUi("Carregar imagem")}
                  </button>
                  {v.p.imageUrl ? (
                    <button
                      className="om-b7add82c7b om-7a587e6489"
                      onClick={v.removePhoto}
                      disabled={v.profileImageBusy}
                      style={css(
                        "border:0;background:transparent;color:#B50F35;cursor:pointer;font-size:11px;font-weight:500;height:30px;padding:0 9px;border-radius:999px;display:inline-flex;align-items:center;gap:4px;transition:all .18s ease",
                      )}
                    >
                      {translateUi("Remover fotografia")}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </>
      ) : null}
      {v.editOpen ? (
        <>
          <div
            onClick={v.closeEdit}
            style={css(
              "position:fixed;inset:0;z-index:82;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            style={css(
              "position:fixed;inset:0;z-index:83;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:620px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:16px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:flex-start;gap:11px",
                )}
              >
                <div style={css("min-width:0")}>
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {translateUi("Editar dados pessoais")}
                  </div>
                  <div
                    style={css(
                      "font-size:11px;color:#7A7174;margin-top:2px;text-wrap:pretty",
                    )}
                  >
                    {display(v.p.code)}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeEdit}
                  style={css(
                    "border:0;background:#F4F0F1;border-radius:50%;width:35px;height:35px;cursor:pointer;display:grid;place-items:center;flex-shrink:0;transition:all .18s ease",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:18px;line-height:1;",
                    )}
                  >
                    {translateUi("close")}
                  </span>
                </button>
              </div>
              <StudentInfoForm v={v} />
              <div
                style={css(
                  "display:flex;justify-content:flex-end;gap:7px;flex-wrap:wrap",
                )}
              >
                <button
                  className="om-68465076a1 om-121e9873ad"
                  onClick={v.closeEdit}
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;height:40px;padding:0 16px;font-weight:500;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Cancelar")}
                </button>
                <button
                  className="om-f2f98c58d1 om-121e9873ad"
                  onClick={v.saveInfo}
                  style={css(
                    "background:#D9123F;color:#fff;border:0;border-radius:999px;height:40px;padding:0 18px;font-weight:500;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.6);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Guardar alterações")}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.docOpen ? (
        <>
          <div
            onClick={v.closeDoc}
            style={css(
              "position:fixed;inset:0;z-index:82;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            style={css(
              "position:fixed;inset:0;z-index:83;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:455px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:16px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:flex-start;gap:11px",
                )}
              >
                <div style={css("min-width:0")}>
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {display(v.docTitle)}
                  </div>
                  <div
                    style={css(
                      "font-size:11px;color:#7A7174;margin-top:2px;text-wrap:pretty",
                    )}
                  >
                    {display(v.p.name)}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeDoc}
                  style={css(
                    "border:0;background:#F4F0F1;border-radius:50%;width:35px;height:35px;cursor:pointer;display:grid;place-items:center;flex-shrink:0;transition:all .18s ease",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:18px;line-height:1;",
                    )}
                  >
                    {translateUi("close")}
                  </span>
                </button>
              </div>
              {!v.isProf ? (
                <>
                  <input
                    id="student-profile-document-file"
                    type="file"
                    hidden
                    accept="image/jpeg,image/png,image/webp"
                    disabled={v.profileImageBusy}
                    onChange={v.onProfileDocumentFile}
                  />
                  <input
                    id="student-profile-document-camera"
                    type="file"
                    hidden
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    disabled={v.profileImageBusy}
                    onChange={v.onProfileDocumentFile}
                  />
                </>
              ) : null}
              {v.docIsAdd && !v.isProf ? (
                <>
                  <label
                    style={css("display:flex;flex-direction:column;gap:5px")}
                  >
                    <span style={css("font-size:11px;color:#4A4245")}>
                      {translateUi("Tipo de documento")}
                    </span>
                    <select
                      className="om-af5a0dda1a om-085f976b12"
                      value={v.dmType}
                      onChange={v.onDmType}
                      disabled={v.profileImageBusy || v.isProf}
                      style={css(
                        "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;transition:all .18s ease",
                      )}
                    >
                      {(v.docTypeOpts || []).map((o, $index) => {
                        return <option key={$index}>{display(o)}</option>;
                      })}
                    </select>
                  </label>
                  <label
                    style={css("display:flex;flex-direction:column;gap:5px")}
                  >
                    <span style={css("font-size:11px;color:#4A4245")}>
                      {translateUi("Descrição (opcional)")}
                    </span>
                    <input
                      maxLength={LIMITS.documentDescription}
                      className="om-af5a0dda1a om-085f976b12"
                      value={v.dmDesc}
                      onChange={v.onDmDesc}
                      disabled={v.profileImageBusy || v.isProf}
                      placeholder={translateUi(
                        "Ex.: 10ª classe, Escola Secundária da Matola",
                      )}
                      style={css(
                        "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;transition:all .18s ease",
                      )}
                    />
                  </label>
                </>
              ) : null}
              {v.docIsEdit ? (
                <div
                  style={css(
                    "display:flex;align-items:center;gap:9px;padding:11px 12px;border-radius:14px;background:#F7F5F5",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:18px;line-height:1;color:#6E6668",
                    )}
                  >
                    {translateUi("description")}
                  </span>
                  <span style={css("font-weight:500")}>
                    {display(v.dmType)}
                  </span>
                </div>
              ) : null}
              {v.dmNoCap && !v.isProf ? (
                <div
                  style={css(
                    "display:grid;grid-template-columns:1fr 1fr;gap:7px",
                  )}
                >
                  <button
                    className="om-ebebb60888 om-b9b3a67b9c"
                    onClick={v.dmCamera}
                    disabled={v.profileImageBusy}
                    style={css(
                      "display:flex;flex-direction:column;align-items:center;gap:7px;padding:19px 9px;border:1.5px solid #EAE4E5;background:#fff;border-radius:18px;cursor:pointer;font-weight:500;transition:all .18s ease",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:25px;line-height:1;color:#4A4245",
                      )}
                    >
                      {translateUi("photo_camera")}
                    </span>
                    {translateUi("Tirar fotografia")}
                  </button>
                  <button
                    className="om-ebebb60888 om-b9b3a67b9c"
                    onClick={v.dmFile}
                    disabled={v.profileImageBusy}
                    style={css(
                      "display:flex;flex-direction:column;align-items:center;gap:7px;padding:19px 9px;border:1.5px solid #EAE4E5;background:#fff;border-radius:18px;cursor:pointer;font-weight:500;transition:all .18s ease",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:25px;line-height:1;color:#4A4245",
                      )}
                    >
                      {translateUi("upload_file")}
                    </span>
                    {translateUi("Carregar ficheiro")}
                  </button>
                </div>
              ) : null}
              {v.dmImage ? (
                <div
                  style={css(
                    "position:relative;aspect-ratio:1.58;border-radius:16px;overflow:hidden;background:#F7F5F5;display:grid;place-items:center;animation:fadeUp .3s ease backwards",
                  )}
                >
                  <img
                    src={v.dmImage}
                    alt={v.dmType || translateUi("Documento do estudante")}
                    style={css("width:100%;height:100%;object-fit:contain")}
                  />
                  {!v.isProf ? (
                    <button
                      onClick={v.dmRedo}
                      disabled={v.profileImageBusy}
                      style={css(
                        "position:absolute;top:9px;right:9px;border:0;background:#fff;border-radius:999px;height:28px;padding:0 11px;font-size:11px;font-weight:500;cursor:pointer;box-shadow:0 2px 7px rgba(31,26,28,.15);display:inline-flex;align-items:center;gap:4px",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:12px;line-height:1;",
                        )}
                      >
                        {translateUi("refresh")}
                      </span>
                      {translateUi("Refazer")}
                    </button>
                  ) : null}
                </div>
              ) : null}
              {!v.isProf ? (
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Válido até (opcional)")}
                  </span>
                  <input
                    className="om-af5a0dda1a om-085f976b12"
                    type="date"
                    value={v.dmValid}
                    onChange={v.onDmValid}
                    disabled={v.profileImageBusy}
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;transition:all .18s ease",
                    )}
                  />
                </label>
              ) : null}
              <div
                style={css(
                  "display:flex;justify-content:flex-end;gap:7px;flex-wrap:wrap",
                )}
              >
                <button
                  className="om-68465076a1 om-121e9873ad"
                  onClick={v.closeDoc}
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;height:40px;padding:0 16px;font-weight:500;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Cancelar")}
                </button>
                {!v.isProf ? (
                  <button
                    className="om-f2f98c58d1 om-121e9873ad"
                    onClick={v.saveDoc}
                    disabled={v.profileImageBusy}
                    style={css(
                      "background:#D9123F;color:#fff;border:0;border-radius:999px;height:40px;padding:0 18px;font-weight:500;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.6);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                    )}
                  >
                    {translateUi("Guardar documento")}
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.rcOpen ? (
        <>
          <div
            onClick={v.closeRc}
            style={css(
              "position:fixed;inset:0;z-index:80;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            style={css(
              "position:fixed;inset:0;z-index:81;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:403px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:19px;display:flex;flex-direction:column;gap:16px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:flex-start;gap:11px",
                )}
              >
                <div>
                  <div style={css("font-size:11px;color:#7A7174")}>
                    {translateUi("Recibo Nº") + " "}
                    {display(v.rc.no)}
                  </div>
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {translateUi("Detalhes do pagamento")}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeRc}
                  style={css(
                    "border:0;background:#F4F0F1;border-radius:50%;width:35px;height:35px;cursor:pointer;display:grid;place-items:center;flex-shrink:0;transition:all .18s ease",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:18px;line-height:1",
                    )}
                  >
                    {translateUi("close")}
                  </span>
                </button>
              </div>
              <div
                style={css(
                  "display:flex;flex-direction:column;align-items:center;gap:5px;padding:16px;border-radius:19px;background:#F3FAF6",
                )}
              >
                <span
                  style={css(
                    "font-size:11px;font-weight:500;padding:3px 9px;border-radius:999px;background:#E0F1E7;color:#1E6B43;display:inline-flex;align-items:center;gap:4px",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:12px;font-variation-settings:'FILL' 1",
                    )}
                  >
                    {translateUi("check_circle")}
                  </span>
                  {translateUi("Pago")}
                </span>
                <div
                  style={css(
                    "font-size:28px;font-weight:600;letter-spacing:-.02em",
                  )}
                >
                  {display(v.rc.amt)}
                </div>
                <div style={css("font-size:11px;color:#6E6668")}>
                  {display(v.rc.item)}
                </div>
              </div>
              <div style={css("display:flex;flex-direction:column")}>
                {(v.rc.rows || []).map((r, $index) => {
                  return (
                    <div
                      key={$index}
                      style={css(
                        "display:flex;justify-content:space-between;gap:14px;padding:9px 0;border-bottom:1px solid #F4F0F1;font-size:12px",
                      )}
                    >
                      <span style={css("color:#6E6668")}>{display(r.k)}</span>
                      <span style={css("font-weight:500;text-align:right")}>
                        {display(r.v)}
                      </span>
                    </div>
                  );
                })}
              </div>
              <button
                className="om-3ba91400ae om-4d534fa175"
                onClick={v.rc.onStudent}
                style={css(
                  "display:flex;align-items:center;gap:11px;padding:11px;border:1px solid #EFEAEB;border-radius:18px;background:#fff;cursor:pointer;text-align:left;transition:all .18s ease",
                )}
              >
                <div
                  style={css(
                    "width:39px;height:39px;border-radius:50%;background:" +
                      (v.rc.avBg ?? "") +
                      ";color:" +
                      (v.rc.avFg ?? "") +
                      ";display:grid;place-items:center;font-weight:600;font-size:12px;flex-shrink:0",
                  )}
                >
                  {display(v.rc.ini)}
                </div>
                <div style={css("flex:1;min-width:0")}>
                  <div style={css("font-weight:500")}>{display(v.rc.name)}</div>
                  <div
                    style={css(
                      "font-size:11px;color:#6E6668;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                    )}
                  >
                    {display(v.rc.code)}
                    {" " + translateUi("·") + " "}
                    {display(v.rc.turma)}
                  </div>
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {display(v.rc.phone)}
                  </div>
                </div>
                <span
                  style={css(
                    "font-size:11px;font-weight:500;color:#B50F35;white-space:nowrap;display:inline-flex;align-items:center",
                  )}
                >
                  {translateUi("Ver perfil")}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:16px;line-height:1",
                    )}
                  >
                    {translateUi("chevron_right")}
                  </span>
                </span>
              </button>
              <ReceiptActions rc={v.rc} />
            </div>
          </div>
        </>
      ) : null}
      {v.cvOpen ? (
        <>
          <div
            onClick={v.closeCv}
            style={css(
              "position:fixed;inset:0;z-index:80;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            style={css(
              "position:fixed;inset:0;z-index:81;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:403px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:19px;display:flex;flex-direction:column;gap:16px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:flex-start;gap:11px",
                )}
              >
                <div>
                  <div style={css("font-size:11px;color:#7A7174")}>
                    {display(v.cv.item)}
                    {" " + translateUi("·") + " "}
                    {display(v.cv.amt)}
                  </div>
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {translateUi("Cobrança anulada")}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeCv}
                  style={css(
                    "border:0;background:#F4F0F1;border-radius:50%;width:35px;height:35px;cursor:pointer;display:grid;place-items:center;flex-shrink:0;transition:all .18s ease",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:18px;line-height:1",
                    )}
                  >
                    {translateUi("close")}
                  </span>
                </button>
              </div>
              <div
                style={css(
                  "display:flex;flex-direction:column;gap:5px;padding:14px;border-radius:18px;background:#F7F4F5",
                )}
              >
                <div
                  style={css(
                    "font-size:11px;color:#6E6668;letter-spacing:.04em;text-transform:uppercase;font-weight:600",
                  )}
                >
                  {translateUi("Motivo")}
                </div>
                <div style={css("font-size:15px;font-weight:600")}>
                  {display(v.cv.reason)}
                </div>
                {v.cv.hasNote ? (
                  <div
                    style={css("font-size:12px;color:#4A4245;text-wrap:pretty")}
                  >
                    {display(v.cv.note)}
                  </div>
                ) : null}
              </div>
              <div style={css("display:flex;flex-direction:column")}>
                {(v.cv.rows || []).map((r, $index) => {
                  return (
                    <div
                      key={$index}
                      style={css(
                        "display:flex;justify-content:space-between;gap:14px;padding:9px 0;border-bottom:1px solid #F4F0F1;font-size:12px",
                      )}
                    >
                      <span style={css("color:#6E6668")}>{display(r.k)}</span>
                      <span style={css("font-weight:500;text-align:right")}>
                        {display(r.v)}
                      </span>
                    </div>
                  );
                })}
              </div>
              <button
                className="om-3ba91400ae"
                onClick={v.cv.onStudent}
                style={css(
                  "display:flex;align-items:center;gap:11px;padding:11px;border:1px solid #EFEAEB;border-radius:18px;background:#fff;cursor:pointer;text-align:left;transition:all .18s ease",
                )}
              >
                <div
                  style={css(
                    "width:35px;height:35px;border-radius:50%;background:" +
                      (v.cv.avBg ?? "") +
                      ";color:" +
                      (v.cv.avFg ?? "") +
                      ";display:grid;place-items:center;font-weight:600;font-size:11px;flex-shrink:0",
                  )}
                >
                  {display(v.cv.ini)}
                </div>
                <div style={css("flex:1;min-width:0")}>
                  <div style={css("font-weight:500")}>{display(v.cv.name)}</div>
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {display(v.cv.code)}
                  </div>
                </div>
                <span
                  style={css(
                    "font-size:11px;font-weight:500;color:#B50F35;white-space:nowrap;display:inline-flex;align-items:center",
                  )}
                >
                  {translateUi("Ver perfil")}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:16px;line-height:1",
                    )}
                  >
                    {translateUi("chevron_right")}
                  </span>
                </span>
              </button>
              {v.cv.canRestore ? (
                <button
                  className="om-17278d0c8b"
                  onClick={v.cv.onRestore}
                  style={css(
                    "background:#fff;color:#B50F35;border:1px solid #F4C6D1;border-radius:999px;height:40px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s ease",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:16px",
                    )}
                  >
                    {translateUi("restart_alt")}
                  </span>
                  {translateUi("Repor cobrança")}
                </button>
              ) : null}
            </div>
          </div>
        </>
      ) : null}
      {v.pMulti?.isOpen ? (
        <div
          style={css(
            "position:fixed;inset:0;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);z-index:80;display:grid;place-items:center;padding:14px;animation:fade .2s ease backwards",
          )}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={translateUi("Pagamento múltiplo")}
            data-testid="multi-pay-dialog"
            style={css(
              "background:#fff;border-radius:26px;animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards;width:100%;max-width:443px;max-height:calc(100vh - 28px);overflow-y:auto;overscroll-behavior:contain;padding:19px;display:flex;flex-direction:column;gap:14px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45)",
            )}
          >
            <div
              style={css(
                "display:flex;justify-content:space-between;align-items:flex-start",
              )}
            >
              <div>
                <div style={css("font-weight:600;font-size:16px")}>
                  {translateUi("Pagamento múltiplo")}
                </div>
                <div style={css("font-size:11px;color:#6E6668")}>
                  {display(v.pMulti.name)}
                  {" · "}
                  {display(v.pMulti.label)}
                </div>
              </div>
              <button
                className="om-a9621c5dfb om-121e9873ad"
                onClick={v.pMulti.close}
                aria-label={translateUi("Fechar")}
                style={css(
                  "border:0;background:#F4F0F1;border-radius:50%;width:35px;height:35px;cursor:pointer;display:grid;place-items:center",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:16px",
                  )}
                >
                  close
                </span>
              </button>
            </div>
            <div
              style={css(
                "border-radius:11px;background:#FBF8F8;display:flex;flex-direction:column",
              )}
            >
              {(v.pMulti.items || []).map((item, index) => (
                <div
                  key={item.k}
                  style={css(
                    "padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:9px" +
                      (index ? ";border-top:1px solid #F1ECED" : ""),
                  )}
                >
                  <div style={css("min-width:0")}>
                    <div style={css("font-weight:500;font-size:12px")}>
                      {display(item.item)}
                    </div>
                    <div style={css("font-size:11px;color:#6E6668")}>
                      {display(item.sub)}
                    </div>
                    {item.fineL ? (
                      <div style={css("font-size:11px;color:#8A4B00")}>
                        {display(item.fineL)}
                      </div>
                    ) : null}
                  </div>
                  <b style={css("font-weight:600;white-space:nowrap")}>
                    {display(item.amtL)}
                  </b>
                </div>
              ))}
            </div>
            <div
              style={css(
                "display:flex;justify-content:space-between;align-items:center;gap:9px;padding:0 2px;font-size:13px",
              )}
            >
              <span style={css("color:#4A4245")}>
                {translateUi("Total a pagar")}
              </span>
              <b
                data-testid="multi-pay-total"
                style={css("font-size:18px;font-weight:600")}
              >
                {display(v.pMulti.totalL)}
              </b>
            </div>
            <ReceiptDeliveryNote text={v.receiptDeliveryNote} />
            <div
              style={css(
                "display:flex;gap:7px;justify-content:flex-end;flex-wrap:wrap",
              )}
            >
              <button
                className="om-2b6c6464b2 om-121e9873ad"
                onClick={v.pMulti.confirm}
                data-testid="multi-pay-confirm"
                style={css(
                  "background:#D9123F;color:#fff;border:0;border-radius:999px;padding:10px 16px;font-weight:500;cursor:pointer;display:inline-flex;gap:5px;align-items:center;box-shadow:0 7px 16px -7px rgba(217,18,63,.65)",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:16px",
                  )}
                >
                  check
                </span>
                {translateUi("Confirmar pagamento")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {v.payOpen ? (
        <div
          style={css(
            "position:fixed;inset:0;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);z-index:80;display:grid;place-items:center;padding:14px;animation:fade .2s ease backwards",
          )}
        >
          <div
            style={css(
              "background:#fff;border-radius:26px;animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards;width:100%;max-width:403px;max-height:calc(100vh - 28px);overflow-y:auto;overscroll-behavior:contain;padding:19px;display:flex;flex-direction:column;gap:14px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45)",
            )}
          >
            <div
              style={css(
                "display:flex;justify-content:space-between;align-items:flex-start",
              )}
            >
              <div>
                <div style={css("font-weight:600;font-size:16px")}>
                  {translateUi("Registar pagamento")}
                </div>
                <div style={css("font-size:11px;color:#6E6668")}>
                  {display(v.pm.student)}
                </div>
              </div>
              <button
                className="om-a9621c5dfb om-121e9873ad"
                onClick={v.closePay}
                style={css(
                  "border:0;background:#F4F0F1;border-radius:50%;width:35px;height:35px;cursor:pointer;display:grid;place-items:center;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:16px",
                  )}
                >
                  {translateUi("close")}
                </span>
              </button>
            </div>
            <div
              style={css(
                "padding:12px;border-radius:11px;background:#FBF8F8;display:flex;justify-content:space-between;align-items:center;gap:9px",
              )}
            >
              <div>
                <div style={css("font-weight:500")}>{display(v.pm.item)}</div>
                <div style={css("font-size:11px;color:#6E6668")}>
                  {display(v.pm.turma)}
                  {" " + translateUi("· vence") + " "}
                  {display(v.pm.due)}
                </div>
              </div>
              <div style={css("font-size:18px;font-weight:600")}>
                {display(v.pm.amtL)}
              </div>
            </div>
            <DiscountEditor d={v.pm.disc} />
            {v.pm.hasFine ? (
              <div
                data-testid="pay-fine"
                style={css(
                  "padding:10px 12px;border-radius:11px;background:#FFF4E3;color:#7A4A00;display:flex;justify-content:space-between;align-items:center;gap:9px;font-size:12px",
                )}
              >
                <span>{display(v.pm.fineL)}</span>
                <b style={css("font-weight:600")}>{display(v.pm.fineAmtL)}</b>
              </div>
            ) : null}
            {v.pm.hasFine ? (
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:center;gap:9px;padding:0 2px;font-size:13px",
                )}
              >
                <span style={css("color:#4A4245")}>
                  {translateUi("Total a pagar")}
                </span>
                <b style={css("font-size:16px;font-weight:600")}>
                  {display(v.pm.totalL)}
                </b>
              </div>
            ) : null}
            <ReceiptDeliveryNote text={v.receiptDeliveryNote} />
            <div
              style={css(
                "display:flex;gap:7px;justify-content:flex-end;flex-wrap:wrap",
              )}
            >
              <button
                className="om-2b6c6464b2 om-121e9873ad"
                onClick={v.confirmPay}
                style={css(
                  "background:#D9123F;color:#fff;border:0;border-radius:999px;padding:10px 16px;font-weight:500;cursor:pointer;display:inline-flex;gap:5px;align-items:center;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:16px",
                  )}
                >
                  {translateUi("check")}
                </span>
                {translateUi("Confirmar pagamento")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
