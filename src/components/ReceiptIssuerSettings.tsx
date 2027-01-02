import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { css } from "../style.ts";
import { currentYear } from "../data/today.ts";

const INPUT =
  "height:38px;border:1px solid #ECE7E8;background:#F7F4F5;border-radius:12px;padding:0 11px;width:100%;font:inherit;font-size:12px";
const LABEL =
  "display:flex;flex-direction:column;gap:4px;font-size:11px;color:#4A4245;min-width:0";
const BUTTON =
  "border:1px solid #E7E1E2;background:#fff;border-radius:999px;height:32px;padding:0 12px;font:inherit;font-size:11px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:5px";
const ICON =
  "font-family:'Material Symbols Rounded';font-size:16px;line-height:1";

const FIELDS: Array<{
  key: string;
  label: string;
  max: number;
  type?: string;
  wide?: boolean;
}> = [
  { key: "issuerName", label: "Nome da instituição", max: 120, wide: true },
  { key: "issuerAddress", label: "Endereço", max: 160, wide: true },
  { key: "issuerCity", label: "Cidade", max: 80 },
  { key: "issuerTaxId", label: "NUIT", max: 20 },
  { key: "issuerPhone", label: "Telefone", max: 20, type: "tel" },
  { key: "issuerEmail", label: "Email", max: 120, type: "email" },
  { key: "issuerFooter", label: "Rodapé do recibo", max: 240, wide: true },
];

/** Largest logo kept (pixels); larger images are scaled down. */
const LOGO_WIDTH = 360;
const LOGO_HEIGHT = 180;
const MAX_LOGO_FILE = 5 * 1024 * 1024;
const MAX_LOGO_DATA = 300_000;

