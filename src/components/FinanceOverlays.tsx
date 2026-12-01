import { useTranslation } from "react-i18next";
import { css } from "../style.ts";
import { display } from "./render.ts";
import { LIMITS, INPUT_RULES as IR } from "../data/inputRules.ts";
export function FinanceOverlays({ v }) {
  const { t: translateUi } = useTranslation();
  return (
    <>
      {v.expOpen ? (
        <>
          <div
            onClick={v.closeExp}
            style={css(
              "position:fixed;inset:0;z-index:76;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            style={css(
              "position:fixed;inset:0;z-index:77;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:525px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:14px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div
                style={css(
                  "display:flex;align-items:center;justify-content:space-between;gap:9px",
                )}
              >
                <div>
                  <div
                    style={css(
                      "font-weight:600;font-size:18px;letter-spacing:-.01em",
                    )}
                  >
                    {translateUi("Registar despesa")}
                  </div>
                  <div style={css("font-size:11px;color:#7A7174")}>
                    {translateUi("Paga, por pagar ou recorrente")}
                  </div>
                </div>
                <div style={css("display:flex;gap:7px;align-items:center")}>
                  <button
                    className="om-926d1ffdb5"
                    onClick={v.scanReceipt}
                    style={css(
                      "background:#F4F0F1;color:#1F1A1C;border:0;border-radius:999px;padding:7px 11px;cursor:pointer;font-weight:500;font-size:11px;display:inline-flex;gap:5px;align-items:center;transition:all .2s ease",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:15px",
                      )}
                    >
                      {translateUi("document_scanner")}
                    </span>
                    {translateUi("Ler recibo")}
                  </button>
                  <button
                    className="om-d8532bcb09"
                    onClick={v.closeExp}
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
              </div>
              <div style={css("display:flex;gap:7px;flex-wrap:wrap")}>
                {(v.xnStates || []).map((s, $index) => {
                  return (
                    <button
                      key={$index}
                      onClick={s.onClick}
                      style={css(
                        "flex:1 1 140px;border:1px solid " +
                          (s.bd ?? "") +
                          ";background:" +
                          (s.bg ?? "") +
                          ";color:" +
                          (s.fg ?? "") +
                          ";border-radius:12px;height:40px;cursor:pointer;font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:7px;transition:all .18s ease",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:17px",
                        )}
                      >
                        {display(s.icon)}
                      </span>
                      {display(s.label)}
                    </button>
                  );
                })}
              </div>
              <label style={css("display:flex;flex-direction:column;gap:5px")}>
                <span style={css("font-size:11px;color:#4A4245")}>
                  {translateUi("Categoria")}
                </span>
                <div style={css("display:flex;gap:9px;align-items:center")}>
                  <span
                    style={css(
                      "width:40px;height:40px;border-radius:12px;background:" +
                        (v.xn.cBg ?? "") +
                        ";color:" +
                        (v.xn.cFg ?? "") +
                        ";display:grid;place-items:center;flex-shrink:0",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:19px",
                      )}
                    >
                      {display(v.xn.icon)}
                    </span>
                  </span>
                  <div style={css("position:relative;flex:1")}>
                    <select
                      className="om-af5a0dda1a om-bc94bb4ee8"
                      value={v.xn.cat}
                      onChange={v.onXnCat}
                      style={css(
                        "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 32px 0 12px;appearance:none;-webkit-appearance:none;cursor:pointer;width:100%;font:inherit;transition:all .18s ease",
                      )}
                    >
                      {(v.xCatOpts2 || []).map((o, $index) => {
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
                </div>
              </label>
              <div
                style={css(
                  "display:grid;grid-template-columns:repeat(auto-fill,minmax(193px,1fr));gap:12px",
                )}
              >
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Descrição")}
                  </span>
                  <input
                    maxLength={LIMITS.expenseTitle}
                    required
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    value={v.xn.title}
                    onChange={v.onXnTitle}
                    placeholder={translateUi("Ex.: Renda de Novembro")}
                    style={css(
                      "height:40px;border:1px solid transparent;background:" +
                        (v.xn.titleBg ?? "") +
                        ";border-radius:12px;padding:0 12px;width:100%;font:inherit;transition:all .18s ease",
                    )}
                  />
                </label>
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Fornecedor / beneficiário")}
                  </span>
                  <input
                    maxLength={LIMITS.expenseSupplier}
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    value={v.xn.supplier}
                    onChange={v.onXnSup}
                    placeholder={translateUi("Opcional")}
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;font:inherit;transition:all .18s ease",
                    )}
                  />
                </label>
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Valor (MT)")}
                  </span>
                  <input
                    min={IR.expenseAmount.minimum}
                    max={IR.expenseAmount.maximum}
                    step="any"
                    required
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    type="number"
                    value={v.xn.amt}
                    onChange={v.onXnAmt}
                    placeholder={translateUi("0")}
                    style={css(
                      "height:40px;border:1px solid transparent;background:" +
                        (v.xn.titleBg ?? "") +
                        ";border-radius:12px;padding:0 12px;width:100%;font:inherit;transition:all .18s ease",
                    )}
                  />
                </label>
                {v.xn.isPaid ? (
                  <label
                    style={css("display:flex;flex-direction:column;gap:5px")}
                  >
                    <span style={css("font-size:11px;color:#4A4245")}>
                      {translateUi("Data de pagamento")}
                    </span>
                    <input
                      className="om-af5a0dda1a om-bc94bb4ee8"
                      type="date"
                      value={v.xn.date}
                      onChange={v.onXnDate}
                      style={css(
                        "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;font:inherit;transition:all .18s ease",
                      )}
                    />
                  </label>
                ) : null}
                {v.xn.isDue ? (
                  <label
                    style={css("display:flex;flex-direction:column;gap:5px")}
                  >
                    <span style={css("font-size:11px;color:#4A4245")}>
                      {translateUi("Data de vencimento")}
                    </span>
                    <input
                      className="om-af5a0dda1a om-bc94bb4ee8"
                      type="date"
                      value={v.xn.due}
                      onChange={v.onXnDue}
                      style={css(
                        "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;font:inherit;transition:all .18s ease",
                      )}
                    />
                  </label>
                ) : null}
              </div>
              {v.xn.isPaid ? (
                <div
                  style={css(
                    "display:grid;grid-template-columns:repeat(auto-fill,minmax(193px,1fr));gap:12px",
                  )}
                >
                  <label
                    style={css("display:flex;flex-direction:column;gap:5px")}
                  >
                    <span style={css("font-size:11px;color:#4A4245")}>
                      {translateUi("Método de pagamento")}
                    </span>
                    <div style={css("position:relative")}>
                      <select
                        className="om-af5a0dda1a om-bc94bb4ee8"
                        value={v.xn.method}
                        onChange={v.onXnMeth}
                        style={css(
                          "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 32px 0 12px;appearance:none;-webkit-appearance:none;cursor:pointer;width:100%;font:inherit;transition:all .18s ease",
                        )}
                      >
                        {(v.xMethOpts2 || []).map((m, $index) => {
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
                    style={css("display:flex;flex-direction:column;gap:5px")}
                  >
                    <span style={css("font-size:11px;color:#4A4245")}>
                      {translateUi("Referência / nº do recibo")}
                    </span>
                    <input
                      maxLength={LIMITS.expenseReference}
                      className="om-af5a0dda1a om-bc94bb4ee8"
                      value={v.xn.ref}
                      onChange={v.onXnRef}
                      placeholder={translateUi("Opcional")}
                      style={css(
                        "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;font:inherit;transition:all .18s ease",
                      )}
                    />
                  </label>
                </div>
              ) : null}
              <div
                style={css(
                  "display:flex;flex-direction:column;gap:9px;padding:12px;border-radius:16px;background:#FBF8F8",
                )}
              >
                <label
                  style={css(
                    "display:flex;align-items:center;gap:9px;font-size:12px;cursor:pointer;font-weight:500",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={v.xn.recOn}
                    onChange={v.onXnRec}
                    style={css("width:16px;height:16px;accent-color:#D9123F")}
                  />
                  {translateUi("Despesa recorrente")}
                </label>
                {v.xn.recOn ? (
                  <div
                    style={css(
                      "display:flex;align-items:center;gap:9px;font-size:11px;color:#4A4245;flex-wrap:wrap",
                    )}
                  >
                    {translateUi("Repetir todos os meses, ao dia")}
                    <input
                      min={IR.dayOfMonth.minimum}
                      max={IR.dayOfMonth.maximum}
                      step={1}
                      type="number"
                      value={v.xn.day}
                      onChange={v.onXnDay}
                      style={css(
                        "height:33px;width:63px;border:1px solid #E3DCDE;background:#fff;border-radius:11px;padding:0 9px;font:inherit;text-align:center",
                      )}
                    />
                    {translateUi(
                      "· cada mês é gerada como “Prevista” para confirmar, marcar como dívida ou cancelar.",
                    )}
                  </div>
                ) : null}
              </div>
              <div style={css("display:flex;flex-direction:column;gap:7px")}>
                <span style={css("font-size:11px;color:#4A4245")}>
                  {translateUi("Documentos (factura, recibo, comprovativo)")}
                </span>
                {(v.xn.docs || []).map((d, $index) => {
                  return (
                    <div
                      key={$index}
                      style={css(
                        "display:flex;align-items:center;gap:9px;padding:7px 9px;border:1px solid #F1ECED;border-radius:11px",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:18px;color:#6E6668",
                        )}
                      >
                        {translateUi("description")}
                      </span>
                      <span
                        style={css(
                          "flex:1;min-width:0;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                        )}
                      >
                        {display(d.name)}
                      </span>
                      <span style={css("font-size:11px;color:#8A8083")}>
                        {display(d.size)}
                      </span>
                      <button
                        className="om-ec4fb52db1"
                        onClick={d.onRemove}
                        title={translateUi("Remover")}
                        style={css(
                          "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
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
                  );
                })}
                <label
                  className="om-68465076a1 om-121e9873ad"
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;height:35px;padding:0 12px;font-size:11px;align-self:flex-start;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:16px",
                    )}
                  >
                    {translateUi("attach_file")}
                  </span>
                  {translateUi("Anexar documentos")}
                  <input
                    type="file"
                    multiple={v.true}
                    accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                    onChange={v.onXnFile}
                    style={css("display:none")}
                  />
                </label>
              </div>
              <label style={css("display:flex;flex-direction:column;gap:5px")}>
                <span style={css("font-size:11px;color:#4A4245")}>
                  {translateUi("Notas")}
                </span>
                <textarea
                  maxLength={LIMITS.expenseNotes}
                  className="om-bc94bb4ee8"
                  value={v.xn.notes}
                  onChange={v.onXnNotes}
                  rows={2}
                  placeholder={translateUi("Opcional")}
                  style={css(
                    "border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:11px 12px;width:100%;resize:vertical;font:inherit",
                  )}
                />
              </label>
              <div style={css("display:flex;justify-content:flex-end;gap:7px")}>
                <button
                  className="om-68465076a1 om-121e9873ad"
                  onClick={v.closeExp}
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:11px 18px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Cancelar")}
                </button>
                <button
                  className="om-061bcd8bad om-121e9873ad"
                  onClick={v.saveExpense}
                  style={css(
                    "background:#1F1A1C;color:#fff;border:0;border-radius:999px;font-weight:500;padding:11px 18px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -9px rgba(31,26,28,.6);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:16px",
                    )}
                  >
                    {translateUi("check")}
                  </span>
                  {translateUi("Registar despesa")}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.xhOpen ? (
        <>
          <div
            onClick={v.closeXH}
            style={css(
              "position:fixed;inset:0;z-index:76;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            style={css(
              "position:fixed;inset:0;z-index:77;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:665px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:14px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div style={css("display:flex;gap:12px;align-items:flex-start")}>
                <span
                  style={css(
                    "width:42px;height:42px;border-radius:12px;background:" +
                      (v.xh.bg ?? "") +
                      ";color:" +
                      (v.xh.fg ?? "") +
                      ";display:grid;place-items:center;flex-shrink:0",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:21px",
                    )}
                  >
                    {display(v.xh.icon)}
                  </span>
                </span>
                <div style={css("flex:1;min-width:0")}>
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {display(v.xh.title)}
                  </div>
                  <div style={css("font-size:11px;color:#7A7174")}>
                    {display(v.xh.sub)}
                  </div>
                </div>
                {v.xh.isRec ? (
                  <button
                    className="om-68465076a1 om-121e9873ad"
                    onClick={v.xh.onToggle}
                    style={css(
                      "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:8px 12px;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                    )}
                  >
                    {display(v.xh.toggleL)}
                  </button>
                ) : null}
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeXH}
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
                  "display:grid;grid-template-columns:repeat(auto-fit,minmax(114px,1fr));gap:9px",
                )}
              >
                {(v.xh.kpis || []).map((k, $index) => {
                  return (
                    <div
                      key={$index}
                      style={css(
                        "background:#FBF8F8;border-radius:12px;padding:9px 12px",
                      )}
                    >
                      <div style={css("font-size:11px;color:#6E6668")}>
                        {display(k.k)}
                      </div>
                      <div style={css("font-weight:600;font-size:14px")}>
                        {display(k.v)}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div
                style={css(
                  "display:flex;gap:7px;align-items:flex-end;height:131px;padding-top:7px;border-bottom:1px solid #ECE7E8",
                )}
                data-om-raster="true"
              >
                {(v.xh.bars || []).map((b, $index) => {
                  return (
                    <div
                      key={$index}
                      title={b.title}
                      style={css(
                        "flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;gap:4px",
                      )}
                    >
                      <div
                        style={css(
                          "flex:1;width:100%;max-width:35px;display:flex;flex-direction:column;justify-content:flex-end",
                        )}
                      >
                        <div
                          style={css(
                            "font-size:9px;color:#6E6668;text-align:center;margin-bottom:3px",
                          )}
                        >
                          {display(b.v)}
                        </div>
                        <div
                          style={css(
                            "height:" +
                              (b.h ?? "") +
                              ";background:" +
                              (v.xh.fg ?? "") +
                              ";border-radius:4px 4px 2px 2px;opacity:.85",
                          )}
                        />
                      </div>
                      <div
                        style={css("font-size:10px;color:#6E6668;height:12px")}
                      >
                        {display(b.label)}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div
                style={css(
                  "border:1px solid #F1ECED;border-radius:16px;overflow:hidden",
                )}
              >
                <div
                  style={css(
                    "display:grid;grid-template-columns:79px minmax(0,1fr) 96px 88px;gap:9px;padding:9px 14px;font-size:11px;font-weight:600;color:#6E6668;letter-spacing:.04em;text-transform:uppercase;background:#FBFAFA;border-bottom:1px solid #ECE7E8",
                  )}
                >
                  <div>
                    <button
                      className="om-38d359d5ab"
                      onClick={v.xh.hd.date.onClick}
                      style={css(
                        "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                          (v.xh.hd.date.fg ?? "") +
                          ";justify-self:start;text-align:left;transition:opacity .18s ease",
                      )}
                    >
                      {display(v.xh.hd.date.label)}
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:13px",
                        )}
                      >
                        {display(v.xh.hd.date.icon)}
                      </span>
                    </button>
                  </div>
                  <div>
                    <button
                      className="om-38d359d5ab"
                      onClick={v.xh.hd.title.onClick}
                      style={css(
                        "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                          (v.xh.hd.title.fg ?? "") +
                          ";justify-self:start;text-align:left;transition:opacity .18s ease",
                      )}
                    >
                      {display(v.xh.hd.title.label)}
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:13px",
                        )}
                      >
                        {display(v.xh.hd.title.icon)}
                      </span>
                    </button>
                  </div>
                  <div>
                    <button
                      className="om-38d359d5ab"
                      onClick={v.xh.hd.amt.onClick}
                      style={css(
                        "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                          (v.xh.hd.amt.fg ?? "") +
                          ";justify-self:start;text-align:left;transition:opacity .18s ease",
                      )}
                    >
                      {display(v.xh.hd.amt.label)}
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:13px",
                        )}
                      >
                        {display(v.xh.hd.amt.icon)}
                      </span>
                    </button>
                  </div>
                  <div>{translateUi("Estado")}</div>
                </div>
                {(v.xh.rows || []).map((e, $index) => {
                  return (
                    <button
                      key={$index}
                      className="om-81b864554d"
                      onClick={e.onOpen}
                      style={css(
                        "width:100%;display:grid;grid-template-columns:79px minmax(0,1fr) 96px 88px;gap:9px;align-items:center;padding:9px 14px;border:0;border-bottom:1px solid #F4F0F1;background:#fff;cursor:pointer;text-align:left;font:inherit;color:inherit;transition:background .15s ease",
                      )}
                    >
                      <div style={css("font-size:11px")}>
                        {display(e.dateFull)}
                      </div>
                      <div style={css("min-width:0")}>
                        <div
                          style={css(
                            "font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                          )}
                        >
                          {display(e.title)}
                        </div>
                        <div
                          style={css(
                            "font-size:11px;color:#6E6668;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                          )}
                        >
                          {display(e.supplier)}
                        </div>
                      </div>
                      <div style={css("font-weight:600")}>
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
                    </button>
                  );
                })}
                {v.xh.empty ? (
                  <div
                    style={css("padding:21px;text-align:center;color:#6E6668")}
                  >
                    {translateUi("Sem registos.")}
                  </div>
                ) : null}
                {v.xh.pg.has ? (
                  <div
                    style={css(
                      "display:flex;align-items:center;gap:11px;padding:11px 14px;flex-wrap:wrap;font-size:11px;color:#6E6668",
                    )}
                  >
                    <span>
                      {translateUi("A mostrar") + " "}
                      {display(v.xh.pg.range)}
                    </span>
                    <div style={css("position:relative")}>
                      <select
                        value={v.xh.pg.sizeV}
                        onChange={v.xh.pg.onSize}
                        style={css(
                          "appearance:none;-webkit-appearance:none;height:30px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 26px 0 11px;cursor:pointer;font:inherit;font-size:11px",
                        )}
                      >
                        <option value="8">{translateUi("8 por página")}</option>
                        <option value="10">
                          {translateUi("10 por página")}
                        </option>
                        <option value="25">
                          {translateUi("25 por página")}
                        </option>
                        <option value="50">
                          {translateUi("50 por página")}
                        </option>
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
                        onClick={v.xh.pg.prev}
                        title={translateUi("Anterior")}
                        style={css(
                          "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                            (v.xh.pg.prevOp ?? "") +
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
                      {(v.xh.pg.pages || []).map((p, $index) => {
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
                        onClick={v.xh.pg.next}
                        title={translateUi("Seguinte")}
                        style={css(
                          "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                            (v.xh.pg.nextOp ?? "") +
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
          </div>
        </>
      ) : null}
      {v.xdOpen ? (
        <>
          <div
            onClick={v.closeXD}
            style={css(
              "position:fixed;inset:0;z-index:78;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            style={css(
              "position:fixed;inset:0;z-index:79;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:490px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:14px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div style={css("display:flex;gap:12px;align-items:flex-start")}>
                <span
                  style={css(
                    "width:42px;height:42px;border-radius:12px;background:" +
                      (v.xd.bg ?? "") +
                      ";color:" +
                      (v.xd.fg ?? "") +
                      ";display:grid;place-items:center;flex-shrink:0",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:21px",
                    )}
                  >
                    {display(v.xd.icon)}
                  </span>
                </span>
                <div style={css("flex:1;min-width:0")}>
                  <div style={css("font-size:11px;color:#7A7174")}>
                    {display(v.xd.catL)}
                  </div>
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {display(v.xd.title)}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeXD}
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
                  "display:flex;align-items:center;justify-content:space-between;gap:11px;padding:14px;border-radius:18px;background:#FBF8F8;flex-wrap:wrap",
                )}
              >
                <div
                  style={css(
                    "font-size:25px;font-weight:600;letter-spacing:-.02em",
                  )}
                >
                  {display(v.xd.amtL)}
                </div>
                <span
                  style={css(
                    "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                      (v.xd.stBg ?? "") +
                      ";color:" +
                      (v.xd.stFg ?? "") +
                      ";white-space:nowrap",
                  )}
                >
                  {display(v.xd.stL)}
                </span>
              </div>
              {v.xd.isCancelSt ? (
                <div
                  style={css(
                    "display:flex;flex-direction:column;gap:4px;padding:11px 12px;border-radius:14px;background:#F7F4F5",
                  )}
                >
                  <div
                    style={css(
                      "font-size:11px;color:#6E6668;font-weight:600;letter-spacing:.04em;text-transform:uppercase",
                    )}
                  >
                    {translateUi("Motivo do cancelamento")}
                  </div>
                  <div style={css("font-weight:600")}>
                    {display(v.xd.reason)}
                  </div>
                  {v.xd.hasReasonNote ? (
                    <div style={css("font-size:11px;color:#4A4245")}>
                      {display(v.xd.reasonNote)}
                    </div>
                  ) : null}
                </div>
              ) : null}
              <div style={css("display:flex;flex-direction:column")}>
                {(v.xd.rows || []).map((r, $index) => {
                  return (
                    <div
                      key={$index}
                      style={css(
                        "display:flex;justify-content:space-between;gap:14px;padding:8px 0;border-bottom:1px solid #F4F0F1;font-size:12px",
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
              <div style={css("display:flex;flex-direction:column;gap:7px")}>
                <div style={css("font-weight:600")}>
                  {translateUi("Documentos") + " "}
                  {display(v.xd.nDocs)}
                </div>
                {(v.xd.docs || []).map((d, $index) => {
                  return (
                    <div
                      key={$index}
                      style={css(
                        "display:flex;align-items:center;gap:9px;padding:7px 9px;border:1px solid #F1ECED;border-radius:11px",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:18px;color:#6E6668",
                        )}
                      >
                        {display(d.icon)}
                      </span>
                      <button
                        className="om-f0f0ddd490"
                        onClick={d.onView}
                        style={css(
                          "flex:1;min-width:0;border:0;background:transparent;text-align:left;font:inherit;font-size:11px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#1F1A1C;padding:0",
                        )}
                      >
                        {display(d.name)}
                      </button>
                      <span style={css("font-size:11px;color:#8A8083")}>
                        {display(d.size)}
                      </span>
                      <button
                        className="om-ec4fb52db1"
                        onClick={d.onRemove}
                        title={translateUi("Remover")}
                        style={css(
                          "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:16px",
                          )}
                        >
                          {translateUi("delete")}
                        </span>
                      </button>
                    </div>
                  );
                })}
                {v.xd.noDocs ? (
                  <div style={css("font-size:11px;color:#8A8083")}>
                    {translateUi(
                      "Sem documentos. Anexe a factura ou o comprovativo de pagamento.",
                    )}
                  </div>
                ) : null}
                <label
                  className="om-68465076a1 om-121e9873ad"
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;height:35px;padding:0 12px;font-size:11px;align-self:flex-start;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:16px",
                    )}
                  >
                    {translateUi("attach_file")}
                  </span>
                  {translateUi("Anexar documento")}
                  <input
                    type="file"
                    multiple={v.true}
                    accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                    onChange={v.xd.onAttach}
                    style={css("display:none")}
                  />
                </label>
              </div>
              <label style={css("display:flex;flex-direction:column;gap:5px")}>
                <span style={css("font-weight:600")}>
                  {translateUi("Notas")}
                </span>
                <textarea
                  maxLength={LIMITS.expenseNotes}
                  className="om-bc94bb4ee8"
                  value={v.xd.notes}
                  onChange={v.xd.onNotes}
                  rows={2}
                  placeholder={translateUi("Adicionar uma nota…")}
                  style={css(
                    "border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:11px 12px;width:100%;resize:vertical;font:inherit",
                  )}
                />
              </label>
              <div style={css("display:flex;flex-direction:column;gap:7px")}>
                <div style={css("font-weight:600")}>
                  {translateUi("Histórico")}
                </div>
                {(v.xd.log || []).map((l, $index) => {
                  return (
                    <div
                      key={$index}
                      style={css(
                        "display:flex;gap:9px;align-items:center;font-size:11px",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:16px;color:#8A8083",
                        )}
                      >
                        {display(l.icon)}
                      </span>
                      <span style={css("flex:1")}>{display(l.t)}</span>
                      <span style={css("color:#8A8083")}>{display(l.d)}</span>
                    </div>
                  );
                })}
              </div>
              <div style={css("display:flex;gap:7px;flex-wrap:wrap")}>
                <button
                  className="om-68465076a1 om-121e9873ad"
                  onClick={v.xd.onCatHist}
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:8px 12px;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:15px",
                    )}
                  >
                    {translateUi("history")}
                  </span>
                  {translateUi("Histórico da categoria")}
                </button>
                {v.xd.isRec ? (
                  <button
                    className="om-68465076a1 om-121e9873ad"
                    onClick={v.xd.onRecHist}
                    style={css(
                      "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:8px 12px;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:15px",
                      )}
                    >
                      {translateUi("autorenew")}
                    </span>
                    {translateUi("Histórico da recorrência")}
                  </button>
                ) : null}
                <button
                  className="om-68465076a1 om-121e9873ad"
                  onClick={v.xd.onDup}
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:8px 12px;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:15px",
                    )}
                  >
                    {translateUi("content_copy")}
                  </span>
                  {translateUi("Duplicar")}
                </button>
              </div>
              <div
                style={css(
                  "display:flex;gap:7px;flex-wrap:wrap;justify-content:flex-end;padding-top:11px;border-top:1px solid #F1ECED",
                )}
              >
                {v.xd.canCancel ? (
                  <button
                    className="om-17278d0c8b"
                    onClick={v.xd.onCancel}
                    style={css(
                      "background:#fff;color:#B50F35;border:1px solid #F4C6D1;border-radius:999px;padding:10px 14px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:5px",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px",
                      )}
                    >
                      {translateUi("block")}
                    </span>
                    {translateUi("Cancelar")}
                  </button>
                ) : null}
                {v.xd.canDebt ? (
                  <button
                    className="om-68465076a1 om-121e9873ad"
                    onClick={v.xd.onDebt}
                    style={css(
                      "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:10px 14px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px",
                      )}
                    >
                      {translateUi("pending_actions")}
                    </span>
                    {translateUi("Marcar como dívida")}
                  </button>
                ) : null}
                {v.xd.canPay ? (
                  <button
                    className="om-f2f98c58d1 om-121e9873ad"
                    onClick={v.xd.onPay}
                    style={css(
                      "background:#D9123F;color:#fff;border:0;border-radius:999px;font-weight:500;padding:10px 16px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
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
                ) : null}
                {v.xd.isPaid ? (
                  <button
                    className="om-68465076a1 om-121e9873ad"
                    onClick={v.xd.onUnpay}
                    style={css(
                      "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:10px 14px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px",
                      )}
                    >
                      {translateUi("undo")}
                    </span>
                    {translateUi("Anular pagamento")}
                  </button>
                ) : null}
                {v.xd.isCancel ? (
                  <button
                    className="om-68465076a1 om-121e9873ad"
                    onClick={v.xd.onRestore}
                    style={css(
                      "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:10px 14px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px",
                      )}
                    >
                      {translateUi("restart_alt")}
                    </span>
                    {translateUi("Repor despesa")}
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.xpOpen ? (
        <>
          <div
            onClick={v.closeXP}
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
                "pointer-events:auto;width:100%;max-width:403px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:14px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:flex-start;gap:11px",
                )}
              >
                <div>
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {translateUi("Confirmar pagamento")}
                  </div>
                  <div style={css("font-size:11px;color:#7A7174")}>
                    {display(v.xp.title)}
                    {" " + translateUi("·") + " "}
                    {display(v.xp.sub)}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeXP}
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
                  "display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:12px",
                )}
              >
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Valor pago (MT)")}
                  </span>
                  <input
                    min={IR.expenseAmount.minimum}
                    max={IR.expenseAmount.maximum}
                    step="any"
                    required
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    type="number"
                    value={v.xp.amt}
                    onChange={v.onXpAmt}
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;font:inherit;transition:all .18s ease",
                    )}
                  />
                </label>
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Data do pagamento")}
                  </span>
                  <input
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    type="date"
                    value={v.xp.date}
                    onChange={v.onXpDate}
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;font:inherit;transition:all .18s ease",
                    )}
                  />
                </label>
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Método")}
                  </span>
                  <div style={css("position:relative")}>
                    <select
                      className="om-af5a0dda1a om-bc94bb4ee8"
                      value={v.xp.method}
                      onChange={v.onXpMeth}
                      style={css(
                        "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 32px 0 12px;appearance:none;-webkit-appearance:none;cursor:pointer;width:100%;font:inherit;transition:all .18s ease",
                      )}
                    >
                      {(v.xMethOpts2 || []).map((m, $index) => {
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
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Referência")}
                  </span>
                  <input
                    maxLength={LIMITS.expenseReference}
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    value={v.xp.ref}
                    onChange={v.onXpRef}
                    placeholder={translateUi("Opcional")}
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;font:inherit;transition:all .18s ease",
                    )}
                  />
                </label>
              </div>
              <div style={css("display:flex;flex-direction:column;gap:7px")}>
                {(v.xp.docs || []).map((d, $index) => {
                  return (
                    <div
                      key={$index}
                      style={css(
                        "display:flex;align-items:center;gap:7px;font-size:11px",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:16px;color:#6E6668",
                        )}
                      >
                        {translateUi("description")}
                      </span>
                      {display(d.name)}
                    </div>
                  );
                })}
                <label
                  className="om-68465076a1 om-121e9873ad"
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;height:35px;padding:0 12px;font-size:11px;align-self:flex-start;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:16px",
                    )}
                  >
                    {translateUi("attach_file")}
                  </span>
                  {translateUi("Anexar comprovativo")}
                  <input
                    type="file"
                    multiple={v.true}
                    accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                    onChange={v.onXpFile}
                    style={css("display:none")}
                  />
                </label>
              </div>
              <div style={css("display:flex;justify-content:flex-end;gap:7px")}>
                <button
                  className="om-68465076a1 om-121e9873ad"
                  onClick={v.closeXP}
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:11px 18px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Voltar")}
                </button>
                <button
                  className="om-f2f98c58d1 om-121e9873ad"
                  onClick={v.confirmXP}
                  style={css(
                    "background:#D9123F;color:#fff;border:0;border-radius:999px;font-weight:500;padding:11px 18px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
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
        </>
      ) : null}
      {v.xcOpen ? (
        <>
          <div
            onClick={v.closeXC}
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
                "pointer-events:auto;width:100%;max-width:403px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:14px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:flex-start;gap:11px",
                )}
              >
                <div>
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {translateUi("Cancelar despesa")}
                  </div>
                  <div style={css("font-size:11px;color:#7A7174")}>
                    {display(v.xc.title)}
                    {" " + translateUi("·") + " "}
                    {display(v.xc.sub)}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeXC}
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
              <div style={css("font-size:11px;color:#4A4245;text-wrap:pretty")}>
                {translateUi(
                  "A despesa deixa de contar nos totais e nas previsões. O motivo fica registado e pode repor a despesa mais tarde.",
                )}
              </div>
              <label style={css("display:flex;flex-direction:column;gap:5px")}>
                <span style={css("font-size:11px;color:#4A4245")}>
                  {translateUi("Motivo")}
                </span>
                <div style={css("position:relative")}>
                  <select
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    value={v.xc.reason}
                    onChange={v.onXcReason}
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 32px 0 12px;appearance:none;-webkit-appearance:none;cursor:pointer;width:100%;font:inherit;transition:all .18s ease",
                    )}
                  >
                    {(v.xcReasons || []).map((r, $index) => {
                      return (
                        <option key={$index} value={r}>
                          {display(r)}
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
              <label style={css("display:flex;flex-direction:column;gap:5px")}>
                <span style={css("font-size:11px;color:#4A4245")}>
                  {translateUi("Observações (opcional)")}
                </span>
                <textarea
                  maxLength={LIMITS.expenseNote}
                  className="om-bc94bb4ee8"
                  value={v.xc.note}
                  onChange={v.onXcNote}
                  rows={3}
                  style={css(
                    "border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:11px 12px;width:100%;resize:vertical;font:inherit",
                  )}
                />
              </label>
              <div style={css("display:flex;justify-content:flex-end;gap:7px")}>
                <button
                  className="om-68465076a1 om-121e9873ad"
                  onClick={v.closeXC}
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:11px 18px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Voltar")}
                </button>
                <button
                  className="om-f2f98c58d1 om-121e9873ad"
                  onClick={v.confirmXC}
                  style={css(
                    "background:#D9123F;color:#fff;border:0;border-radius:999px;font-weight:500;padding:11px 18px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Cancelar despesa")}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}
