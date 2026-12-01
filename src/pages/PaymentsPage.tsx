import { useTranslation } from "react-i18next";
import { css } from "../style.ts";
import { display } from "../components/render.ts";
import { StudentPhoto } from "../components/StudentPhoto.tsx";
import { LIMITS } from "../data/inputRules.ts";
import { ReportTabs } from "../components/ReportTabs.tsx";
export function PaymentsPage({ v }) {
  const { t: translateUi } = useTranslation();
  return v.isPayments ? (
    <div
      style={css(
        "display:flex;flex-direction:column;gap:18px;animation:fadeUp .45s cubic-bezier(.2,.8,.2,1) backwards",
      )}
    >
      <ReportTabs v={v} />
      <div
        style={css("display:flex;align-items:center;gap:7px;flex-wrap:wrap")}
      >
        {(v.payPresets || []).map((p, $index) => {
          return (
            <button
              key={$index}
              className="om-0882f375f4 om-121e9873ad"
              onClick={p.onClick}
              style={css(
                "border:1px solid " +
                  (p.bd ?? "") +
                  ";background:" +
                  (p.bg ?? "") +
                  ";color:" +
                  (p.fg ?? "") +
                  ";border-radius:999px;height:35px;padding:0 12px;cursor:pointer;font-weight:500;font-size:11px;transition:all .18s ease",
              )}
            >
              {display(p.label)}
            </button>
          );
        })}
        <div style={css("flex:1")} />
        <div
          style={css(
            "display:flex;align-items:center;gap:7px;font-size:11px;color:#6E6668;flex-wrap:wrap",
          )}
        >
          <span>{translateUi("De")}</span>
          <div style={css("position:relative")}>
            <select
              className="om-0be8bb7cf3"
              value={v.pFromV}
              onChange={v.onPFrom}
              style={css(
                "appearance:none;-webkit-appearance:none;height:35px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 30px 0 12px;cursor:pointer;font:inherit;font-size:11px;transition:all .18s ease",
              )}
            >
              {(v.payMonths || []).map((m, $index) => {
                return (
                  <option key={$index} value={m.v}>
                    {display(m.label)}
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
          <span>{translateUi("até")}</span>
          <div style={css("position:relative")}>
            <select
              className="om-0be8bb7cf3"
              value={v.pToV}
              onChange={v.onPTo}
              style={css(
                "appearance:none;-webkit-appearance:none;height:35px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 30px 0 12px;cursor:pointer;font:inherit;font-size:11px;transition:all .18s ease",
              )}
            >
              {(v.payMonths || []).map((m, $index) => {
                return (
                  <option key={$index} value={m.v}>
                    {display(m.label)}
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
        </div>
      </div>
      <div
        style={css(
          "display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px",
        )}
      >
        {(v.payKpis || []).map((k, $index) => {
          return (
            <div
              key={$index}
              style={css(
                "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:16px;display:flex;flex-direction:column;gap:2px",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;gap:7px;font-size:11px;color:#6E6668",
                )}
              >
                <span>{display(k.label)}</span>
                <span style={css("font-size:11px;color:#A39A9D")}>
                  {display(v.perLabel)}
                </span>
              </div>
              <div
                style={css(
                  "font-size:21px;font-weight:600;color:" + (k.fg ?? "") + "",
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
          "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);overflow:hidden",
        )}
      >
        <div
          style={css(
            "display:flex;align-items:center;gap:7px;padding:11px 14px;border-bottom:1px solid #ECE7E8;flex-wrap:wrap",
          )}
        >
          {(v.payTabs || []).map((t, $index) => {
            return (
              <button
                key={$index}
                className="om-a9621c5dfb om-121e9873ad"
                onClick={t.onClick}
                style={css(
                  "border:0;background:" +
                    (t.bg ?? "") +
                    ";color:" +
                    (t.fg ?? "") +
                    ";border-radius:999px;padding:7px 12px;cursor:pointer;font-weight:500;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                )}
              >
                {display(t.label)}{" "}
                <span style={css("opacity:.65")}>{display(t.n)}</span>
              </button>
            );
          })}
          <div style={css("flex:1")} />
          <button
            className="om-574ccf92bd"
            onClick={v.exportPay}
            style={css(
              "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;padding:7px 12px;cursor:pointer;font-weight:500;display:inline-flex;align-items:center;gap:5px;transition:all .2s ease",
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
          <button
            className="om-e485a83b03 om-121e9873ad"
            onClick={v.smsAll}
            style={css(
              "background:#FDECEF;color:#B50F35;border:0;border-radius:999px;padding:7px 12px;cursor:pointer;font-weight:500;display:inline-flex;align-items:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
            )}
          >
            <span
              style={css(
                "font-family:'Material Symbols Rounded';font-size:16px",
              )}
            >
              {translateUi("sms")}
            </span>
            {translateUi("Lembrete aos em atraso")}
          </button>
        </div>
        <div
          style={css(
            "display:flex;align-items:center;gap:7px;padding:11px 14px;border-bottom:1px solid #ECE7E8;flex-wrap:wrap",
          )}
        >
          <div style={css("position:relative;flex:1 1 228px;max-width:333px")}>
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
              value={v.pqV}
              onChange={v.onPq}
              placeholder={translateUi("Procurar estudante, código ou mês…")}
              style={css(
                "height:35px;width:100%;border:1px solid transparent;background:#F5F2F3;border-radius:999px;padding:0 32px 0 35px;font:inherit;font-size:12px;transition:all .18s ease",
              )}
            />
            {v.pqHas ? (
              <button
                className="om-509a9d3b9f"
                onClick={v.clearPq}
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
              value={v.pCourseV}
              onChange={v.onPCourse}
              style={css(
                "appearance:none;-webkit-appearance:none;height:35px;border:1px solid " +
                  (v.pCourseBd ?? "") +
                  ";background:#fff;border-radius:999px;padding:0 30px 0 12px;cursor:pointer;font:inherit;font-size:11px",
              )}
            >
              <option value="all">{translateUi("Todos os cursos")}</option>
              {(v.payCourseOpts || []).map((o, $index) => {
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
          {v.payHasFilter ? (
            <button
              className="om-5aa0d55904"
              onClick={v.clearPayFilters}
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
              {translateUi("Limpar filtros")}
            </button>
          ) : null}
        </div>
        <div style={css("overflow-x:auto")}>
          <div style={css("min-width:788px")}>
            <div
              style={css(
                "display:grid;grid-template-columns:2.2fr 1.9fr 1fr 1fr 1.3fr 149px;gap:11px;padding:11px 18px;font-size:11px;font-weight:600;color:#6E6668;letter-spacing:.04em;text-transform:uppercase;background:#FBFAFA;border-bottom:1px solid #ECE7E8",
              )}
            >
              <div>
                <button
                  onClick={v.payHead.student.onClick}
                  style={css(
                    "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                      (v.payHead.student.fg ?? "") +
                      "",
                  )}
                >
                  {display(v.payHead.student.label)}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:13px",
                    )}
                  >
                    {display(v.payHead.student.icon)}
                  </span>
                </button>
              </div>
              <div>{translateUi("Referente a")}</div>
              <div>
                <button
                  onClick={v.payHead.amt.onClick}
                  style={css(
                    "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                      (v.payHead.amt.fg ?? "") +
                      "",
                  )}
                >
                  {display(v.payHead.amt.label)}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:13px",
                    )}
                  >
                    {display(v.payHead.amt.icon)}
                  </span>
                </button>
              </div>
              <div>
                <button
                  onClick={v.payHead.due.onClick}
                  style={css(
                    "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                      (v.payHead.due.fg ?? "") +
                      "",
                  )}
                >
                  {display(v.payHead.due.label)}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:13px",
                    )}
                  >
                    {display(v.payHead.due.icon)}
                  </span>
                </button>
              </div>
              <div>
                <button
                  onClick={v.payHead.st.onClick}
                  style={css(
                    "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                      (v.payHead.st.fg ?? "") +
                      "",
                  )}
                >
                  {display(v.payHead.st.label)}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:13px",
                    )}
                  >
                    {display(v.payHead.st.icon)}
                  </span>
                </button>
              </div>
              <div style={css("text-align:right")}>{translateUi("Acções")}</div>
            </div>
            {(v.payRows || []).map((c, $index) => {
              return (
                <div
                  key={$index}
                  style={css(
                    "display:grid;grid-template-columns:2.2fr 1.9fr 1fr 1fr 1.3fr 149px;gap:11px;align-items:center;padding:9px 18px;border-bottom:1px solid #F4F0F1",
                  )}
                >
                  <button
                    className="om-b20ad4ff23"
                    onClick={c.onStudent}
                    title={translateUi("Ver perfil")}
                    style={css(
                      "display:flex;align-items:center;gap:9px;min-width:0;border:0;background:transparent;padding:4px;margin:-4px;border-radius:11px;cursor:pointer;text-align:left;font:inherit;color:inherit;transition:background .15s ease",
                    )}
                  >
                    <div
                      style={css(
                        "width:30px;height:30px;border-radius:50%;background:" +
                          (c.avBg ?? "") +
                          ";color:" +
                          (c.avFg ?? "") +
                          ";display:grid;place-items:center;font-size:11px;font-weight:600;flex-shrink:0;overflow:hidden",
                      )}
                    >
                      <StudentPhoto student={c} />
                    </div>
                    <div style={css("min-width:0")}>
                      <div
                        style={css(
                          "font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                        )}
                      >
                        {display(c.student)}
                      </div>
                      <div style={css("font-size:11px;color:#6E6668")}>
                        {display(c.code)}
                      </div>
                    </div>
                  </button>
                  <div style={css("min-width:0")}>
                    <div>{display(c.item)}</div>
                    <div
                      style={css(
                        "font-size:11px;color:#6E6668;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                      )}
                    >
                      {display(c.turma)}
                    </div>
                  </div>
                  <div>
                    <div style={css("font-weight:500")}>{display(c.amtL)}</div>
                    {c.hasDisc ? (
                      <div className="charge-disc" title={c.discL}>
                        <s>{display(c.grossL)}</s> {display(c.discL)}
                      </div>
                    ) : null}
                    {c.hasFine ? (
                      <div style={css("font-size:11px;color:#8A4B00")}>
                        {display(c.fineL)}
                      </div>
                    ) : null}
                  </div>
                  <div>{display(c.due)}</div>
                  <div
                    style={css(
                      "display:flex;flex-direction:column;align-items:flex-start;gap:3px",
                    )}
                  >
                    <span
                      style={css(
                        "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                          (c.stBg ?? "") +
                          ";color:" +
                          (c.stFg ?? "") +
                          "",
                      )}
                    >
                      {display(c.stL)}
                    </span>
                    <span
                      style={css(
                        "font-size:11px;color:#6E6668;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                      )}
                    >
                      {display(c.stSub)}
                    </span>
                  </div>
                  <div
                    style={css(
                      "display:flex;justify-content:flex-end;align-items:center;gap:2px",
                    )}
                  >
                    {c.isLate ? (
                      <button
                        className="om-e899c3875b"
                        onClick={c.onSms}
                        title={translateUi("Enviar lembrete")}
                        style={css(
                          "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:17px",
                          )}
                        >
                          {translateUi("sms")}
                        </span>
                      </button>
                    ) : null}
                    {c.canCancelCh ? (
                      <>
                        <button
                          className="om-ec4fb52db1"
                          onClick={c.onWaive}
                          title={translateUi("Anular propina")}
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
                        <button
                          className="om-f2f98c58d1 om-121e9873ad"
                          onClick={c.onPay}
                          style={css(
                            "background:#D9123F;color:#fff;border:0;border-radius:999px;padding:6px 12px;font-weight:500;cursor:pointer;font-size:11px;margin-left:4px;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                          )}
                        >
                          {translateUi("Pagar")}
                        </button>
                      </>
                    ) : null}
                    {c.isPaid ? (
                      <>
                        <button
                          className="om-ec4fb52db1"
                          onClick={c.onCancelPay}
                          title={translateUi("Anular pagamento")}
                          style={css(
                            "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
                          )}
                        >
                          <span
                            style={css(
                              "font-family:'Material Symbols Rounded';font-size:17px",
                            )}
                          >
                            {translateUi("undo")}
                          </span>
                        </button>
                        <button
                          className="om-574ccf92bd"
                          onClick={c.onRc}
                          style={css(
                            "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;padding:5px 11px;font-weight:500;cursor:pointer;font-size:11px;margin-left:4px;display:inline-flex;align-items:center;gap:4px;transition:all .18s ease",
                          )}
                        >
                          <span
                            style={css(
                              "font-family:'Material Symbols Rounded';font-size:14px",
                            )}
                          >
                            {translateUi("receipt_long")}
                          </span>
                          {translateUi("Recibo")}
                        </button>
                      </>
                    ) : null}
                    {c.isCancel ? (
                      <button
                        className="om-574ccf92bd"
                        onClick={c.onWhy}
                        style={css(
                          "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;padding:5px 11px;font-weight:500;cursor:pointer;font-size:11px;display:inline-flex;align-items:center;gap:4px;transition:all .18s ease",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:14px",
                          )}
                        >
                          {translateUi("info")}
                        </span>
                        {translateUi("Ver motivo")}
                      </button>
                    ) : null}
                    {c.canRestore ? (
                      <button
                        className="om-17278d0c8b"
                        onClick={c.onRestoreCharge}
                        style={css(
                          "background:transparent;color:#B50F35;border:0;border-radius:999px;padding:6px 11px;font-weight:500;cursor:pointer;font-size:11px;display:inline-flex;align-items:center;gap:4px",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:14px",
                          )}
                        >
                          {translateUi("restart_alt")}
                        </span>
                        {translateUi("Repor")}
                      </button>
                    ) : null}
                    {c.noRestore ? (
                      <span style={css("font-size:11px;color:#A39A9D")}>
                        {translateUi("Desistência")}
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
            {v.payEmpty ? (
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
                  {translateUi("receipt_long")}
                </span>
                {translateUi("Nenhuma propina encontrada para estes filtros.")}
              </div>
            ) : null}
          </div>
        </div>
        {v.payHasRows ? (
          <div
            style={css(
              "display:flex;align-items:center;gap:11px;padding:11px 14px;flex-wrap:wrap;font-size:11px;color:#6E6668",
            )}
          >
            <span>
              {translateUi("A mostrar") + " "}
              {display(v.payRange)}
            </span>
            <div style={css("position:relative")}>
              <select
                value={v.pSizeV}
                onChange={v.onPSize}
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
                onClick={v.pPrev}
                title={translateUi("Anterior")}
                style={css(
                  "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;opacity:" +
                    (v.pPrevOp ?? "") +
                    ";flex-shrink:0;transition:all .15s ease",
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
              {(v.payPages || []).map((p, $index) => {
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
                onClick={v.pNext}
                title={translateUi("Seguinte")}
                style={css(
                  "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;opacity:" +
                    (v.pNextOp ?? "") +
                    ";flex-shrink:0;transition:all .15s ease",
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
  ) : null;
}
