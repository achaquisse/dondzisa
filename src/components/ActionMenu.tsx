import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { css } from "../style.ts";

export type ActionMenuItem = {
  id: string;
  label: string;
  icon?: string;
  onClick: () => void;
  /** Shown but not selectable; `title` says why. */
  disabled?: boolean;
  title?: string;
  danger?: boolean;
  /** Draws a separator above the item. */
  divider?: boolean;
};

const ICON = "font-family:'Material Symbols Rounded';line-height:1";
/** Widest the menu gets, in px. */
const MENU_WIDTH = 320;

/**
 * A button that opens a list of actions (the profile's "Acções" and the
 * "more actions" of a row). Closes on outside click, Escape or after a pick.
 */
export function ActionMenu({
  items,
  label,
  icon = "more_vert",
  compact = false,
  testId,
}: {
  items: ActionMenuItem[];
  /** Text of the button; a compact menu shows only the icon. */
  label: string;
  icon?: string;
  compact?: boolean;
  testId?: string;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  // Where the menu opens (viewport coordinates): it is drawn on top of the
  // page so lists that scroll or clip (tables) do not cut it.
  const [place, setPlace] = useState<{
    top?: number;
    bottom?: number;
    left?: number;
    right?: number;
  } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const measure = () => {
    const rect = root.current?.getBoundingClientRect();
    if (!rect) return;
    // Lined up with the button's right edge, or with its left edge when the
    // menu would not fit on that side (phones).
    const side =
      rect.right < MENU_WIDTH
        ? { left: Math.max(8, rect.left) }
        : { right: Math.max(8, window.innerWidth - rect.right) };
    // Opens upwards when there is no room below.
    const below = window.innerHeight - rect.bottom;
    setPlace(
      below < 64 + items.length * 40 && rect.top > below
        ? { bottom: window.innerHeight - rect.top + 6, ...side }
        : { top: rect.bottom + 6, ...side },
    );
  };
  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    measure();
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const outside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!root.current?.contains(target) && !menu.current?.contains(target))
        setOpen(false);
    };
    // The menu follows its button when the page or a list scrolls.
    const follow = () => measure();
    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", follow);
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Closes only the menu, not the sheet or dialog it is in.
      event.stopPropagation();
      setOpen(false);
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape, true);
      window.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", follow);
    };
  }, [open]);
  if (!items.length) return null;
  return (
    <div ref={root} style={css("position:relative;flex-shrink:0")}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t(label)}
        title={compact ? t(label) : undefined}
        data-testid={testId}
        onClick={toggle}
        className="om-68465076a1 om-121e9873ad"
        style={css(
          compact
            ? "border:0;background:" +
                (open ? "#F4F0F1" : "transparent") +
                ";width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;transition:all .18s ease"
            : "background:" +
                (open ? "#F4F0F1" : "#fff") +
                ";color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;height:37px;padding:0 14px;font-weight:500;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
        )}
      >
        <span aria-hidden="true" style={css(ICON + ";font-size:17px")}>
          {icon}
        </span>
        {compact ? null : t(label)}
        {compact ? null : (
          <span aria-hidden="true" style={css(ICON + ";font-size:16px")}>
            {open ? "expand_less" : "expand_more"}
          </span>
        )}
      </button>
      {open && place
        ? createPortal(
            <div
              ref={menu}
              role="menu"
              style={css(
                "position:fixed;" +
                  (place.top !== undefined
                    ? "top:" + place.top + "px"
                    : "bottom:" + place.bottom + "px") +
                  (place.left !== undefined
                    ? ";left:" + place.left
                    : ";right:" + place.right) +
                  "px;z-index:200;min-width:230px;max-width:min(" +
                  MENU_WIDTH +
                  "px,calc(100vw - 32px));background:#fff;border:1px solid #ECE7E8;border-radius:16px;box-shadow:0 18px 40px -16px rgba(31,26,28,.35);padding:6px;display:flex;flex-direction:column;animation:pop .18s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              {items.map((item) => (
                <div key={item.id}>
                  {item.divider ? (
                    <div
                      style={css(
                        "height:1px;background:#F1ECED;margin:5px 4px",
                      )}
                    />
                  ) : null}
                  <button
                    type="button"
                    role="menuitem"
                    aria-disabled={item.disabled || undefined}
                    title={item.title}
                    data-testid={"action-" + item.id}
                    onClick={() => {
                      if (item.disabled) return;
                      setOpen(false);
                      item.onClick();
                    }}
                    style={css(
                      "width:100%;border:0;background:transparent;border-radius:11px;padding:9px 10px;display:flex;align-items:center;gap:10px;font:inherit;font-size:12px;text-align:left;cursor:" +
                        (item.disabled ? "not-allowed" : "pointer") +
                        ";color:" +
                        (item.disabled
                          ? "#B5ABAE"
                          : item.danger
                            ? "#B50F35"
                            : "#1F1A1C"),
                    )}
                    className={item.disabled ? undefined : "om-6eb836d8b0"}
                  >
                    {item.icon ? (
                      <span
                        aria-hidden="true"
                        style={css(ICON + ";font-size:17px;width:18px")}
                      >
                        {item.icon}
                      </span>
                    ) : null}
                    <span style={css("flex:1;min-width:0")}>
                      {t(item.label)}
                    </span>
                  </button>
                </div>
              ))}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
