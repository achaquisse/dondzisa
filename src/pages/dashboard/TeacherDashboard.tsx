import { useTranslation } from "react-i18next";
import { css } from "../../style.ts";
import { TeacherMetrics } from "./TeacherMetrics.tsx";
import { TeacherWork } from "./TeacherWork.tsx";

export function TeacherDashboard({ v }) {
  const { t: translateUi } = useTranslation();
  return (
    <div
      style={css(
        "display:flex;flex-direction:column;gap:18px;animation:fadeUp .45s cubic-bezier(.2,.8,.2,1) backwards",
      )}
    >
      <div
        style={css(
          "display:flex;gap:11px;align-items:center;padding:12px 14px;background:#E8EFFB;color:#1D4489;border-radius:11px;font-size:11px",
        )}
      >
        <span
          style={css("font-family:'Material Symbols Rounded';font-size:18px")}
        >
          {translateUi("lock_person")}
        </span>
        {translateUi(
          "Acesso de professor: vê apenas as turmas Inglês 1º Nível · 07:00 e Inglês 2º Nível · 09:20. Sem acesso a finanças.",
        )}
      </div>
      <TeacherMetrics v={v} />
      <TeacherWork v={v} />
    </div>
  );
}
