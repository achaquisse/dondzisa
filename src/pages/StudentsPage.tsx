import { useTranslation } from "react-i18next";
import { css } from "../style.ts";
import { display } from "../components/render.ts";
import { StudentPhoto } from "../components/StudentPhoto.tsx";
import { LIMITS } from "../data/inputRules.ts";
const DATE_INPUT =
  "height:35px;border:1px solid #1F1A1C;background:#fff;border-radius:999px;padding:0 11px;font:inherit;font-size:11px;cursor:pointer";

/** Pill-shaped native select used by the student list filters. */
function FilterSelect({
  label,
  value,
  onChange,
  border,
  maxWidth = "228px",
  children,
}: {
  label: string;
  value: string;
  onChange: (e: any) => void;
  border?: string;
  maxWidth?: string;
  children: any;
}) {
  return (
    <div style={css("position:relative")}>
      <select
        aria-label={label}
        className="om-5ec37e0eb1 om-89aa98ad1c"
        value={value}
        onChange={onChange}
        style={css(
          "appearance:none;-webkit-appearance:none;height:35px;border:1px solid " +
            (border ?? "") +
            ";background:#fff;border-radius:999px;padding:0 33px 0 14px;font-weight:500;cursor:pointer;max-width:" +
            maxWidth +
            ";box-shadow:0 1px 2px rgba(31,26,28,.04),0 7px 18px -11px rgba(31,26,28,.18);transition:all .18s ease",
        )}
      >
        {children}
      </select>
      <span
        style={css(
          "position:absolute;right:11px;top:50%;transform:translateY(-50%);pointer-events:none;font-family:'Material Symbols Rounded';font-size:18px;color:#6E6668",
        )}
      >
        expand_more
      </span>
    </div>
  );
}

