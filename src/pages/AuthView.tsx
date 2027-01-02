import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorCauseText } from "../components/ErrorCauseText.tsx";
import { googleConfig } from "../auth/googleConfig.ts";
import { renderGoogleSignInButton } from "../auth/googleIdentity.ts";
import { css } from "../style.ts";
import { Toast } from "../components/Toast.tsx";
import { display } from "../components/render.ts";
import { DeveloperCredit } from "../components/DeveloperCredit.tsx";
import { BrandLogo } from "../components/BrandLogo.tsx";

function GoogleMark({ size = 20 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      style={css("display:block;flex-shrink:0")}
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

function RealGoogleButton({ v }) {
  const { t: translateUi } = useTranslation();
  const buttonRef = useRef<HTMLDivElement>(null);
  const onCredential = useRef(v.gCompleteLogin);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  onCredential.current = v.gCompleteLogin;

  useEffect(() => {
    let active = true;
    const button = buttonRef.current;
    if (button)
      renderGoogleSignInButton(button, (credential) => {
        if (active) onCredential.current(credential);
      }).then(
        () => {
          if (active) setStatus("ready");
        },
        () => {
          if (active) setStatus("error");
        },
      );
    return () => {
      active = false;
    };
  }, []);

  return (
    <div style={css("width:100%;position:relative;min-height:44px")}>
      <div
        ref={buttonRef}
        style={css(
          "width:100%;min-height:44px;display:flex;justify-content:center;align-items:center" +
            (v.gBusy ? ";pointer-events:none;opacity:.6" : ""),
        )}
      />
      {status === "loading" ? (
        <span role="status" style={css("position:absolute;top:14px;left:11px")}>
          {translateUi("Continuar com Google")}
        </span>
      ) : null}
      {status === "error" ? (
        <div role="alert" style={css("color:#8E0F2E;font-size:11px")}>
          {translateUi("Não foi possível contactar a Google. Tente novamente.")}
        </div>
      ) : null}
    </div>
  );
}

function GoogleButton({ v, label }) {
  const { t: translateUi } = useTranslation();
  if (googleConfig.mode === "real") return <RealGoogleButton v={v} />;
  return (
    <button
      className="auth-google"
      onClick={v.gOpenLogin}
      disabled={v.gBusy}
      aria-busy={v.gBusy}
    >
      <GoogleMark size={20} />
      <span>{v.gBusy ? translateUi("A validar a sua conta…") : label}</span>
      {v.gBusy ? (
        <span aria-hidden="true" className="auth-spinner" />
      ) : (
        <span aria-hidden="true" className="auth-google-arrow">
          {translateUi("arrow_forward")}
        </span>
      )}
    </button>
  );
}

function LoginCard({ v }) {
  const { t: translateUi } = useTranslation();
  return (
    <>
      <div style={css("display:flex;flex-direction:column;gap:5px")}>
        <BrandLogo size={44} animated className="auth-card-mark" />
        <h1 className="auth-title">
          {translateUi(v.isInvitation ? "Confirmar convite" : "Iniciar sessão")}
        </h1>
        <div className="auth-subtitle">
          {translateUi(
            v.isInvitation
              ? "Inicie sessão com a conta Google convidada para confirmar o convite e aceder ao centro."
              : "Aceda a sua escola no espaço digital.",
          )}
        </div>
      </div>
      <GoogleButton v={v} label={translateUi("Continuar com Google")} />
      {v.gErr ? (
        <div
          role="alert"
          style={css(
            "display:flex;gap:9px;align-items:flex-start;padding:11px 12px;border-radius:12px;background:#FDECEF;color:#8E0F2E;font-size:11px;line-height:1.4",
          )}
        >
          <span
            style={css(
              "font-family:'Material Symbols Rounded';font-size:17px;flex-shrink:0",
            )}
          >
            {translateUi("error")}
          </span>
          <span className="auth-error-text">
            {translateUi(v.gErr)}
            {v.gErrCause ? <ErrorCauseText cause={v.gErrCause} /> : null}
          </span>
        </div>
      ) : null}
      <div className="auth-note">
        <span aria-hidden="true" className="auth-note-icon">
          {translateUi("verified_user")}
        </span>
        <span>
          {translateUi(
            "Utilize a conta Google associada ao seu centro de explicação.",
          )}
        </span>
      </div>
    </>
  );
}

function NoAccessCard({ v }) {
  const { t: translateUi } = useTranslation();
  return (
    <>
      <span
        aria-hidden="true"
        style={css(
          "width:49px;height:49px;border-radius:16px;background:#FDECEF;color:#B50F35;display:grid;place-items:center;font-family:'Material Symbols Rounded';font-size:26px",
        )}
      >
        {translateUi("domain_disabled")}
      </span>
      <div style={css("display:flex;flex-direction:column;gap:7px")}>
        <h1
          style={css(
            "margin:0;font-size:23px;font-weight:600;letter-spacing:-.025em",
          )}
        >
          {translateUi("Conta sem centro associado")}
        </h1>
        <p
          role="alert"
          style={css(
            "margin:0;font-size:13px;color:#3D3538;line-height:1.5;text-wrap:pretty",
          )}
        >
          {v.noAccessEmail
            ? translateUi(
                "A conta {{email}} não está associada a nenhum centro de explicação.",
                { email: v.noAccessEmail },
              )
            : translateUi(
                "Esta conta não está associada a nenhum centro de explicação ativo.",
              )}
        </p>
        <p
          style={css(
            "margin:0;font-size:12px;color:#6E6668;line-height:1.5;text-wrap:pretty",
          )}
        >
          {translateUi(
            "Peça ao gestor do seu centro que lhe envie um convite para este email, ou inicie sessão com outra conta Google.",
          )}
        </p>
      </div>
      <GoogleButton v={v} label={translateUi("Usar outra conta Google")} />
      <button
        className="om-5aa0d55904"
        onClick={v.goLogin}
        style={css(
          "border:0;background:transparent;color:#4A4245;cursor:pointer;font:inherit;font-size:12px;font-weight:500;height:32px;padding:0 9px 0 4px;border-radius:999px;display:inline-flex;align-items:center;gap:4px;align-self:center",
        )}
      >
        <span
          style={css("font-family:'Material Symbols Rounded';font-size:18px")}
        >
          {translateUi("arrow_back")}
        </span>
        {translateUi("Voltar ao início de sessão")}
      </button>
    </>
  );
}

function MockGooglePicker({ v }) {
  const { t: translateUi } = useTranslation();
  return (
    <>
      <div
        onClick={v.closeG}
        style={css(
          "position:fixed;inset:0;z-index:80;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
        )}
      />
      <div
        className="sheet-layer"
        style={css(
          "position:fixed;inset:0;z-index:81;display:grid;place-items:center;padding:14px;pointer-events:none",
        )}
      >
        <div
          role="dialog"
          aria-label={translateUi("Escolha uma conta")}
          style={css(
            "pointer-events:auto;width:100%;max-width:350px;background:#fff;border-radius:21px;padding:21px;display:flex;flex-direction:column;gap:12px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .3s cubic-bezier(.2,.8,.2,1) backwards;font-family:Arial,sans-serif",
          )}
        >
          <div
            style={css(
              "display:flex;flex-direction:column;align-items:center;gap:7px;text-align:center",
            )}
          >
            <GoogleMark size={32} />
            <div style={css("font-size:18px;color:#1F1A1C")}>
              {translateUi("Escolha uma conta")}
            </div>
            <div style={css("font-size:11px;color:#6E6668")}>
              {translateUi("para continuar para Dondzisa")}
            </div>
          </div>
          <div
            style={css(
              "display:flex;flex-direction:column;border-top:1px solid #ECE7E8;max-height:50vh;overflow:auto",
            )}
          >
            {(v.gAccounts || []).map((a) => (
              <button
                key={a.email}
                className="om-ddcb84549e"
                onClick={a.onClick}
                style={css(
                  "display:flex;align-items:center;gap:11px;padding:11px 5px;border:0;border-bottom:1px solid #ECE7E8;background:#fff;cursor:pointer;text-align:left;font:inherit",
                )}
              >
                <span
                  aria-hidden="true"
                  style={css(
                    "width:30px;height:30px;border-radius:50%;background:" +
                      a.avBg +
                      ";color:" +
                      a.avFg +
                      ";display:grid;place-items:center;font-size:11px;font-weight:600;flex-shrink:0",
                  )}
                >
                  {display(a.ini)}
                </span>
                <div style={css("min-width:0")}>
                  <div style={css("font-size:12px;color:#1F1A1C")}>
                    {display(a.name)}
                  </div>
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {display(a.email)}
                  </div>
                </div>
              </button>
            ))}
          </div>
          <div style={css("font-size:10px;color:#6E6668;line-height:1.5")}>
            {translateUi(
              "Integração Google simulada. Configure VITE_GOOGLE_AUTH_MODE=real e VITE_GOOGLE_CLIENT_ID para usar a Google.",
            )}
          </div>
          <button
            className="om-0e29174911"
            onClick={v.closeG}
            style={css(
              "align-self:flex-end;border:0;background:transparent;color:#1A73E8;font:inherit;font-size:12px;cursor:pointer;padding:7px 11px;border-radius:5px",
            )}
          >
            {translateUi("Cancelar")}
          </button>
        </div>
      </div>
    </>
  );
}

export function AuthView({ v }) {
  const { t: translateUi } = useTranslation();
  return (
    <div className="auth-page">
      <div aria-hidden="true" className="auth-bg">
        <span className="auth-orb auth-orb-a" />
        <span className="auth-orb auth-orb-b" />
        <span className="auth-orb auth-orb-c" />
        <span className="auth-dots" />
      </div>
      <main className="auth-shell">
        <section className="auth-panel">
          <div className="auth-card">
            {v.isNoAccess ? <NoAccessCard v={v} /> : <LoginCard v={v} />}
          </div>
          <div className="auth-footer">
            <div>{translateUi("© 2026 Dondzisa · Moçambique")}</div>
            <DeveloperCredit />
          </div>
        </section>
      </main>
      {v.gOpen ? <MockGooglePicker v={v} /> : null}
      <Toast v={v} />
    </div>
  );
}
