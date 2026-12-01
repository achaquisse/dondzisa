import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { css } from "../style.ts";
import { WhatsAppGlyph } from "./ContactIcon.tsx";

const ICON =
  "font-family:'Material Symbols Rounded';font-size:19px;line-height:1";
const INPUT =
  "height:38px;border:1px solid #ECE7E8;background:#F7F4F5;border-radius:12px;padding:0 11px;width:100%;font:inherit;font-size:12px";
const LABEL =
  "display:flex;flex-direction:column;gap:4px;font-size:11px;color:#4A4245";

export function Switch({
  on,
  label,
  disabled,
  onClick,
  testId,
}: {
  on: boolean;
  label: string;
  disabled: boolean;
  onClick: () => void;
  testId: string;
}) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      data-testid={testId}
      disabled={disabled}
      title={disabled ? t("Apenas o Gestor principal pode alterar") : undefined}
      onClick={onClick}
      style={css(
        "position:relative;width:42px;height:25px;border-radius:999px;border:0;flex-shrink:0;transition:background .2s ease;background:" +
          (on ? "#D9123F" : "#D6CCCF") +
          ";cursor:" +
          (disabled ? "not-allowed" : "pointer") +
          ";opacity:" +
          (disabled ? ".55" : "1"),
      )}
    >
      <span
        style={css(
          "position:absolute;top:3px;left:" +
            (on ? "20px" : "3px") +
            ";width:19px;height:19px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(31,26,28,.3);transition:left .2s cubic-bezier(.2,.8,.2,1)",
        )}
      />
    </button>
  );
}

type Field = {
  key: string;
  label: string;
  placeholder: string;
  secret?: boolean;
};

const PROVIDERS: Record<
  "resend" | "twilio",
  { name: string; fields: Field[]; help: string }
> = {
  resend: {
    name: "Resend",
    fields: [
      { key: "api_key", label: "API key", placeholder: "re_…", secret: true },
    ],
    help: "Crie a API key em resend.com → API Keys (permissão de envio).",
  },
  twilio: {
    name: "Twilio",
    fields: [
      { key: "account_sid", label: "Account SID", placeholder: "AC…" },
      {
        key: "auth_token",
        label: "Auth token",
        placeholder: "••••••••",
        secret: true,
      },
    ],
    help: "Em console.twilio.com → Account info. O número remetente deve estar activo para WhatsApp.",
  },
};

