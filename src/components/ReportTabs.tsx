import { display } from "./render.ts";
import { tabRow } from "./tabRow.ts";

/** Tabs shared by Relatórios and its Mensalidades section (/payments). */
export function ReportTabs({ v }) {
  return (
    <div ref={tabRow} role="tablist" className="report-tabs">
      {(v.repTabs || []).map((tab) => (
        <button
          key={tab.label}
          role="tab"
          aria-selected={!!tab.active}
          className={"report-tab" + (tab.active ? " report-tab-active" : "")}
          onClick={tab.onClick}
        >
          {display(tab.label)}
        </button>
      ))}
    </div>
  );
}
