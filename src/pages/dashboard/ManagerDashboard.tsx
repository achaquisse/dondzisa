import { css } from "../../style.ts";
import { ManagerMetrics } from "./ManagerMetrics.tsx";
import { ManagerOverview } from "./ManagerOverview.tsx";
import { ManagerActivity } from "./ManagerActivity.tsx";

export function ManagerDashboard({ v }) {
  return (
    <div
      style={css(
        "display:flex;flex-direction:column;gap:18px;animation:fadeUp .45s cubic-bezier(.2,.8,.2,1) backwards",
      )}
    >
      <ManagerMetrics v={v} />
      <ManagerOverview v={v} />
      <ManagerActivity v={v} />
    </div>
  );
}
