import { css } from "../../style.ts";
import { display } from "../../components/render.ts";

export function TeacherMetrics({ v }) {
  return (
    <div
      style={css(
        "display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px",
      )}
    >
      {(v.profKpis || []).map((k, $index) => {
        return (
          <div
            key={$index}
            style={css(
              "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:16px;display:flex;flex-direction:column;gap:5px",
            )}
          >
            <div
              style={css(
                "display:flex;align-items:center;justify-content:space-between;color:#6E6668;font-size:11px",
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
            <div style={css("font-size:23px;font-weight:600")}>
              {display(k.val)}
            </div>
            <div style={css("font-size:11px;color:#6E6668")}>
              {display(k.sub)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
