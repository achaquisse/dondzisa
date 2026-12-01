import { useTranslation } from "react-i18next";
import { css } from "../style.ts";
import { WhatsAppGlyph } from "./ContactIcon.tsx";

const ICON =
  "font-family:'Material Symbols Rounded';font-size:16px;line-height:1";

/** One line under a payment dialog saying what happens to the receipt. */
export function ReceiptDeliveryNote({ text }: { text?: string }) {
  const { t } = useTranslation();
  if (!text) return null;
  return (
    <div
      data-testid="receipt-delivery-note"
      style={css(
        "display:flex;align-items:flex-start;gap:7px;font-size:11px;color:#4A4245;background:#F7F4F5;border-radius:12px;padding:9px 11px;text-wrap:pretty",
      )}
    >
      <span aria-hidden="true" style={css(ICON + ";color:#B50F35")}>
        receipt_long
      </span>
      {t(text)}
    </div>
  );
}

type Delivery = {
  channel: "email" | "whatsapp";
  icon: string;
  label: string;
  sent: boolean;
  detail: string;
  canSend: boolean;
  busy: boolean;
  actionLabel: string;
  onSend: () => void;
};

/**
 * Receipt dialog footer: whether the receipt was sent directly (email /
 * WhatsApp), the PDF, and sharing the PDF as a WhatsApp attachment.
 */
export function ReceiptActions({ rc }: { rc: Record<string, any> }) {
  const { t } = useTranslation();
  const deliveries: Delivery[] = rc.deliveries || [];
  return (
    <>
      <div
        data-testid="receipt-deliveries"
        style={css(
          "display:flex;flex-direction:column;border:1px solid #EFEAEB;border-radius:18px;padding:4px 12px",
        )}
      >
        <div
          style={css(
            "font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#B50F35;padding:8px 0 4px",
          )}
        >
          {t("Envio do recibo")}
        </div>
        {deliveries.map((d) => (
          <div
            key={d.channel}
            data-testid={"receipt-delivery-" + d.channel}
            style={css(
              "display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid #F6F2F3;font-size:12px",
            )}
          >
            <span
              aria-hidden="true"
              style={css(
                "width:28px;height:28px;border-radius:50%;display:grid;place-items:center;flex-shrink:0;background:" +
                  (d.sent ? "#E0F1E7" : "#F4F0F1") +
                  ";color:" +
                  (d.sent ? "#1E6B43" : "#8A8083"),
              )}
            >
              {d.channel === "whatsapp" ? (
                <WhatsAppGlyph fill={d.sent ? "#1E6B43" : "#8A8083"} />
              ) : (
                <span style={css(ICON)}>{d.icon}</span>
              )}
            </span>
            <div style={css("flex:1;min-width:0")}>
              <div style={css("font-weight:500")}>
                {t(d.label)}
                {d.sent ? (
                  <span
                    style={css(
                      "margin-left:6px;font-size:10px;font-weight:500;padding:1px 7px;border-radius:999px;background:#E0F1E7;color:#1E6B43",
                    )}
                  >
                    {t("Enviado")}
                  </span>
                ) : null}
              </div>
              <div
                style={css(
                  "font-size:11px;color:#6E6668;overflow-wrap:anywhere",
                )}
              >
                {t(d.detail)}
              </div>
            </div>
            {d.canSend ? (
              <button
                type="button"
                onClick={d.onSend}
                disabled={d.busy}
                style={css(
                  "border:1px solid #E7E1E2;background:#fff;color:#B50F35;border-radius:999px;height:30px;padding:0 11px;font-size:11px;font-weight:500;flex-shrink:0;cursor:" +
                    (d.busy ? "progress" : "pointer") +
                    ";opacity:" +
                    (d.busy ? ".6" : "1"),
                )}
              >
                {d.busy ? t("A enviar…") : t(d.actionLabel)}
              </button>
            ) : null}
          </div>
        ))}
      </div>
      <div style={css("display:flex;gap:7px;flex-wrap:wrap")}>
        <button
          type="button"
          data-testid="receipt-pdf"
          onClick={rc.onPdf}
          style={css(
            "flex:1;min-width:140px;background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;height:40px;padding:0 14px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s ease",
          )}
        >
          <span aria-hidden="true" style={css(ICON)}>
            picture_as_pdf
          </span>
          {t("Descarregar PDF")}
        </button>
        <button
          type="button"
          data-testid="receipt-share-whatsapp"
          onClick={rc.onShareWhatsapp}
          title={t(
            "Partilha o PDF do recibo como anexo no WhatsApp (app ou WhatsApp Web)",
          )}
          style={css(
            "flex:1;min-width:140px;background:#1E8F4E;color:#fff;border:0;border-radius:999px;height:40px;padding:0 14px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;box-shadow:0 7px 16px -7px rgba(30,143,78,.6);transition:all .2s ease",
          )}
        >
          <WhatsAppGlyph fill="#fff" />
          {t("Partilhar PDF")}
        </button>
      </div>
    </>
  );
}

/**
 * Enrolment wizard: what is paid today, pinned above the wizard's buttons on
 * every step so it is always in view.
 */
export function WizardPaymentBar({ v }: { v: Record<string, any> }) {
  const { t } = useTranslation();
  if (!v.newTotal) return null;
  return (
    <div
      data-testid="wizard-total-bar"
      aria-live="polite"
      style={css(
        "display:flex;align-items:center;gap:11px;padding:10px 21px;border-top:1px solid #F4D3DB;background:#FFF5F7;flex-shrink:0",
      )}
    >
      <span
        aria-hidden="true"
        style={css(
          ICON +
            ";width:30px;height:30px;border-radius:50%;background:#FDE1E7;color:#B50F35;display:grid;place-items:center;font-size:17px;flex-shrink:0",
        )}
      >
        payments
      </span>
      <div style={css("flex:1;min-width:0")}>
        <div style={css("font-size:11px;color:#6E6668")}>
          {t("Total a pagar hoje")}
        </div>
        <div
          style={css(
            "font-size:11px;color:#8A8083;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
          )}
        >
          {t(v.newTotalHint || "")}
        </div>
      </div>
      <div
        data-testid="wizard-total"
        style={css(
          "font-size:18px;font-weight:600;letter-spacing:-.015em;white-space:nowrap",
        )}
      >
        {v.newTotal}
      </div>
    </div>
  );
}
