import { StudentOverlays } from "./StudentOverlays.tsx";
import { FinanceOverlays } from "./FinanceOverlays.tsx";
import { AdministrationOverlays } from "./AdministrationOverlays.tsx";
import { CommonOverlays } from "./CommonOverlays.tsx";
import { Toast } from "./Toast.tsx";

export function AppOverlays({ v }) {
  return (
    <>
      <StudentOverlays v={v} />
      <FinanceOverlays v={v} />
      <AdministrationOverlays v={v} />
      <CommonOverlays v={v} />
      <Toast v={v} />
    </>
  );
}
