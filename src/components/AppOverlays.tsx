import { StudentOverlays } from "./StudentOverlays.tsx";
import { FinanceOverlays } from "./FinanceOverlays.tsx";
import { AdministrationOverlays } from "./AdministrationOverlays.tsx";
import { CommonOverlays } from "./CommonOverlays.tsx";
import { Toast } from "./Toast.tsx";
import { AssessmentPlanDialog } from "./AssessmentPlanDialog.tsx";

export function AppOverlays({ v }) {
  return (
    <>
      <StudentOverlays v={v} />
      <FinanceOverlays v={v} />
      <AdministrationOverlays v={v} />
      <CommonOverlays v={v} />
      {v.planEditor ? (
        <AssessmentPlanDialog key={v.planEditor.course} p={v.planEditor} />
      ) : null}
      <Toast v={v} />
    </>
  );
}
