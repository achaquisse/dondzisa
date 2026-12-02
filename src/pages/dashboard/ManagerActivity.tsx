import { useTranslation } from "react-i18next";
import { css } from "../../style.ts";
import { display } from "../../components/render.ts";
import { StudentPhoto } from "../../components/StudentPhoto.tsx";

export function ManagerActivity({ v }) {
  const { t: translateUi } = useTranslation();
  return (
    <div
      style={css(
        "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:18px",
      )}
    >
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
          <div style={css("font-weight:600;font-size:14px")}>
            {translateUi("Mensalidades em atraso")}
          </div>
          <a
            href="#"
            onClick={v.goPayments}
            style={css("font-size:11px;font-weight:500")}
          >
            {translateUi("Ver todas")}
          </a>
        </div>
        {(v.overdue || []).map((o, $index) => {
          return (
            <button
              key={$index}
              className="om-d049dfa5a1 om-4d534fa175"
              onClick={o.onClick}
              style={css(
                "width:100%;display:flex;align-items:center;gap:11px;padding:7px 9px;margin:0 -9px;width:calc(100% + 18px);border:0;border-radius:12px;background:transparent;cursor:pointer;text-align:left;transition:all .18s ease",
              )}
            >
              <div
                style={css(
                  "width:30px;height:30px;border-radius:50%;background:" +
                    (o.avBg ?? "") +
                    ";color:" +
                    (o.avFg ?? "") +
                    ";display:grid;place-items:center;font-size:11px;font-weight:600;flex-shrink:0;overflow:hidden",
                )}
              >
                <StudentPhoto student={o} />
              </div>
              <div style={css("flex:1;min-width:0")}>
                <div
                  style={css(
                    "font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                  )}
                >
                  {display(o.name)}
                </div>
                <div style={css("font-size:11px;color:#8A4B00")}>
                  {display(o.months)}
                </div>
              </div>
              <div style={css("font-weight:600;white-space:nowrap")}>
                {display(o.amt)}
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
      <div
        style={css(
          "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:18px;display:flex;flex-direction:column;gap:11px",
        )}
      >
        <div style={css("font-weight:600;font-size:14px")}>
          {translateUi("Últimos pagamentos")}
        </div>
        {(v.recentPay || []).map((p, $index) => {
          return (
            <button
              key={$index}
              className="om-d049dfa5a1 om-4d534fa175"
              onClick={p.onClick}
              style={css(
                "width:100%;display:flex;align-items:center;gap:11px;padding:7px 9px;margin:0 -9px;width:calc(100% + 18px);border:0;border-radius:12px;background:transparent;cursor:pointer;text-align:left;transition:all .18s ease",
              )}
            >
              <div
                style={css(
                  "width:30px;height:30px;border-radius:50%;background:#EEF6F1;color:#1E6B43;display:grid;place-items:center;flex-shrink:0",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:16px;line-height:1",
                  )}
                >
                  {translateUi("receipt_long")}
                </span>
              </div>
              <div style={css("flex:1;min-width:0")}>
                <div
                  style={css(
                    "font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                  )}
                >
                  {display(p.name)}
                </div>
                <div style={css("font-size:11px;color:#6E6668")}>
                  {display(p.when)}
                  {" " + translateUi("·") + " "}
                  {display(p.method)}
                </div>
              </div>
              <div
                style={css("font-weight:600;color:#1E6B43;white-space:nowrap")}
              >
                {translateUi("+")}
                {display(p.amt)}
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
      <div style={css("display:flex;flex-direction:column;gap:18px")}>
        <div
          style={css(
            "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:18px;display:flex;flex-direction:column;gap:11px",
          )}
        >
          <div style={css("font-weight:600;font-size:14px")}>
            {translateUi("Aniversários")}
          </div>
          {(v.birthdays || []).map((b, $index) => {
            return (
              <div
                key={$index}
                style={css("display:flex;align-items:center;gap:11px")}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:18px;color:#D9123F",
                  )}
                >
                  {translateUi("cake")}
                </span>
                <div style={css("flex:1")}>
                  <div style={css("font-weight:500")}>{display(b.name)}</div>
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {display(b.when)}
                    {" " + translateUi("· faz") + " "}
                    {display(b.age)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
