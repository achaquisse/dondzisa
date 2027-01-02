import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { SaveQueue } from "../data/saveQueue.ts";
import { applyAppUpdate, useAppUpdateReady } from "../pwa/appUpdate.ts";

/** A new version is ready: offers to use it now instead of on the next screen. */
export function UpdateNotice({ queue }: { queue: SaveQueue }) {
  const { t } = useTranslation();
  const ready = useAppUpdateReady();
  const [busy, setBusy] = useState(false);
  if (!ready) return null;
  return (
    <div role="status" className="update-notice" data-testid="update-notice">
      <span aria-hidden="true" className="update-icon">
        upgrade
      </span>
      <span>{t("Há uma nova versão da aplicação.")}</span>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          // Changes still being saved go out first. The ones that cannot be
          // saved stay here, with their own notice (SaveStatus).
          void queue.flush().then(() => {
            if (queue.getStatus().state === "error") setBusy(false);
            else applyAppUpdate();
          });
        }}
      >
        {t("Actualizar")}
      </button>
    </div>
  );
}
