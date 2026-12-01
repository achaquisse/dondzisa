import { useTranslation } from "react-i18next";
import { css } from "../../style.ts";
import { display } from "../../components/render.ts";

export function TeacherWork({ v }) {
  const { t: translateUi } = useTranslation();
  return (
    <div
      style={css(
        "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,368px),1fr));gap:18px",
      )}
    >
      <div
        style={css(
          "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:18px;display:flex;flex-direction:column;gap:11px",
        )}
      >
        <div style={css("font-weight:600;font-size:14px")}>
          {translateUi("As minhas aulas de hoje")}
        </div>
        {(v.profToday || []).map((c, $index) => {
          return (
            <div
              key={$index}
              style={css(
                "display:flex;align-items:center;gap:12px;padding:12px;border:1px solid #F1ECED;border-radius:16px;flex-wrap:wrap",
              )}
            >
              <div style={css("width:47px;font-weight:600;font-size:14px")}>
                {display(c.start)}
              </div>
              <div style={css("flex:1;min-width:140px")}>
                <div style={css("font-weight:500")}>{display(c.name)}</div>
                <div style={css("font-size:11px;color:#6E6668")}>
                  {display(c.room)}
                  {" " + translateUi("·") + " "}
                  {display(c.n)}
                  {" " + translateUi("alunos")}
                </div>
              </div>
              <button
                className="om-2b6c6464b2 om-121e9873ad"
                onClick={c.onClick}
                style={css(
                  "background:#D9123F;color:#fff;border:0;border-radius:999px;padding:8px 12px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:16px",
                  )}
                >
                  {translateUi("how_to_reg")}
                </span>
                {translateUi("Marcar presenças")}
              </button>
            </div>
          );
        })}
      </div>
      <div
        style={css(
          "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:18px;display:flex;flex-direction:column;gap:11px",
        )}
      >
        <div style={css("font-weight:600;font-size:14px")}>
          {translateUi("Pendentes")}
        </div>
        {(v.profTasks || []).map((t, $index) => {
          return (
            <button
              key={$index}
              className="om-a9621c5dfb om-121e9873ad"
              onClick={t.onClick}
              style={css(
                "display:flex;align-items:center;gap:11px;padding:11px;border:0;border-radius:9px;background:#FBF8F8;cursor:pointer;text-align:left;transition:all .2s cubic-bezier(.2,.8,.2,1)",
              )}
            >
              <span
                style={css(
                  "font-family:'Material Symbols Rounded';font-size:18px;color:#D9123F",
                )}
              >
                {display(t.icon)}
              </span>
              <div style={css("flex:1")}>
                <div style={css("font-weight:500")}>{display(t.label)}</div>
                <div style={css("font-size:11px;color:#6E6668")}>
                  {display(t.sub)}
                </div>
              </div>
              <span
                style={css(
                  "font-family:'Material Symbols Rounded';font-size:18px;color:#8A8083",
                )}
              >
                {translateUi("chevron_right")}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
