import { useTranslation } from "react-i18next";
import { css } from "../style.ts";
import { display } from "../components/render.ts";
import { StudentPhoto } from "../components/StudentPhoto.tsx";
import { ClassPage } from "./ClassPage.tsx";
import { tabRow } from "../components/tabRow.ts";
export function CoursesPage({ v }) {
  const { t: translateUi } = useTranslation();
  return v.isClassPage ? (
    <ClassPage v={v} />
  ) : v.isCourseDetail ? (
    <div
      style={css(
        "display:flex;flex-direction:column;gap:18px;animation:fadeUp .45s cubic-bezier(.2,.8,.2,1) backwards",
      )}
    >
      <div>
        <button
          className="om-5aa0d55904"
          onClick={v.backCourses}
          style={css(
            "border:0;background:transparent;color:#4A4245;cursor:pointer;font:inherit;font-size:12px;font-weight:500;height:35px;padding:0 12px 0 7px;border-radius:999px;display:inline-flex;align-items:center;gap:5px;transition:all .18s ease",
          )}
        >
          <span
            style={css("font-family:'Material Symbols Rounded';font-size:18px")}
          >
            {translateUi("arrow_back")}
          </span>
          {translateUi("Todos os cursos")}
        </button>
      </div>
      <div
        style={css(
          "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:21px;display:flex;flex-direction:column;gap:18px",
        )}
      >
        <div
          style={css(
            "display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap",
          )}
        >
          <div
            style={css(
              "width:49px;height:49px;border-radius:14px;background:#FDECEF;display:grid;place-items:center;flex-shrink:0",
            )}
          >
            <span
              style={css(
                "font-family:'Material Symbols Rounded';font-size:25px;color:#D9123F",
              )}
            >
              {display(v.cd.icon)}
            </span>
          </div>
          <div
            style={css(
              "flex:1;min-width:175px;display:flex;flex-direction:column;gap:4px",
            )}
          >
            <div
              style={css(
                "font-size:21px;font-weight:600;letter-spacing:-.02em",
              )}
            >
              {display(v.cd.name)}
            </div>
            <div style={css("font-size:12px;color:#6E6668;text-wrap:pretty")}>
              {display(v.cd.levels)}
            </div>
          </div>
        </div>
        <div
          className="m-kpis"
          style={css(
            "display:grid;grid-template-columns:repeat(auto-fit,minmax(123px,1fr));gap:11px",
          )}
        >
          {(v.cdStats || []).map((k, $index) => {
            return (
              <div
                key={$index}
                style={css(
                  "background:#FBF8F8;border-radius:14px;padding:11px 12px;display:flex;flex-direction:column;gap:2px",
                )}
              >
                <div style={css("font-size:11px;color:#6E6668")}>
                  {display(k.label)}
                </div>
                <div style={css("font-size:15px;font-weight:600")}>
                  {display(k.val)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div
        className="m-bar"
        style={css("display:flex;align-items:center;gap:11px;flex-wrap:wrap")}
      >
        <div
          ref={tabRow}
          className="m-seg"
          style={css(
            "display:inline-flex;gap:4px;padding:4px;background:#F1ECED;border-radius:999px",
          )}
        >
          {(v.cdTabs || []).map((t, $index) => {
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
                    ";border-radius:999px;height:33px;padding:0 14px;cursor:pointer;font-weight:500;display:inline-flex;align-items:center;gap:7px;transition:all .18s ease",
                )}
              >
                {display(t.label)}
                <span style={css("font-size:11px;color:#6E6668")}>
                  {display(t.n)}
                </span>
              </button>
            );
          })}
        </div>
        <div style={css("flex:1")} />
        {v.cdShowNewTurma ? (
          <button
            className="om-e485a83b03 om-121e9873ad"
            onClick={v.newTurma}
            style={css(
              "background:#FDECEF;color:#B50F35;border:0;border-radius:999px;padding:8px 12px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
            )}
          >
            <span
              style={css(
                "font-family:'Material Symbols Rounded';font-size:16px",
              )}
            >
              {translateUi("add")}
            </span>
            {translateUi("Nova turma")}
          </button>
        ) : null}
      </div>
      {v.cdIsTurmas ? (
        <div
          style={css(
            "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);overflow:hidden",
          )}
        >
          <div style={css("overflow-x:auto")}>
            <div className="m-table" style={css("min-width:718px")}>
              <div
                className="m-head"
                style={css(
                  "display:grid;grid-template-columns:2fr 1.6fr 1.3fr 1.2fr 1.4fr 28px;gap:11px;padding:11px 18px;font-size:11px;font-weight:600;color:#6E6668;letter-spacing:.04em;text-transform:uppercase;background:#FBFAFA;border-bottom:1px solid #ECE7E8",
                )}
              >
                <div>
                  <button
                    className="om-38d359d5ab"
                    onClick={v.cdtHd.name.onClick}
                    style={css(
                      "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                        (v.cdtHd.name.fg ?? "") +
                        ";justify-self:start;text-align:left;transition:opacity .18s ease",
                    )}
                  >
                    {display(v.cdtHd.name.label)}
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:13px",
                      )}
                    >
                      {display(v.cdtHd.name.icon)}
                    </span>
                  </button>
                </div>
                <div>
                  <button
                    className="om-38d359d5ab"
                    onClick={v.cdtHd.time.onClick}
                    style={css(
                      "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                        (v.cdtHd.time.fg ?? "") +
                        ";justify-self:start;text-align:left;transition:opacity .18s ease",
                    )}
                  >
                    {display(v.cdtHd.time.label)}
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:13px",
                      )}
                    >
                      {display(v.cdtHd.time.icon)}
                    </span>
                  </button>
                </div>
                <div>
                  <button
                    className="om-38d359d5ab"
                    onClick={v.cdtHd.prof.onClick}
                    style={css(
                      "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                        (v.cdtHd.prof.fg ?? "") +
                        ";justify-self:start;text-align:left;transition:opacity .18s ease",
                    )}
                  >
                    {display(v.cdtHd.prof.label)}
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:13px",
                      )}
                    >
                      {display(v.cdtHd.prof.icon)}
                    </span>
                  </button>
                </div>
                <div>
                  <button
                    className="om-38d359d5ab"
                    onClick={v.cdtHd.period.onClick}
                    style={css(
                      "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                        (v.cdtHd.period.fg ?? "") +
                        ";justify-self:start;text-align:left;transition:opacity .18s ease",
                    )}
                  >
                    {display(v.cdtHd.period.label)}
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:13px",
                      )}
                    >
                      {display(v.cdtHd.period.icon)}
                    </span>
                  </button>
                </div>
                <div>
                  <button
                    className="om-38d359d5ab"
                    onClick={v.cdtHd.occ.onClick}
                    style={css(
                      "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                        (v.cdtHd.occ.fg ?? "") +
                        ";justify-self:start;text-align:left;transition:opacity .18s ease",
                    )}
                  >
                    {display(v.cdtHd.occ.label)}
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:13px",
                      )}
                    >
                      {display(v.cdtHd.occ.icon)}
                    </span>
                  </button>
                </div>
                <div />
              </div>
              {(v.cdTurmaRows || []).map((t, $index) => {
                return (
                  <div
                    key={$index}
                    className="om-81b864554d m-row m-row-class"
                    role="button"
                    onClick={t.onClick}
                    title={translateUi("Ver alunos desta turma")}
                    style={css(
                      "opacity:" +
                        (t.op ?? "") +
                        ";width:100%;box-sizing:border-box;display:grid;grid-template-columns:2fr 1.6fr 1.3fr 1.2fr 1.4fr 28px;gap:11px;align-items:center;padding:11px 18px;border:0;border-bottom:1px solid #F4F0F1;background:#fff;cursor:pointer;text-align:left;font:inherit;color:inherit;transition:background .18s ease",
                    )}
                  >
                    <div>
                      <div style={css("font-weight:500")}>
                        {display(t.name)}
                      </div>
                      <div style={css("font-size:11px;color:#6E6668")}>
                        {display(t.room)}
                      </div>
                    </div>
                    <div>
                      <div>{display(t.time)}</div>
                      <div style={css("font-size:11px;color:#6E6668")}>
                        {display(t.days)}
                      </div>
                    </div>
                    <div>{display(t.prof)}</div>
                    <div
                      style={css(
                        "display:flex;flex-direction:column;align-items:flex-start;gap:4px",
                      )}
                    >
                      <span
                        style={css(
                          "display:inline-flex;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:600;background:" +
                            (t.stBg ?? "") +
                            ";color:" +
                            (t.stFg ?? "") +
                            "",
                        )}
                      >
                        {display(t.stL)}
                      </span>
                      <span style={css("font-size:11px;color:#6E6668")}>
                        {display(t.period)}
                      </span>
                    </div>
                    <div style={css("display:flex;align-items:center;gap:9px")}>
                      <div
                        style={css(
                          "flex:1;height:5px;border-radius:8px;background:#F4F0F1;overflow:hidden",
                        )}
                      >
                        <div
                          style={css(
                            "height:100%;width:" +
                              (t.pct ?? "") +
                              ";background:" +
                              (t.barBg ?? "") +
                              "",
                          )}
                        />
                      </div>
                      <span style={css("font-size:11px;width:39px")}>
                        {display(t.occ)}
                      </span>
                    </div>
                    {t.canCancel ? (
                      <button
                        className="om-17278d0c8b"
                        onClick={t.onCancel}
                        title={translateUi("Anular turma")}
                        style={css(
                          "border:0;background:transparent;color:#B50F35;width:28px;height:28px;border-radius:50%;cursor:pointer;display:grid;place-items:center;flex-shrink:0;transition:all .18s ease",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:17px",
                          )}
                        >
                          {translateUi("event_busy")}
                        </span>
                      </button>
                    ) : null}
                    {t.noCancel ? (
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:18px;color:#B5ABAE",
                        )}
                      >
                        {translateUi("chevron_right")}
                      </span>
                    ) : null}
                  </div>
                );
              })}
              {v.cdNoTurmas ? (
                <div
                  style={css(
                    "padding:28px 18px;text-align:center;color:#6E6668;font-size:12px",
                  )}
                >
                  {translateUi("Este curso ainda não tem turmas.")}
                </div>
              ) : null}
            </div>
          </div>
          {v.cdtPg.has ? (
            <div
              className="m-pager"
              style={css(
                "display:flex;align-items:center;gap:11px;padding:11px 14px;flex-wrap:wrap;font-size:11px;color:#6E6668",
              )}
            >
              <span>
                {translateUi("A mostrar") + " "}
                {display(v.cdtPg.range)}
              </span>
              <div style={css("position:relative")}>
                <select
                  value={v.cdtPg.sizeV}
                  onChange={v.cdtPg.onSize}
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
                  onClick={v.cdtPg.prev}
                  title={translateUi("Anterior")}
                  style={css(
                    "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                      (v.cdtPg.prevOp ?? "") +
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
                {(v.cdtPg.pages || []).map((p, $index) => {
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
                  onClick={v.cdtPg.next}
                  title={translateUi("Seguinte")}
                  style={css(
                    "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                      (v.cdtPg.nextOp ?? "") +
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
      {v.cdIsTestes ? (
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
                {translateUi("Plano de avaliação")}
              </div>
              <div style={css("font-size:11px;color:#6E6668")}>
                {display(v.cdTestSub)}
              </div>
            </div>
            {v.cdCanEditPlan ? (
              <button className="course-settings-link" onClick={v.openTEdit}>
                {translateUi("Configurar avaliações")}
                <span aria-hidden="true">{translateUi("arrow_forward")}</span>
              </button>
            ) : null}
          </div>
          <div style={css("overflow-x:auto")}>
            <div className="m-table" style={css("min-width:490px")}>
              <div
                className="m-head-plain"
                style={css(
                  "display:grid;grid-template-columns:2fr 1fr 2fr;gap:11px;padding:11px 18px;font-size:11px;font-weight:600;color:#6E6668;letter-spacing:.04em;text-transform:uppercase;background:#FBFAFA;border-bottom:1px solid #ECE7E8",
                )}
              >
                <div>{translateUi("Tipo de avaliação")}</div>
                <div>{translateUi("Quantidade")}</div>
                <div>{translateUi("Na nota final")}</div>
              </div>
              {(v.cdTestRows || []).map((t, $index) => {
                return (
                  <div
                    key={$index}
                    className="m-row m-row-test"
                    style={css(
                      "display:grid;grid-template-columns:2fr 1fr 2fr;gap:11px;align-items:center;padding:12px 18px;border-bottom:1px solid #F4F0F1",
                    )}
                  >
                    <div style={css("font-weight:500")}>{display(t.type)}</div>
                    <div data-m-label={translateUi("Quantidade")}>
                      {display(t.qty)}
                    </div>
                    <div
                      style={css("display:flex;align-items:center;gap:11px")}
                    >
                      <div
                        style={css(
                          "flex:1;height:5px;border-radius:8px;background:#F4F0F1;overflow:hidden",
                        )}
                      >
                        <div
                          style={css(
                            "height:100%;width:" +
                              (t.pct ?? "") +
                              ";background:#D9123F",
                          )}
                        />
                      </div>
                      <div style={css("width:96px")}>
                        <div style={css("font-weight:600")}>
                          {display(t.peso)}
                        </div>
                        <div style={css("font-size:11px;color:#6E6668")}>
                          {display(t.each)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              {v.cdNoTests ? (
                <div
                  style={css(
                    "padding:28px 18px;text-align:center;color:#6E6668;font-size:12px",
                  )}
                >
                  {translateUi("Ainda sem avaliações configuradas.")}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
      {v.cdIsAlunos ? (
        <>
          <div
            ref={tabRow}
            className="m-chips"
            style={css("display:flex;gap:7px;flex-wrap:wrap")}
          >
            {(v.cdTurmaChips || []).map((f, $index) => {
              return (
                <button
                  key={$index}
                  className="om-0882f375f4 om-121e9873ad"
                  onClick={f.onClick}
                  aria-pressed={f.on}
                  style={css(
                    "border:1px solid " +
                      (f.bd ?? "") +
                      ";background:" +
                      (f.bg ?? "") +
                      ";color:" +
                      (f.fg ?? "") +
                      ";border-radius:87px;padding:6px 12px;cursor:pointer;font-weight:500;display:inline-flex;align-items:center;gap:5px;transition:all .18s ease",
                  )}
                >
                  {display(f.label)}
                  <span style={css("font-size:11px;opacity:.7")}>
                    {display(f.n)}
                  </span>
                </button>
              );
            })}
          </div>
          <div
            style={css(
              "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);overflow:hidden",
            )}
          >
            <div style={css("overflow-x:auto")}>
              <div className="m-table" style={css("min-width:630px")}>
                <div
                  className="m-head"
                  style={css(
                    "display:grid;grid-template-columns:2.4fr 2fr 1.2fr 1fr 28px;gap:11px;padding:11px 18px;font-size:11px;font-weight:600;color:#6E6668;letter-spacing:.04em;text-transform:uppercase;background:#FBFAFA;border-bottom:1px solid #ECE7E8",
                  )}
                >
                  <div>
                    <button
                      className="om-38d359d5ab"
                      onClick={v.cdsHd.name.onClick}
                      style={css(
                        "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                          (v.cdsHd.name.fg ?? "") +
                          ";justify-self:start;text-align:left;transition:opacity .18s ease",
                      )}
                    >
                      {display(v.cdsHd.name.label)}
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:13px",
                        )}
                      >
                        {display(v.cdsHd.name.icon)}
                      </span>
                    </button>
                  </div>
                  <div>
                    <button
                      className="om-38d359d5ab"
                      onClick={v.cdsHd.turma.onClick}
                      style={css(
                        "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                          (v.cdsHd.turma.fg ?? "") +
                          ";justify-self:start;text-align:left;transition:opacity .18s ease",
                      )}
                    >
                      {display(v.cdsHd.turma.label)}
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:13px",
                        )}
                      >
                        {display(v.cdsHd.turma.icon)}
                      </span>
                    </button>
                  </div>
                  <div>
                    <button
                      className="om-38d359d5ab"
                      onClick={v.cdsHd.phone.onClick}
                      style={css(
                        "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                          (v.cdsHd.phone.fg ?? "") +
                          ";justify-self:start;text-align:left;transition:opacity .18s ease",
                      )}
                    >
                      {display(v.cdsHd.phone.label)}
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:13px",
                        )}
                      >
                        {display(v.cdsHd.phone.icon)}
                      </span>
                    </button>
                  </div>
                  <div>
                    <button
                      className="om-38d359d5ab"
                      onClick={v.cdsHd.st.onClick}
                      style={css(
                        "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                          (v.cdsHd.st.fg ?? "") +
                          ";justify-self:start;text-align:left;transition:opacity .18s ease",
                      )}
                    >
                      {display(v.cdsHd.st.label)}
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:13px",
                        )}
                      >
                        {display(v.cdsHd.st.icon)}
                      </span>
                    </button>
                  </div>
                  <div />
                </div>
                {(v.cdStuRows || []).map((s, $index) => {
                  return (
                    <button
                      key={$index}
                      className="om-81b864554d m-row m-row-student"
                      onClick={s.onClick}
                      style={css(
                        "width:100%;display:grid;grid-template-columns:2.4fr 2fr 1.2fr 1fr 28px;gap:11px;align-items:center;padding:11px 18px;border:0;border-bottom:1px solid #F4F0F1;background:#fff;cursor:pointer;text-align:left;font:inherit;color:inherit;transition:background .18s ease",
                      )}
                    >
                      <div
                        style={css(
                          "display:flex;align-items:center;gap:11px;min-width:0",
                        )}
                      >
                        <div
                          style={css(
                            "width:32px;height:32px;border-radius:50%;background:" +
                              (s.avBg ?? "") +
                              ";color:" +
                              (s.avFg ?? "") +
                              ";display:grid;place-items:center;font-size:11px;font-weight:600;flex-shrink:0;overflow:hidden",
                          )}
                        >
                          <StudentPhoto student={s} />
                        </div>
                        <div style={css("min-width:0")}>
                          <div
                            style={css(
                              "font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                            )}
                          >
                            {display(s.name)}
                          </div>
                          <div style={css("font-size:11px;color:#6E6668")}>
                            {display(s.code)}
                          </div>
                        </div>
                      </div>
                      <div style={css("min-width:0")}>
                        <div
                          style={css(
                            "white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                          )}
                        >
                          {display(s.turma)}
                        </div>
                        <div style={css("font-size:11px;color:#6E6668")}>
                          {display(s.turmaSub)}
                        </div>
                      </div>
                      <div style={css("font-size:11px")}>
                        {display(s.phone)}
                      </div>
                      <div>
                        <span
                          style={css(
                            "display:inline-flex;padding:4px 9px;border-radius:999px;font-size:11px;font-weight:500;background:" +
                              (s.chBg ?? "") +
                              ";color:" +
                              (s.chFg ?? "") +
                              "",
                          )}
                        >
                          {display(s.chip)}
                        </span>
                      </div>
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:18px;color:#B5ABAE",
                        )}
                      >
                        {translateUi("chevron_right")}
                      </span>
                    </button>
                  );
                })}
                {v.cdNoStu ? (
                  <div
                    style={css(
                      "padding:28px 18px;text-align:center;color:#6E6668;font-size:12px",
                    )}
                  >
                    {translateUi("Sem alunos inscritos.")}
                  </div>
                ) : null}
              </div>
            </div>
            {v.cdsPg.has ? (
              <div
                className="m-pager"
                style={css(
                  "display:flex;align-items:center;gap:11px;padding:11px 14px;flex-wrap:wrap;font-size:11px;color:#6E6668",
                )}
              >
                <span>
                  {translateUi("A mostrar") + " "}
                  {display(v.cdsPg.range)}
                </span>
                <div style={css("position:relative")}>
                  <select
                    value={v.cdsPg.sizeV}
                    onChange={v.cdsPg.onSize}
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
                    onClick={v.cdsPg.prev}
                    title={translateUi("Anterior")}
                    style={css(
                      "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                        (v.cdsPg.prevOp ?? "") +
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
                  {(v.cdsPg.pages || []).map((p, $index) => {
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
                    onClick={v.cdsPg.next}
                    title={translateUi("Seguinte")}
                    style={css(
                      "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                        (v.cdsPg.nextOp ?? "") +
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
    </div>
  ) : v.isCourses ? (
    <div
      style={css(
        "display:flex;flex-direction:column;gap:18px;animation:fadeUp .45s cubic-bezier(.2,.8,.2,1) backwards",
      )}
    >
      {v.hasCourseCards ? (
        <div
          style={css(
            "display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,193px),1fr));gap:9px",
          )}
        >
          {(v.courseCards || []).map((c, $index) => (
            <button
              key={$index}
              className="course-card"
              onClick={c.onClick}
              title={c.levels}
            >
              <span aria-hidden="true" className="course-card-icon">
                {display(c.icon)}
              </span>
              <span className="course-card-text">
                <span className="course-card-name">{display(c.name)}</span>
                <span className="course-card-meta">
                  {display(c.nT)}
                  {" " + translateUi("turmas") + " · "}
                  {display(c.nS)}
                  {" " + translateUi("alunos")}
                </span>
              </span>
              <span aria-hidden="true" className="course-card-arrow">
                {translateUi("chevron_right")}
              </span>
            </button>
          ))}
        </div>
      ) : null}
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
          <div style={css("font-weight:600;font-size:14px")}>
            {display(v.turmasTitle)}
          </div>
          {v.canManageClasses ? (
            <button
              className="om-e485a83b03 om-121e9873ad"
              onClick={v.newTurma}
              style={css(
                "background:#FDECEF;color:#B50F35;border:0;border-radius:999px;padding:8px 12px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
              )}
            >
              <span
                style={css(
                  "font-family:'Material Symbols Rounded';font-size:16px",
                )}
              >
                {translateUi("add")}
              </span>
              {translateUi("Nova turma")}
            </button>
          ) : null}
        </div>
        <div
          style={css(
            "display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:11px 18px;border-bottom:1px solid #ECE7E8",
          )}
        >
          <div
            ref={tabRow}
            className="m-seg"
            style={css(
              "display:inline-flex;gap:4px;padding:4px;background:#F1ECED;border-radius:999px",
            )}
          >
            {(v.tfStatus || []).map((t, $index) => {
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
                      ";border-radius:999px;height:28px;padding:0 12px;cursor:pointer;font-weight:500;font-size:11px;display:inline-flex;align-items:center;gap:5px;transition:all .18s ease",
                  )}
                >
                  {display(t.label)}
                  <span style={css("font-size:11px;color:#8A8083")}>
                    {display(t.n)}
                  </span>
                </button>
              );
            })}
          </div>
          {v.tfOwn ? (
            <button
              type="button"
              onClick={v.tfOwn.onClick}
              aria-pressed={v.tfOwn.on}
              style={css(
                "border:1px solid " +
                  (v.tfOwn.on ? "#1F1A1C" : "#E3DCDE") +
                  ";background:" +
                  (v.tfOwn.on ? "#1F1A1C" : "#fff") +
                  ";color:" +
                  (v.tfOwn.on ? "#fff" : "#3D3538") +
                  ";border-radius:999px;height:33px;padding:0 12px;cursor:pointer;font-weight:500;font-size:11px;display:inline-flex;align-items:center;gap:5px;transition:all .18s ease",
              )}
            >
              <span
                aria-hidden="true"
                style={css(
                  "font-family:'Material Symbols Rounded';font-size:16px",
                )}
              >
                co_present
              </span>
              {translateUi("As minhas turmas")}
            </button>
          ) : null}
          <div style={css("flex:1")} />
          <div
            style={css(
              "display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:11px;color:#6E6668",
            )}
          >
            <span>{translateUi("Período de")}</span>
            <div style={css("position:relative")}>
              <select
                className="om-0be8bb7cf3"
                value={v.tfFrom}
                onChange={v.onTfFrom}
                style={css(
                  "appearance:none;-webkit-appearance:none;height:33px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 30px 0 12px;cursor:pointer;font:inherit;font-size:11px;transition:all .18s ease",
                )}
              >
                <option value="all">{translateUi("Início")}</option>
                {(v.tfYears || []).map((y, $index) => {
                  return (
                    <option key={$index} value={y}>
                      {display(y)}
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
                value={v.tfTo}
                onChange={v.onTfTo}
                style={css(
                  "appearance:none;-webkit-appearance:none;height:33px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 30px 0 12px;cursor:pointer;font:inherit;font-size:11px;transition:all .18s ease",
                )}
              >
                <option value="all">{translateUi("Hoje")}</option>
                {(v.tfYears || []).map((y, $index) => {
                  return (
                    <option key={$index} value={y}>
                      {display(y)}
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
            {v.tfHasFilter ? (
              <button
                className="om-5aa0d55904"
                onClick={v.clearTf}
                style={css(
                  "border:0;background:transparent;color:#4A4245;cursor:pointer;font:inherit;font-size:11px;font-weight:500;height:33px;padding:0 11px;border-radius:999px;display:inline-flex;align-items:center;gap:4px;transition:all .18s ease",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:16px",
                  )}
                >
                  {translateUi("close")}
                </span>
                {translateUi("Ver todas")}
              </button>
            ) : null}
          </div>
        </div>
        <div style={css("overflow-x:auto")}>
          <div className="m-table" style={css("min-width:718px")}>
            <div
              className="m-head"
              style={css(
                "display:grid;grid-template-columns:2fr 1.6fr 1.3fr 1.2fr 1.4fr;gap:11px;padding:11px 18px;font-size:11px;font-weight:600;color:#6E6668;letter-spacing:.04em;text-transform:uppercase;background:#FBFAFA;border-bottom:1px solid #ECE7E8",
              )}
            >
              <div>
                <button
                  className="om-38d359d5ab"
                  onClick={v.turHd.name.onClick}
                  style={css(
                    "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                      (v.turHd.name.fg ?? "") +
                      ";justify-self:start;text-align:left;transition:opacity .18s ease",
                  )}
                >
                  {display(v.turHd.name.label)}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:13px",
                    )}
                  >
                    {display(v.turHd.name.icon)}
                  </span>
                </button>
              </div>
              <div>
                <button
                  className="om-38d359d5ab"
                  onClick={v.turHd.time.onClick}
                  style={css(
                    "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                      (v.turHd.time.fg ?? "") +
                      ";justify-self:start;text-align:left;transition:opacity .18s ease",
                  )}
                >
                  {display(v.turHd.time.label)}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:13px",
                    )}
                  >
                    {display(v.turHd.time.icon)}
                  </span>
                </button>
              </div>
              <div>
                <button
                  className="om-38d359d5ab"
                  onClick={v.turHd.prof.onClick}
                  style={css(
                    "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                      (v.turHd.prof.fg ?? "") +
                      ";justify-self:start;text-align:left;transition:opacity .18s ease",
                  )}
                >
                  {display(v.turHd.prof.label)}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:13px",
                    )}
                  >
                    {display(v.turHd.prof.icon)}
                  </span>
                </button>
              </div>
              <div>
                <button
                  className="om-38d359d5ab"
                  onClick={v.turHd.period.onClick}
                  style={css(
                    "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                      (v.turHd.period.fg ?? "") +
                      ";justify-self:start;text-align:left;transition:opacity .18s ease",
                  )}
                >
                  {display(v.turHd.period.label)}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:13px",
                    )}
                  >
                    {display(v.turHd.period.icon)}
                  </span>
                </button>
              </div>
              <div>
                <button
                  className="om-38d359d5ab"
                  onClick={v.turHd.occ.onClick}
                  style={css(
                    "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                      (v.turHd.occ.fg ?? "") +
                      ";justify-self:start;text-align:left;transition:opacity .18s ease",
                  )}
                >
                  {display(v.turHd.occ.label)}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:13px",
                    )}
                  >
                    {display(v.turHd.occ.icon)}
                  </span>
                </button>
              </div>
            </div>
            {(v.turmaRows || []).map((t, $index) => {
              return (
                <div
                  key={$index}
                  className="om-81b864554d m-row m-row-class"
                  role="button"
                  onClick={t.onOpen}
                  style={css(
                    "display:grid;grid-template-columns:2fr 1.6fr 1.3fr 1.2fr 1.4fr;gap:11px;align-items:center;padding:11px 18px;border-bottom:1px solid #F4F0F1;opacity:" +
                      (t.op ?? "") +
                      ";cursor:pointer;transition:background .18s ease",
                  )}
                >
                  <div>
                    <div style={css("font-weight:500")}>{display(t.name)}</div>
                    <div style={css("font-size:11px;color:#6E6668")}>
                      {display(t.course)}
                      {" " + translateUi("·") + " "}
                      {display(t.room)}
                    </div>
                  </div>
                  <div>
                    <div>{display(t.time)}</div>
                    <div style={css("font-size:11px;color:#6E6668")}>
                      {display(t.days)}
                    </div>
                  </div>
                  <div>{display(t.prof)}</div>
                  <div
                    style={css(
                      "display:flex;flex-direction:column;align-items:flex-start;gap:4px",
                    )}
                  >
                    <span
                      style={css(
                        "display:inline-flex;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:600;background:" +
                          (t.stBg ?? "") +
                          ";color:" +
                          (t.stFg ?? "") +
                          "",
                      )}
                    >
                      {display(t.stL)}
                    </span>
                    <span style={css("font-size:11px;color:#6E6668")}>
                      {display(t.period)}
                    </span>
                  </div>
                  <div style={css("display:flex;align-items:center;gap:9px")}>
                    <div
                      style={css(
                        "flex:1;height:5px;border-radius:8px;background:#F4F0F1;overflow:hidden",
                      )}
                    >
                      <div
                        style={css(
                          "height:100%;width:" +
                            (t.pct ?? "") +
                            ";background:" +
                            (t.barBg ?? "") +
                            "",
                        )}
                      />
                    </div>
                    <span style={css("font-size:11px;width:39px")}>
                      {display(t.occ)}
                    </span>
                    {t.canCancel ? (
                      <button
                        className="om-17278d0c8b"
                        onClick={t.onCancel}
                        title={translateUi("Anular turma")}
                        style={css(
                          "border:0;background:transparent;color:#B50F35;width:28px;height:28px;border-radius:50%;cursor:pointer;display:grid;place-items:center;flex-shrink:0;transition:all .18s ease",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:17px",
                          )}
                        >
                          {translateUi("event_busy")}
                        </span>
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
            {v.tfEmpty ? (
              <div
                style={css(
                  "padding:28px 18px;text-align:center;color:#6E6668;font-size:12px",
                )}
              >
                {translateUi("Nenhuma turma neste período.")}
              </div>
            ) : null}
          </div>
        </div>
        {v.turPg.has ? (
          <div
            className="m-pager"
            style={css(
              "display:flex;align-items:center;gap:11px;padding:11px 14px;flex-wrap:wrap;font-size:11px;color:#6E6668",
            )}
          >
            <span>
              {translateUi("A mostrar") + " "}
              {display(v.turPg.range)}
            </span>
            <div style={css("position:relative")}>
              <select
                value={v.turPg.sizeV}
                onChange={v.turPg.onSize}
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
                onClick={v.turPg.prev}
                title={translateUi("Anterior")}
                style={css(
                  "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                    (v.turPg.prevOp ?? "") +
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
              {(v.turPg.pages || []).map((p, $index) => {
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
                onClick={v.turPg.next}
                title={translateUi("Seguinte")}
                style={css(
                  "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                    (v.turPg.nextOp ?? "") +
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
  ) : null;
}
