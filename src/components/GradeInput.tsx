import { useEffect, useRef, useState } from "react";
import { LIMITS, sanitizeGrade } from "../data/inputRules.ts";

/**
 * A grade field (0–20, decimal comma). The grade is saved when the field
 * loses focus or with Enter, which also moves to the next grade field of
 * the same list (`group`); Escape restores the saved value.
 *
 * `onCommit` returns false when the value is refused (it is then restored).
 */
export function GradeInput({
  value,
  onCommit,
  disabled = false,
  label,
  group = "grades",
  placeholder = "—",
  className = "",
}: {
  value: string;
  onCommit: (text: string) => boolean;
  disabled?: boolean;
  label: string;
  group?: string;
  placeholder?: string;
  className?: string;
}) {
  const [text, setText] = useState(value);
  const [flash, setFlash] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => setText(value), [value]);

  const commit = () => {
    if (text.trim() === value) {
      if (text !== value) setText(value);
      return;
    }
    if (onCommit(text)) {
      setFlash(true);
      setTimeout(() => setFlash(false), 700);
    } else setText(value);
  };
  const next = (step: number) => {
    const fields = [
      ...document.querySelectorAll<HTMLInputElement>(
        `input[data-grade-group="${group}"]:not(:disabled)`,
      ),
    ];
    const at = fields.indexOf(ref.current!);
    const target = fields[at + step];
    if (target) {
      target.focus();
      target.select();
    } else ref.current?.blur();
  };

  return (
    <input
      ref={ref}
      className={
        "grade-input" +
        (flash ? " grade-input-saved" : "") +
        (className ? " " + className : "")
      }
      data-grade-group={group}
      aria-label={label}
      title={label}
      inputMode="decimal"
      autoComplete="off"
      maxLength={LIMITS.examGrade}
      placeholder={placeholder}
      disabled={disabled}
      value={text}
      onChange={(event) => setText(sanitizeGrade(event.target.value))}
      onFocus={(event) => event.target.select()}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === "ArrowDown") {
          event.preventDefault();
          commit();
          next(1);
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          commit();
          next(-1);
        } else if (event.key === "Escape") {
          event.stopPropagation();
          setText(value);
        }
      }}
    />
  );
}
