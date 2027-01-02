import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { BrandMark } from "./BrandLogo.tsx";
import {
  closeInstall,
  installMethod,
  installRequested,
  isSnoozed,
  openInstallDialog,
  subscribeInstall,
} from "../pwa/install.ts";

/** Lets the first screen after signing in settle before asking. */
const DELAY_MS = 2500;

/**
 * Invites a signed-in user to install the app. "Agora não" keeps it away for
 * two weeks; the user menu always offers the installation.
 */
export function InstallPrompt() {
  const { t } = useTranslation();
  const method = useSyncExternalStore(subscribeInstall, installMethod);
  const requested = useSyncExternalStore(subscribeInstall, installRequested);
  const [due, setDue] = useState(false);
  const [closed, setClosed] = useState(isSnoozed);
  useEffect(() => {
    const timer = setTimeout(() => setDue(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!method || !(requested || (due && !closed))) return null;
  const close = () => {
    setClosed(true);
    closeInstall();
  };
  return (
    <section
      className="install-card"
      aria-labelledby="install-title"
      data-testid="install-prompt"
    >
      <BrandMark size={44} />
      <div className="install-text">
        <h2 id="install-title">{t("Instale o Dondzisa neste dispositivo")}</h2>
        {method === "ios" ? (
          <ol>
            <li>
              {t("Toque em Partilhar")}{" "}
              <span aria-hidden="true" className="install-icon">
                ios_share
              </span>
            </li>
            <li>
              {t("Escolha “Adicionar ao ecrã principal”")}{" "}
              <span aria-hidden="true" className="install-icon">
                add_box
              </span>
            </li>
          </ol>
        ) : (
          <p>
            {t("Abre mais depressa, em ecrã inteiro, e actualiza-se sozinho.")}
          </p>
        )}
      </div>
      <div className="install-actions">
        <button type="button" className="install-later" onClick={close}>
          {method === "ios" ? t("Fechar") : t("Agora não")}
        </button>
        {method === "dialog" ? (
          <button
            type="button"
            className="install-now"
            onClick={() => void openInstallDialog()}
          >
            {t("Instalar")}
          </button>
        ) : null}
      </div>
    </section>
  );
}