/** Saves a provider's credentials; they are never read back, only a hint. */
function Credentials({
  provider,
  rds,
}: {
  provider: "resend" | "twilio";
  rds: Record<string, any>;
}) {
  const { t } = useTranslation();
  const spec = PROVIDERS[provider];
  const status = rds.creds?.[provider];
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const open = editing || (rds.creds && !status?.configured);
  const submit = async () => {
    setBusy(true);
    const ok = await rds.saveCreds(provider, values);
    setBusy(false);
    if (ok) {
      setValues({});
      setEditing(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    await rds.saveCreds(provider, null);
    setBusy(false);
  };
  if (!rds.canEdit) return null;
  return (
    <div
      data-testid={"credentials-" + provider}
      style={css(
        "display:flex;flex-direction:column;gap:9px;padding:11px;border-radius:14px;background:#FBF9F9;border:1px solid #F1ECED",
      )}
    >
      <div
        style={css("display:flex;align-items:center;gap:8px;font-size:11px")}
      >
        <span
          aria-hidden="true"
          style={css(ICON + ";font-size:16px;color:#6E6668")}
        >
          key
        </span>
        <span style={css("flex:1;color:#4A4245")}>
          {t("Credenciais")} {spec.name}
          {" · "}
          {rds.creds === null
            ? rds.credsError
              ? t(rds.credsError)
              : t("a verificar…")
            : status?.configured
              ? t("configuradas") + " (" + status.hint + ")"
              : t("por configurar")}
        </span>
        {status?.configured && !editing ? (
          <>
            <button
              type="button"
              onClick={() => setEditing(true)}
              style={css(
                "border:0;background:transparent;color:#B50F35;font-size:11px;font-weight:500;cursor:pointer",
              )}
            >
              {t("Substituir")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={remove}
              style={css(
                "border:0;background:transparent;color:#6E6668;font-size:11px;cursor:pointer",
              )}
            >
              {t("Remover")}
            </button>
          </>
        ) : null}
      </div>
      {open ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          style={css("display:flex;flex-direction:column;gap:8px")}
        >
          <div
            style={css(
              "display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px",
            )}
          >
            {spec.fields.map((f) => (
              <label key={f.key} style={css(LABEL)}>
                {t(f.label)}
                <input
                  type={f.secret ? "password" : "text"}
                  autoComplete="off"
                  spellCheck={false}
                  data-testid={provider + "-" + f.key}
                  value={values[f.key] || ""}
                  placeholder={f.placeholder}
                  onChange={(e) =>
                    setValues((v) => ({ ...v, [f.key]: e.target.value }))
                  }
                  style={css(INPUT)}
                />
              </label>
            ))}
          </div>
          <div style={css("display:flex;align-items:center;gap:8px")}>
            <span style={css("flex:1;font-size:10.5px;color:#8A8083")}>
              {t(spec.help)}{" "}
              {t(
                "A chave fica guardada no servidor e não volta a ser mostrada.",
              )}
            </span>
            {editing ? (
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setValues({});
                }}
                style={css(
                  "border:1px solid #E7E1E2;background:#fff;border-radius:999px;height:32px;padding:0 12px;font-size:11px;cursor:pointer",
                )}
              >
                {t("Cancelar")}
              </button>
            ) : null}
            <button
              type="submit"
              disabled={
                busy || spec.fields.some((f) => !(values[f.key] || "").trim())
              }
              data-testid={provider + "-save"}
              style={css(
                "border:0;background:#D9123F;color:#fff;border-radius:999px;height:32px;padding:0 14px;font-size:11px;font-weight:500;cursor:pointer",
              )}
            >
              {busy ? t("A guardar…") : t("Guardar credenciais")}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

/** A sender field saved when it loses focus (or on Enter). */
function SenderField({
  label,
  value,
  placeholder,
  disabled,
  onSave,
  testId,
}: {
  label: string;
  value: string;
  placeholder: string;
  disabled: boolean;
  onSave: (value: string) => boolean;
  testId: string;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const commit = () => {
    if (!onSave(text)) setText(value);
  };
  return (
    <label style={css(LABEL)}>
      {t(label)}
      <input
        value={text}
        disabled={disabled}
        data-testid={testId}
        placeholder={placeholder}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        style={css(INPUT)}
      />
    </label>
  );
}

function Channel({
  rds,
  channel,
}: {
  rds: Record<string, any>;
  channel: "email" | "whatsapp";
}) {
  const { t } = useTranslation();
  const email = channel === "email";
  const on = email ? rds.email : rds.whatsapp;
  const title = email
    ? "Envio directo por email"
    : "Envio directo por WhatsApp";
  return (
    <div
      style={css(
        "display:flex;flex-direction:column;gap:10px;padding:14px 0 4px;border-top:1px solid #F1ECED",
      )}
    >
      <div style={css("display:flex;align-items:center;gap:14px")}>
        <span
          aria-hidden="true"
          style={css(
            "width:39px;height:39px;border-radius:12px;display:grid;place-items:center;flex-shrink:0;background:" +
              (email ? "#FDECEF;color:#B50F35" : "#E6F4EC;color:#1E6B43"),
          )}
        >
          {email ? (
            <span style={css(ICON)}>mail</span>
          ) : (
            <WhatsAppGlyph fill="#1E6B43" />
          )}
        </span>
        <div style={css("flex:1;min-width:0")}>
          <div style={css("font-size:12px;font-weight:600")}>{t(title)}</div>
          <div
            style={css(
              "font-size:11px;color:#6E6668;margin-top:2px;text-wrap:pretty",
            )}
          >
            {on
              ? email
                ? t(
                    "Activo · após cada pagamento o recibo em PDF é enviado ao email do estudante (via Resend).",
                  )
                : t(
                    "Activo · após cada pagamento o recibo em PDF é enviado por WhatsApp (via Twilio).",
                  )
              : t(
                  "Desactivado · o recibo pode sempre ser descarregado e partilhado manualmente.",
                )}
          </div>
        </div>
        <Switch
          on={on}
          label={t(title)}
          disabled={!rds.canEdit}
          onClick={() => rds.toggle(channel)}
          testId={"receipt-" + channel + "-toggle"}
        />
      </div>
      {rds.canEdit ? (
        <div
          style={css(
            "display:flex;flex-direction:column;gap:9px;padding-left:53px",
          )}
        >
          <div
            style={css(
              "display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px",
            )}
          >
            <SenderField
              label={email ? "Email remetente" : "Número WhatsApp remetente"}
              value={email ? rds.emailFrom : rds.whatsappFrom}
              placeholder={
                email ? "recibos@seu-dominio.co.mz" : "+258 84 000 0000"
              }
              disabled={!rds.canEdit}
              onSave={(value) => rds.saveSender(channel, value)}
              testId={"receipt-" + channel + "-from"}
            />
            {!email ? (
              <label style={css(LABEL)}>
                {t("Enviar para")}
                <select
                  value={rds.recipient}
                  data-testid="receipt-recipient"
                  onChange={(e) => rds.setRecipient(e.target.value)}
                  style={css(INPUT + ";cursor:pointer")}
                >
                  <option value="guardian">
                    {t("Encarregado (ou o estudante, se não houver)")}
                  </option>
                  <option value="student">{t("Estudante")}</option>
                  <option value="both">{t("Encarregado e estudante")}</option>
                </select>
              </label>
            ) : null}
          </div>
          <Credentials provider={email ? "resend" : "twilio"} rds={rds} />
        </div>
      ) : null}
    </div>
  );
}

/** Definições → Matrícula: how payment receipts reach students. */
export function ReceiptDeliverySettings({ rds }: { rds: Record<string, any> }) {
  const { t } = useTranslation();
  const { canEdit, loadCreds } = rds;
  useEffect(() => {
    if (canEdit) void loadCreds();
    // Loaded once when the card opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canEdit]);
  return (
    <div
      data-testid="receipt-delivery-settings"
      style={css(
        "background:#fff;border:1px solid #ECE7E8;border-radius:21px;padding:18px;display:flex;flex-direction:column;gap:5px;max-width:665px",
      )}
    >
      <div style={css("font-size:14px;font-weight:600")}>{t("Recibos")}</div>
      <div style={css("font-size:11px;color:#6E6668;text-wrap:pretty")}>
        {rds.centre}
        {" · "}
        {t(
          "O pagamento é registado na plataforma; o meio de pagamento é gerido fora dela. Depois de cada pagamento é emitido um recibo em PDF.",
        )}
      </div>
      <Channel rds={rds} channel="email" />
      <Channel rds={rds} channel="whatsapp" />
    </div>
  );
}
