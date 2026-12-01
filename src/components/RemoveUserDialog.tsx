import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

type RemoveUser = {
  name: string;
  email: string;
  role: string;
  centre: string;
  otherCentres: number;
  turmas: string[];
  cancel: () => void;
  confirm: () => void;
};

/** Asks before removing a user's access to the current centre. */
export function RemoveUserDialog({ rm }: { rm: RemoveUser }) {
  const { t } = useTranslation();
  const cancelRef = useRef<HTMLButtonElement>(null);
  // Focus the safe choice: Enter must not remove anyone by accident.
  useEffect(() => cancelRef.current?.focus(), []);
  return (
    <>
      <div className="confirm-scrim" onClick={rm.cancel} />
      <div className="confirm-layer">
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="remove-user-title"
          aria-describedby="remove-user-text"
          className="confirm-dialog"
        >
          <span aria-hidden="true" className="confirm-icon">
            person_remove
          </span>
          <h2 id="remove-user-title">{t("Remover utilizador do centro?")}</h2>
          <p id="remove-user-text">
            {t(
              "{{name}} deixa de ter acesso a {{centre}} como {{role}}. A conta e o histórico (auditoria, registos) mantêm-se.",
              { name: rm.name, centre: rm.centre, role: rm.role },
            )}
          </p>
          <div className="confirm-facts">
            <div>
              <span>{t("Utilizador")}</span>
              <strong>{rm.name}</strong>
              <em>{rm.email}</em>
            </div>
            <div>
              <span>{t("Outros centros")}</span>
              <strong>
                {rm.otherCentres
                  ? t("Mantém acesso a {{n}} centro(s)", { n: rm.otherCentres })
                  : t("Fica sem acesso a nenhum centro")}
              </strong>
            </div>
          </div>
          {rm.turmas.length ? (
            <div className="confirm-warning" role="note">
              <span aria-hidden="true">event_busy</span>
              <div>
                <strong>
                  {rm.turmas.length === 1
                    ? t("1 turma fica sem professor:")
                    : t("{{n}} turmas ficam sem professor:", {
                        n: rm.turmas.length,
                      })}
                </strong>{" "}
                {rm.turmas.join(", ")}.{" "}
                {t("Atribua-as em Professores e turmas.")}
              </div>
            </div>
          ) : null}
          <div className="confirm-actions">
            <button
              ref={cancelRef}
              className="confirm-cancel"
              onClick={rm.cancel}
            >
              {t("Cancelar")}
            </button>
            <button className="confirm-danger" onClick={rm.confirm}>
              {t("Remover do centro")}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
