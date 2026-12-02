import { useTranslation } from "react-i18next";
import { Dialog } from "./Dialog.tsx";
import { CertificatePreview } from "./CertificatePreview.tsx";

function Icon({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="cw-icon">
      {name}
    </span>
  );
}

/**
 * The certificate of a student (Turmas → turma → Certificados): preview,
 * issue, PDF, and delivery by email / WhatsApp like receipts.
 */
export function CertificateDialog({ c }: { c: Record<string, any> }) {
  const { t } = useTranslation();
  return (
    <Dialog
      eyebrow={
        c.issued ? t("Certificado Nº {{no}}", { no: c.no }) : t("Certificado")
      }
      title={c.studentName}
      subtitle={c.courseName + " · " + c.className}
      onClose={c.onClose}
      width={860}
      footer={
        <>
          {c.canIssue ? (
            <button className="cw-btn cw-btn-primary" onClick={c.onIssue}>
              <Icon name="workspace_premium" />
              {t("Emitir certificado")}
            </button>
          ) : null}
          {c.issued ? (
            <>
              <button className="cw-btn" onClick={c.onShare}>
                <Icon name="share" />
                {t("Partilhar")}
              </button>
              <button className="cw-btn cw-btn-primary" onClick={c.onPdf}>
                <Icon name="picture_as_pdf" />
                {t("Descarregar PDF")}
              </button>
            </>
          ) : null}
        </>
      }
    >
      {c.stale ? (
        <div className="cw-note cw-note-warn">
          <Icon name="warning" />
          {t(
            "As notas mudaram depois da emissão e o estudante já não está aprovado. Corrija as notas antes de enviar o certificado.",
          )}
        </div>
      ) : null}
      {!c.issued ? (
        <div className="cw-note">
          <Icon name="info" />
          {t(c.issueHint)}
        </div>
      ) : null}
      <CertificatePreview doc={c.doc} />
      {c.deliveries?.length ? (
        <div className="cw-deliveries">
          {c.deliveries.map((d) => (
            <div key={d.channel} className="cw-delivery">
              <span
                className={
                  "cw-delivery-icon" + (d.sent ? " cw-delivery-sent" : "")
                }
              >
                <Icon name={d.sent ? "check" : d.icon} />
              </span>
              <div className="cw-delivery-text">
                <strong>{t(d.label)}</strong>
                <span>{t(d.detail)}</span>
              </div>
              <button
                className="cw-btn cw-btn-sm"
                disabled={!d.canSend || d.busy}
                onClick={d.onSend}
              >
                {d.busy ? t("A enviar…") : t(d.actionLabel)}
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </Dialog>
  );
}
