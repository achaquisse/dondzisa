import { useEffect } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

/**
 * A modal dialog (scrim, centred card, header with close button). Escape
 * and a click outside close it.
 */
export function Dialog({
  eyebrow,
  title,
  subtitle,
  onClose,
  width = 718,
  children,
  footer,
  label,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  width?: number;
  children: ReactNode;
  footer?: ReactNode;
  label?: string;
}) {
  const { t } = useTranslation();
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return (
    <>
      <div className="attr-scrim" onClick={onClose} />
      <div className="attr-layer">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={label || (typeof title === "string" ? title : undefined)}
          className="attr-dialog"
          style={{ maxWidth: width }}
        >
          <header className="attr-head">
            <div className="attr-head-text">
              {eyebrow ? <div className="attr-eyebrow">{eyebrow}</div> : null}
              <h2>{title}</h2>
              {subtitle ? <div className="attr-sub">{subtitle}</div> : null}
            </div>
            <button
              className="attr-icon-btn"
              onClick={onClose}
              title={t("Fechar")}
            >
              <span aria-hidden="true">close</span>
            </button>
          </header>
          <div className="attr-body">{children}</div>
          {footer ? <footer className="dlg-foot">{footer}</footer> : null}
        </div>
      </div>
    </>
  );
}
