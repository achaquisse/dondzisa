import { useTranslation } from "react-i18next";
import { css } from "../../style.ts";
import { display } from "../../components/render.ts";

export function ManagerOverview({ v }) {
  const { t: translateUi } = useTranslation();
  return (
    <div
      style={css(
        "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,385px),1fr));gap:18px",
      )}
    >
      <div
        style={css(
          "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:18px;display:flex;flex-direction:column;gap:14px",
        )}
      >
        <div
          style={css(
            "display:flex;align-items:center;justify-content:space-between;gap:11px;flex-wrap:wrap",
          )}
        >
          <div>
            <div style={css("font-weight:600;font-size:14px")}>
              {translateUi("Receitas vs despesas")}
            </div>
            <div style={css("font-size:11px;color:#6E6668")}>
              {translateUi("Últimos 6 meses")}
            </div>
          </div>
          <div
            style={css("display:flex;gap:12px;font-size:11px;color:#6E6668")}
          >
            <span style={css("display:flex;align-items:center;gap:5px")}>
              <span
                style={css(
                  "width:9px;height:9px;border-radius:3px;background:#E8183F",
                )}
              />
              {translateUi("Receitas")}
            </span>
            <span style={css("display:flex;align-items:center;gap:5px")}>
              <span
                style={css(
                  "width:9px;height:9px;border-radius:3px;background:#DCD2D4",
                )}
              />
              {translateUi("Despesas")}
            </span>
          </div>
        </div>
        <div
          style={css("display:flex;align-items:flex-end;gap:9px;height:184px")}
        >
          {(v.months || []).map((m, $index) => {
            return (
              <div
                key={$index}
                style={css(
                  "flex:1;display:flex;flex-direction:column;align-items:center;gap:7px;height:100%",
                )}
              >
                <div
                  style={css(
                    "flex:1;width:100%;display:flex;align-items:flex-end;justify-content:center;gap:4px",
                  )}
                >
                  <div
                    title={m.incL}
                    style={css(
                      "width:42%;max-width:21px;height:" +
                        (m.hInc ?? "") +
                        ";background:#E8183F;border-radius:5px 5px 2px 2px",
                    )}
                  />
                  <div
                    title={m.expL}
                    style={css(
                      "width:42%;max-width:21px;height:" +
                        (m.hExp ?? "") +
                        ";background:#DCD2D4;border-radius:5px 5px 2px 2px",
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
          "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:18px;display:flex;flex-direction:column;gap:11px",
        )}
      >
        <div
          style={css(
            "display:flex;align-items:center;justify-content:space-between",
          )}
        >
          <div>
            <div style={css("font-weight:600;font-size:14px")}>
              {translateUi("Aulas de hoje")}
            </div>
            <div style={css("font-size:11px;color:#6E6668")}>
              {new Intl.DateTimeFormat("pt-PT", { weekday: "long" })
                .format(new Date())
                .replace(/^./, (char) => char.toUpperCase())}{" "}
              · {v.today?.length ?? 0}{" "}
              {translateUi((v.today?.length ?? 0) === 1 ? "turma" : "turmas")}
            </div>
          </div>
          <a
            href="#"
            onClick={v.goAttendance}
            style={css("font-size:11px;font-weight:500")}
          >
            {translateUi("Presenças")}
          </a>
        </div>
        {(v.today || []).map((c, $index) => {
          return (
            <button
              key={$index}
              className="om-81b864554d"
              onClick={c.onClick}
              style={css(
                "display:flex;align-items:center;gap:12px;padding:9px 11px;border:1px solid #F1ECED;border-radius:16px;background:#fff;cursor:pointer;text-align:left",
              )}
            >
              <div style={css("width:47px;font-weight:600;font-size:13px")}>
                {display(c.start)}
              </div>
              <div style={css("flex:1;min-width:0")}>
                <div
                  style={css(
                    "font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                  )}
                >
                  {display(c.name)}
                </div>
                <div style={css("font-size:11px;color:#6E6668")}>
                  {display(c.prof)}
                  {" " + translateUi("·") + " "}
                  {display(c.room)}
                </div>
              </div>
              <span
                style={css(
                  "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                    (c.stBg ?? "") +
                    ";color:" +
                    (c.stFg ?? "") +
                    ";white-space:nowrap",
                )}
              >
                {display(c.st)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