export function StudentsPage({ v }) {
  const { t: translateUi } = useTranslation();
  return v.isStudents ? (
    <div
      style={css(
        "display:flex;flex-direction:column;gap:18px;animation:fadeUp .45s cubic-bezier(.2,.8,.2,1) backwards",
      )}
    >
      <div
        className="m-filters"
        style={css("display:flex;gap:7px;flex-wrap:wrap;align-items:center")}
      >
        <div
          className="m-search"
          style={css(
            "position:relative;flex:1 1 193px;min-width:175px;max-width:315px",
          )}
        >
          <span
            style={css(
              "position:absolute;left:12px;top:50%;transform:translateY(-50%);pointer-events:none;font-family:'Material Symbols Rounded';font-size:18px;color:#6E6668",
            )}
          >
            {translateUi("search")}
          </span>
          <input
            type="search"
            maxLength={LIMITS.search}
            className="om-af5a0dda1a om-bc94bb4ee8"
            value={v.q}
            onChange={v.onSearch}
            aria-label={translateUi("Pesquisar estudantes")}
            placeholder={translateUi("Pesquisar por nome, código ou BI…")}
            style={css(
              "border:1px solid #E7E1E2;border-radius:999px;height:35px;padding:0 14px 0 37px;width:100%;background:#fff;font:inherit;font-size:12px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 7px 18px -11px rgba(31,26,28,.18);transition:all .18s ease",
            )}
          />
        </div>
        <FilterSelect
          label={translateUi("Estado")}
          value={v.stuStatus}
          onChange={v.onStuStatus}
          border={v.stuStatusBd}
        >
          {(v.stuFilters || []).map((f) => (
            <option key={f.id} value={f.id}>
              {translateUi(f.label) + " (" + f.n + ")"}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect
          label={translateUi("Turma")}
          value={v.stuTurma}
          onChange={v.onStuTurma}
          border={v.stuTurmaBd}
          maxWidth="210px"
        >
          <option value="all">{translateUi("Todas as turmas")}</option>
          {(v.stuTurmaOpts || []).map((o) => (
            <option key={o.id} value={o.id}>
              {display(o.label)}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect
          label={translateUi("Ano")}
          value={v.stuYear}
          onChange={v.onStuYear}
          border={v.stuYearBd}
        >
          <option value="all">{translateUi("Todos os anos")}</option>
          {(v.stuYearOpts || []).map((o) => (
            <option key={o.id} value={o.id}>
              {display(o.label)}
            </option>
          ))}
          <option value="range">{translateUi("Intervalo de datas…")}</option>
        </FilterSelect>
        {v.stuIsRange ? (
          <div style={css("display:inline-flex;align-items:center;gap:5px")}>
            <input
              type="date"
              aria-label={translateUi("Data de início")}
              value={v.stuFrom}
              max={v.stuTo || undefined}
              onChange={v.onStuFrom}
              style={css(DATE_INPUT)}
            />
            <span style={css("color:#6E6668;font-size:11px")}>
              {translateUi("a")}
            </span>
            <input
              type="date"
              aria-label={translateUi("Data de fim")}
              value={v.stuTo}
              min={v.stuFrom || undefined}
              onChange={v.onStuTo}
              style={css(DATE_INPUT)}
            />
          </div>
        ) : null}
        {v.stuHasFilter ? (
          <button
            className="om-211d6e80f6"
            onClick={v.clearStuFilters}
            style={css(
              "border:0;background:transparent;color:#4A4245;cursor:pointer;font-size:11px;font-weight:500;height:35px;padding:0 11px;border-radius:999px;display:inline-flex;align-items:center;gap:4px;transition:all .18s ease",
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
        <div style={css("flex:1")} />
        {v.isGestor ? (
          <button
            className="om-061bcd8bad om-121e9873ad m-action"
            onClick={v.goNew}
            style={css(
              "background:#1F1A1C;color:#fff;border:0;border-radius:999px;font-weight:500;height:35px;padding:0 16px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -9px rgba(31,26,28,.6);transition:all .2s cubic-bezier(.2,.8,.2,1)",
            )}
          >
            <span
              style={css(
                "font-family:'Material Symbols Rounded';font-size:18px",
              )}
            >
              {translateUi("person_add")}
            </span>
            {translateUi("Matricular")}
          </button>
        ) : null}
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
                "display:grid;grid-template-columns:2.4fr 2fr 1.2fr 1fr 28px;gap:11px;padding:11px 18px;font-size:11px;font-weight:600;color:#6E6668;letter-spacing:.04em;text-transform:uppercase;border-bottom:1px solid #ECE7E8;background:#FBFAFA",
              )}
            >
              <div>
                <button
                  className="om-38d359d5ab"
                  onClick={v.stuHd.name.onClick}
                  style={css(
                    "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                      (v.stuHd.name.fg ?? "") +
                      ";justify-self:start;text-align:left;transition:opacity .18s ease",
                  )}
                >
                  {display(v.stuHd.name.label)}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:13px",
                    )}
                  >
                    {display(v.stuHd.name.icon)}
                  </span>
                </button>
              </div>
              <div>
                <button
                  className="om-38d359d5ab"
                  onClick={v.stuHd.turma.onClick}
                  style={css(
                    "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                      (v.stuHd.turma.fg ?? "") +
                      ";justify-self:start;text-align:left;transition:opacity .18s ease",
                  )}
                >
                  {display(v.stuHd.turma.label)}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:13px",
                    )}
                  >
                    {display(v.stuHd.turma.icon)}
                  </span>
                </button>
              </div>
              <div>
                <button
                  className="om-38d359d5ab"
                  onClick={v.stuHd.phone.onClick}
                  style={css(
                    "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                      (v.stuHd.phone.fg ?? "") +
                      ";justify-self:start;text-align:left;transition:opacity .18s ease",
                  )}
                >
                  {display(v.stuHd.phone.label)}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:13px",
                    )}
                  >
                    {display(v.stuHd.phone.icon)}
                  </span>
                </button>
              </div>
              <div>
                <button
                  className="om-38d359d5ab"
                  onClick={v.stuHd.st.onClick}
                  style={css(
                    "display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;padding:0;cursor:pointer;font:inherit;letter-spacing:inherit;text-transform:inherit;color:" +
                      (v.stuHd.st.fg ?? "") +
                      ";justify-self:start;text-align:left;transition:opacity .18s ease",
                  )}
                >
                  {display(v.stuHd.st.label)}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:13px",
                    )}
                  >
                    {display(v.stuHd.st.icon)}
                  </span>
                </button>
              </div>
              <div />
            </div>
            {(v.studentRows || []).map((s, $index) => {
              const v31 = {
                ...v,
                s,
                $index,
              };
              return (
                <button
                  key={$index}
                  className="om-05fdbbf919 m-row m-row-student"
                  onClick={v31.s.onClick}
                  style={css(
                    "width:100%;display:grid;grid-template-columns:2.4fr 2fr 1.2fr 1fr 28px;gap:11px;align-items:center;padding:11px 18px;border:0;border-bottom:1px solid #F4F0F1;background:#fff;cursor:pointer;text-align:left",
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
                          (v31.s.avBg ?? "") +
                          ";color:" +
                          (v31.s.avFg ?? "") +
                          ";display:grid;place-items:center;font-size:11px;font-weight:600;flex-shrink:0;overflow:hidden",
                      )}
                    >
                      <StudentPhoto student={v31.s} />
                    </div>
                    <div style={css("min-width:0")}>
                      <div
                        style={css(
                          "font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                        )}
                      >
                        {display(v31.s.name)}
                      </div>
                      <div style={css("font-size:11px;color:#6E6668")}>
                        {display(v31.s.code)}
                      </div>
                    </div>
                  </div>
                  <div
                    style={css(
                      "min-width:0;display:flex;flex-direction:column;gap:4px",
                    )}
                  >
                    {v31.s.single ? (
                      <>
                        <div
                          style={css(
                            "white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                          )}
                        >
                          {display(v31.s.turma)}
                        </div>
                        <div style={css("font-size:11px;color:#6E6668")}>
                          {display(v31.s.turmaSub)}
                        </div>
                      </>
                    ) : null}
                    {v31.s.multi ? (
                      <>
                        {(v31.s.tlist || []).map((t, $index) => {
                          const v32 = {
                            ...v31,
                            t,
                            $index,
                          };
                          return (
                            <div
                              key={$index}
                              style={css(
                                "display:flex;align-items:center;gap:7px;min-width:0",
                              )}
                            >
                              <span
                                style={css(
                                  "width:5px;height:5px;border-radius:50%;background:#B5ABAE;flex-shrink:0",
                                )}
                              />
                              <span
                                style={css(
                                  "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11px",
                                )}
                              >
                                {display(v32.t.label)}
                              </span>
                            </div>
                          );
                        })}
                      </>
                    ) : null}
                  </div>
                  <div style={css("color:#3D3638")}>{display(v31.s.phone)}</div>
                  <div>
                    <span
                      style={css(
                        "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                          (v31.s.stBg ?? "") +
                          ";color:" +
                          (v31.s.stFg ?? "") +
                          "",
                      )}
                    >
                      {display(v31.s.st)}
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
          </div>
        </div>
        {v.stuPg.has ? (
          <div
            className="m-pager"
            style={css(
              "display:flex;align-items:center;gap:11px;padding:11px 14px;flex-wrap:wrap;font-size:11px;color:#6E6668",
            )}
          >
            <span>
              {translateUi("A mostrar") + " "}
              {display(v.stuPg.range)}
            </span>
            <div style={css("position:relative")}>
              <select
                value={v.stuPg.sizeV}
                onChange={v.stuPg.onSize}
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
                onClick={v.stuPg.prev}
                title={translateUi("Anterior")}
                style={css(
                  "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                    (v.stuPg.prevOp ?? "") +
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
              {(v.stuPg.pages || []).map((p, $index) => {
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
                onClick={v.stuPg.next}
                title={translateUi("Seguinte")}
                style={css(
                  "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#1F1A1C;flex-shrink:0;transition:all .15s ease;opacity:" +
                    (v.stuPg.nextOp ?? "") +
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