/** Reads an image file and returns it scaled down, as a PNG or JPEG data URL. */
export async function logoDataUrl(file: File): Promise<string> {
  if (!/^image\/(png|jpeg)$/.test(file.type))
    throw new Error("Use uma imagem PNG ou JPEG");
  if (file.size > MAX_LOGO_FILE)
    throw new Error("A imagem é demasiado grande (máximo 5 MB)");
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Não foi possível ler a imagem"));
      img.src = url;
    });
    const scale = Math.min(
      1,
      LOGO_WIDTH / image.naturalWidth,
      LOGO_HEIGHT / image.naturalHeight,
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas
      .getContext("2d")!
      .drawImage(image, 0, 0, canvas.width, canvas.height);
    // PNG keeps transparency; photos are smaller as JPEG.
    const data =
      file.type === "image/png"
        ? canvas.toDataURL("image/png")
        : canvas.toDataURL("image/jpeg", 0.9);
    if (data.length > MAX_LOGO_DATA)
      throw new Error(
        "O logótipo é demasiado detalhado · use uma imagem mais simples",
      );
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Definições → Matrícula: what payment receipts show about the centre
 * (name, address, NUIT, contacts, footer and logo). Empty fields use the
 * centre's own data.
 */
export function ReceiptIssuerSettings({ ri }: { ri: Record<string, any> }) {
  const { t } = useTranslation();
  const [form, setForm] = useState<Record<string, string>>(ri.values);
  const [logoError, setLogoError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const saved = JSON.stringify(ri.values);
  useEffect(() => setForm(JSON.parse(saved)), [saved]);
  const dirty = JSON.stringify(form) !== saved;
  const value = (key: string) =>
    (form[key] || "").trim() || ri.defaults[key] || "";
  const lines = [
    [value("issuerAddress"), value("issuerCity")].filter(Boolean).join(" · "),
    [value("issuerPhone"), value("issuerEmail")].filter(Boolean).join(" · "),
    value("issuerTaxId") ? "NUIT " + value("issuerTaxId") : "",
  ].filter(Boolean);
  const pickLogo = async (picked: File | undefined) => {
    if (!picked) return;
    setLogoError("");
    try {
      ri.saveLogo(await logoDataUrl(picked));
    } catch (error) {
      setLogoError((error as Error).message);
    } finally {
      if (file.current) file.current.value = "";
    }
  };
  return (
    <div
      data-testid="receipt-issuer-settings"
      style={css(
        "background:#fff;border:1px solid #ECE7E8;border-radius:21px;padding:18px;display:flex;flex-direction:column;gap:12px;max-width:665px",
      )}
    >
      <div>
        <div style={css("font-size:14px;font-weight:600")}>
          {t("Dados do recibo")}
        </div>
        <div style={css("font-size:11px;color:#6E6668;text-wrap:pretty")}>
          {ri.centre}
          {" · "}
          {t(
            "O que o recibo em PDF mostra sobre a instituição. Os campos vazios usam os dados do centro.",
          )}
        </div>
      </div>

      {/* Preview of the receipt header. */}
      <div
        aria-label={t("Pré-visualização do cabeçalho do recibo")}
        style={css(
          "display:flex;gap:12px;align-items:center;padding:14px;border-radius:14px;background:#FBF9F9;border:1px solid #F1ECED;border-top:4px solid #D9123F",
        )}
      >
        {ri.logo ? (
          <img
            src={ri.logo}
            alt={t("Logótipo")}
            data-testid="receipt-logo-preview"
            style={css(
              "max-width:96px;max-height:52px;object-fit:contain;flex-shrink:0",
            )}
          />
        ) : null}
        <div style={css("flex:1;min-width:0")}>
          <div style={css("font-size:14px;font-weight:700")}>
            {value("issuerName")}
          </div>
          {lines.map((line) => (
            <div
              key={line}
              style={css(
                "font-size:10.5px;color:#6E6668;overflow-wrap:anywhere",
              )}
            >
              {line}
            </div>
          ))}
        </div>
        <div
          style={css(
            "text-align:right;font-size:10px;font-weight:700;color:#D9123F;flex-shrink:0",
          )}
        >
          RECIBO
          <div style={css("color:#1F1A1C;font-size:12px")}>
            Nº {currentYear()}/…
          </div>
        </div>
      </div>

      <div
        style={css("display:flex;align-items:center;gap:9px;flex-wrap:wrap")}
      >
        <span
          style={css("font-size:11px;color:#4A4245;flex:1;min-width:140px")}
        >
          {t("Logótipo")}
          <span style={css("display:block;color:#8A8083")}>
            {t("PNG ou JPEG · aparece no canto do recibo")}
          </span>
        </span>
        <input
          ref={file}
          type="file"
          accept="image/png,image/jpeg"
          hidden
          data-testid="receipt-logo-input"
          onChange={(e) => void pickLogo(e.target.files?.[0])}
        />
        <button
          type="button"
          disabled={!ri.canEdit}
          onClick={() => file.current?.click()}
          style={css(BUTTON)}
        >
          <span aria-hidden="true" style={css(ICON)}>
            upload
          </span>
          {ri.logo ? t("Substituir logótipo") : t("Carregar logótipo")}
        </button>
        {ri.logo ? (
          <button
            type="button"
            disabled={!ri.canEdit}
            onClick={ri.removeLogo}
            style={css(BUTTON + ";color:#B50F35")}
          >
            {t("Remover")}
          </button>
        ) : null}
      </div>
      {logoError ? (
        <div role="alert" style={css("font-size:11px;color:#B50F35")}>
          {t(logoError)}
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ri.save(form);
        }}
        style={css(
          "display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;padding-top:12px;border-top:1px solid #F1ECED",
        )}
      >
        {FIELDS.map((field) => (
          <label
            key={field.key}
            style={css(LABEL + (field.wide ? ";grid-column:1/-1" : ""))}
          >
            {t(field.label)}
            <input
              type={field.type || "text"}
              maxLength={field.max}
              disabled={!ri.canEdit}
              value={form[field.key] || ""}
              placeholder={ri.defaults[field.key] || ""}
              data-testid={"receipt-" + field.key}
              onChange={(e) =>
                setForm((current) => ({
                  ...current,
                  [field.key]: e.target.value,
                }))
              }
              style={css(INPUT)}
            />
          </label>
        ))}
        {ri.canEdit ? (
          <div
            style={css(
              "grid-column:1/-1;display:flex;justify-content:flex-end;gap:7px",
            )}
          >
            {dirty ? (
              <button
                type="button"
                onClick={() => setForm(JSON.parse(saved))}
                style={css(BUTTON)}
              >
                {t("Cancelar")}
              </button>
            ) : null}
            <button
              type="submit"
              disabled={!dirty}
              data-testid="receipt-issuer-save"
              style={css(
                "border:0;background:#D9123F;color:#fff;border-radius:999px;height:32px;padding:0 14px;font:inherit;font-size:11px;font-weight:500;cursor:pointer;opacity:" +
                  (dirty ? "1" : ".5"),
              )}
            >
              {t("Guardar dados do recibo")}
            </button>
          </div>
        ) : null}
      </form>
    </div>
  );
}
