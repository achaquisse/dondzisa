import { useTranslation } from "react-i18next";
import { css } from "../style.ts";
import { display } from "./render.ts";

/**
 * A class offered for enrolment: name and time, days and teacher, period
 * (start – end), price and occupancy (enrolled / capacity with a bar).
 */
export function ClassOptionCard({ t }) {
  const { t: translateUi } = useTranslation();
  const icon = (name: string) => (
    <span
      aria-hidden="true"
      style={css(
        "font-family:'Material Symbols Rounded';font-size:13px;line-height:1;color:#8A8083",
      )}
    >
      {name}
    </span>
  );
  return (
    <button
      type="button"
      className="om-a9621c5dfb om-121e9873ad"
      onClick={t.onClick}
      aria-pressed={t.bd === "#D9123F"}
      aria-disabled={t.full}
      data-testid={"class-option-" + t.id}
      style={css(
        "border:1.5px solid " +
          (t.bd ?? "") +
          ";background:" +
          (t.bg ?? "") +
          ";border-radius:16px;padding:12px;text-align:left;display:flex;flex-direction:column;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1);cursor:" +
          (t.full ? "not-allowed" : "pointer") +
          (t.full ? ";opacity:.7" : ""),
      )}
    >
      <div
        style={css(
          "display:flex;justify-content:space-between;gap:7px;align-items:baseline",
        )}
      >
        <span style={css("font-weight:500")}>
          {display(t.name)}
          {" " + translateUi("·") + " "}
          {display(t.start5)}
        </span>
        <span style={css("font-size:11px;color:#6E6668;white-space:nowrap")}>
          {display(t.price)}
        </span>
      </div>
      <div style={css("font-size:11px;color:#6E6668")}>
        {display(t.days)}
        {" " + translateUi("·") + " "}
        {display(t.prof)}
      </div>
      <div
        style={css(
          "display:flex;align-items:center;gap:4px;font-size:11px;color:#4A4245",
        )}
      >
        {icon("date_range")}
        {display(t.period)}
      </div>
      <div style={css("display:flex;flex-direction:column;gap:4px")}>
        <div
          style={css(
            "display:flex;justify-content:space-between;gap:7px;font-size:11px",
          )}
        >
          <span
            style={css(
              "display:inline-flex;align-items:center;gap:4px;color:#4A4245",
            )}
          >
            {icon("group")}
            {display(t.enrolled)}
          </span>
          <span
            style={css(
              "font-weight:500;color:" + (t.full ? "#B50F35" : "#6E6668"),
            )}
          >
            {display(t.free)}
          </span>
        </div>
        <div
          aria-hidden="true"
          style={css(
            "height:4px;border-radius:4px;background:#F1ECED;overflow:hidden",
          )}
        >
          <div
            style={css(
              "height:100%;border-radius:4px;width:" +
                t.fillPct +
                ";background:" +
                t.fillBg,
            )}
          />
        </div>
      </div>
    </button>
  );
}
