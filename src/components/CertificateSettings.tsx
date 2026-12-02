import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { CertificatePreview } from "./CertificatePreview.tsx";
import { logoDataUrl } from "./ReceiptIssuerSettings.tsx";
import { CERT_LIMITS } from "../data/certificate.ts";
import type { CertificateSettings as Settings } from "../data/certificate.ts";

function Icon({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="cw-icon">
      {name}
    </span>
  );
}

/**
 * Definições → Certificados: the layout, colour, logo and content of the
 * course certificates, with a live preview.
 */
export function CertificateSettings({ cs }: { cs: Record<string, any> }) {
  const { t } = useTranslation();
  const saved = JSON.stringify(cs.settings);
  const [form, setForm] = useState<Settings>(() => JSON.parse(saved));
  const [logoError, setLogoError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const text = useRef<HTMLTextAreaElement>(null);
  useEffect(() => setForm(JSON.parse(saved)), [saved]);
  const dirty =
    JSON.stringify({ ...form, logo: "" }) !==
    JSON.stringify({ ...JSON.parse(saved), logo: "" });
  const set = (patch: Partial<Settings>) =>
    setForm((current) => ({ ...current, ...patch }));
  const ro = !cs.canEdit;

  const insert = (token: string) => {
    const area = text.current;
    const start = area?.selectionStart ?? form.text.length;
    const end = area?.selectionEnd ?? form.text.length;
    const next = form.text.slice(0, start) + token + form.text.slice(end);
    if (next.length > CERT_LIMITS.text) return;
    set({ text: next });
    requestAnimationFrame(() => {
      area?.focus();
      area?.setSelectionRange(start + token.length, start + token.length);
    });
  };
  const pickLogo = async (picked: File | undefined) => {
    if (!picked) return;
    setLogoError("");
    try {
      cs.saveLogo(await logoDataUrl(picked));
    } catch (error) {
      setLogoError((error as Error).message);
    } finally {
      if (file.current) file.current.value = "";
    }
  };
  const field = (
    key: keyof Settings,
    label: string,
    max: number,
    placeholder = "",
  ) => (
    <label className="cs-field">
      <span>{t(label)}</span>
      <input
        className="cw-input"
        value={String(form[key] ?? "")}
        maxLength={max}
        placeholder={placeholder}
        disabled={ro}
        onChange={(event) => set({ [key]: event.target.value })}
      />
    </label>
  );

  return (
    <div className="cs-wrap" data-testid="certificate-settings">
      <div className="cw-card cs-form">
        <div>
          <div className="cs-title">{t("Modelo do certificado")}</div>
          <div className="cs-sub">
            {cs.centre} ·{" "}
            {t(
              "Emitido na turma para os estudantes aprovados com todas as notas lançadas.",
            )}
          </div>
        </div>

        <div className="cs-sec">
          <div className="cs-label">{t("Layout")}</div>
          <div className="cs-layouts">
            {cs.layouts.map((l) => (
              <button
                key={l.id}
                className={
                  "cs-layout cs-layout-" +
                  l.id +
                  (form.layout === l.id ? " cs-layout-on" : "")
                }
                aria-pressed={form.layout === l.id}
                disabled={ro}
                onClick={() => set({ layout: l.id })}
              >
                <span className="cs-layout-thumb" aria-hidden="true">
                  <i />
                  <b />
                  <em />
                </span>
                <strong>{t(l.label)}</strong>
                <small>{t(l.sub)}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="cs-sec">
          <div className="cs-label">{t("Cor")}</div>
          <div className="cs-accents">
            {cs.accents.map((colour) => (
              <button
                key={colour}
                className={
                  "cs-accent" + (form.accent === colour ? " cs-accent-on" : "")
                }
                style={{ background: colour }}
                aria-label={colour}
                aria-pressed={form.accent === colour}
                disabled={ro}
                onClick={() => set({ accent: colour })}
              />
            ))}
            <label
              className="cs-accent cs-accent-custom"
              title={t("Outra cor")}
            >
              <input
                type="color"
                value={form.accent}
                disabled={ro}
                onChange={(event) =>
                  set({ accent: event.target.value.toUpperCase() })
                }
              />
              <Icon name="palette" />
            </label>
          </div>
        </div>

        <div className="cs-sec">
          <div className="cs-label">{t("Logótipo")}</div>
          <div className="cs-logo">
            {cs.settings.logo || cs.receiptLogo ? (
              <img
                src={cs.settings.logo || cs.receiptLogo}
                alt={t("Logótipo")}
              />
            ) : (
              <span className="cw-muted">{t("Sem logótipo")}</span>
            )}
            <div className="cs-logo-text">
              <small>
                {cs.settings.logo
                  ? t("Logótipo próprio do certificado.")
                  : t("Usa o logótipo do recibo (Definições → Matrícula).")}
              </small>
              {cs.canEdit ? (
                <div className="cs-row">
                  <button
                    className="cw-btn cw-btn-sm"
                    onClick={() => file.current?.click()}
                  >
                    <Icon name="upload" />
                    {t("Carregar logótipo")}
                  </button>
                  {cs.settings.logo ? (
                    <button
                      className="cw-btn cw-btn-sm"
                      onClick={cs.removeLogo}
                    >
                      {t("Usar o do recibo")}
                    </button>
                  ) : null}
                </div>
              ) : null}
              {logoError ? (
                <small className="cs-error">{t(logoError)}</small>
              ) : null}
            </div>
            <input
              ref={file}
              type="file"
              accept="image/png,image/jpeg"
              hidden
              onChange={(event) => pickLogo(event.target.files?.[0])}
            />
          </div>
        </div>

        <div className="cs-sec">
          {field("title", "Título", CERT_LIMITS.title)}
          <label className="cs-field">
            <span>{t("Texto")}</span>
            <textarea
              ref={text}
              className="cw-input cs-textarea"
              value={form.text}
              maxLength={CERT_LIMITS.text}
              disabled={ro}
              onChange={(event) => set({ text: event.target.value })}
            />
          </label>
          {!ro ? (
            <div className="cs-tokens">
              <small>{t("Inserir:")}</small>
              {cs.placeholders.map((p) => (
                <button
                  key={p.key}
                  className="cs-token"
                  title={t(p.label)}
                  onClick={() => insert(p.key)}
                >
                  {p.key}
                </button>
              ))}
            </div>
          ) : null}
          <label className="cs-check">
            <input
              type="checkbox"
              checked={form.showGrade}
              disabled={ro}
              onChange={(event) => set({ showGrade: event.target.checked })}
            />
            {t("Destacar a nota final")}
          </label>
        </div>

        <div className="cs-sec cs-grid">
          {field(
            "signer1Name",
            "1.ª assinatura · nome",
            CERT_LIMITS.signer,
            t("ex.: Américo Chaquisse"),
          )}
          {field("signer1Role", "1.ª assinatura · cargo", CERT_LIMITS.signer)}
          {field("signer2Name", "2.ª assinatura · nome", CERT_LIMITS.signer)}
          {field("signer2Role", "2.ª assinatura · cargo", CERT_LIMITS.signer)}
        </div>
        <div className="cs-sec">
          {field(
            "footer",
            "Rodapé",
            CERT_LIMITS.footer,
            t("ex.: Alvará nº … · www…"),
          )}
        </div>

        {cs.canEdit ? (
          <div className="cs-row cs-actions">
            <button
              className="cw-btn"
              disabled={!dirty}
              onClick={() => setForm(JSON.parse(saved))}
            >
              {t("Repor")}
            </button>
            <button
              className="cw-btn cw-btn-primary"
              disabled={!dirty}
              onClick={() => cs.save(form)}
            >
              {t("Guardar modelo")}
            </button>
          </div>
        ) : (
          <div className="cw-note">
            <Icon name="lock" />
            {t("Só o Gestor principal altera o modelo do certificado.")}
          </div>
        )}
      </div>
      <div className="cs-preview">
        <div className="cs-label">{t("Pré-visualização")}</div>
        <CertificatePreview
          doc={cs.sample({ ...form, logo: cs.settings.logo })}
        />
      </div>
    </div>
  );
}
