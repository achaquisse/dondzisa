import { useTranslation } from "react-i18next";
import { certificatePlaceDate, certificateText } from "../data/certificate.ts";
import type { CertificateDocument } from "../data/certificate.ts";
import { gradeLabel } from "../data/assessment.ts";

/**
 * The certificate as the PDF draws it (A4 landscape), scaled to its
 * container: the dialog of a student's certificate and the settings page.
 */
export function CertificatePreview({ doc }: { doc: CertificateDocument }) {
  const { t } = useTranslation();
  const s = doc.settings;
  const logo = s.logo || doc.centre.logo || "";
  const signers = [
    [s.signer1Name, s.signer1Role],
    [s.signer2Name, s.signer2Role],
  ].filter(([name, role]) => name.trim() || role.trim());
  return (
    <div
      className={"cert-sheet cert-" + s.layout}
      style={{ ["--cert-accent" as string]: s.accent }}
      role="img"
      aria-label={t("Pré-visualização do certificado")}
    >
      {s.layout === "moderno" ? (
        <div className="cert-band">
          {logo ? (
            <span className="cert-band-logo">
              <img src={logo} alt="" />
            </span>
          ) : null}
          <span className="cert-band-name">{doc.centre.name}</span>
          <span className="cert-band-no">Nº {doc.number}</span>
        </div>
      ) : (
        <div className="cert-top">
          {logo ? <img className="cert-logo" src={logo} alt="" /> : null}
          <div className="cert-centre">{doc.centre.name}</div>
        </div>
      )}
      <div className="cert-main">
        <div className="cert-title">{s.title}</div>
        <div className="cert-rule" />
        <div className="cert-name">{doc.student.name}</div>
        <p className="cert-text">{certificateText(doc)}</p>
        {s.showGrade && doc.grade !== null ? (
          <div className="cert-grade">
            {gradeLabel(doc.grade)} {t("valores")}
          </div>
        ) : null}
        <div className="cert-place">{certificatePlaceDate(doc)}</div>
      </div>
      {signers.length ? (
        <div className="cert-signers">
          {signers.map(([name, role], i) => (
            <div key={i} className="cert-signer">
              <div className="cert-signer-line" />
              {name.trim() ? <strong>{name}</strong> : null}
              {role.trim() ? <span>{role}</span> : null}
            </div>
          ))}
        </div>
      ) : null}
      <div className="cert-foot">
        {[
          s.layout === "moderno" ? "" : "Certificado Nº " + doc.number,
          s.footer,
        ]
          .filter(Boolean)
          .join("  ·  ")}
      </div>
    </div>
  );
}
