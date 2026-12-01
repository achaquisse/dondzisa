import { useTranslation } from "react-i18next";
import { css } from "../../style.ts";
import { display } from "../../components/render.ts";

export function ManagerMetrics({ v }) {
  const { t: translateUi } = useTranslation();
  return (
    <div
      style={css(
        "display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px",
      )}
    >
      {(v.kpis || []).map((k, $index) => {
        return (
          <button
            key={$index}
            className="om-0f16d4730b om-b9b3a67b9c"
            onClick={k.onClick}
            title={k.hint}
            style={css(
              "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:16px;display:flex;flex-direction:column;gap:5px;cursor:pointer;text-align:left;transition:all .22s cubic-bezier(.2,.8,.2,1)",
            )}
          >
            <div
              style={css(
                "display:flex;align-items:center;justify-content:space-between;color:#6E6668;font-size:11px;width:100%",
              )}
            >
              {display(k.label)}
              <span
                style={css(
                  "font-family:'Material Symbols Rounded';font-size:18px;color:#C9BFC2",
                )}
              >
                {display(k.icon)}
              </span>
            </div>
            <div
              style={css(
                "font-size:23px;font-weight:600;letter-spacing:-.02em",
              )}
            >
              {display(k.val)}
            </div>
            <div
              style={css(
                "display:flex;align-items:center;justify-content:space-between;gap:7px;width:100%",
              )}
            >
              <span style={css("font-size:11px;color:" + (k.subFg ?? "") + "")}>
                {display(k.sub)}
              </span>
              <span
                style={css(
                  "font-family:'Material Symbols Rounded';font-size:16px;color:#B5ABAE",
                )}
              >
                {translateUi("arrow_outward")}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
