import { useTranslation } from "react-i18next";
import type { ErrorCause } from "../data/errors.ts";

/** Why something failed, below the message that says what failed. */
export function ErrorCauseText({ cause }: { cause: ErrorCause }) {
  const { t } = useTranslation();
  return (
    <span className="error-cause">
      {cause.reason && <span>{t(cause.reason)}</span>}
      <span className="error-detail">
        {t("Detalhe técnico:")} {cause.detail}
      </span>
    </span>
  );
}
