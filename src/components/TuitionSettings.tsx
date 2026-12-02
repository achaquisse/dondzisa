import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { css } from "../style.ts";
import { Switch } from "./ReceiptDeliverySettings.tsx";

const ICON =
  "font-family:'Material Symbols Rounded';font-size:19px;line-height:1";
const INPUT =
  "height:38px;border:1px solid #ECE7E8;background:#F7F4F5;border-radius:12px;padding:0 11px;width:100%;font:inherit;font-size:12px";
const LABEL =
  "display:flex;flex-direction:column;gap:4px;font-size:11px;color:#4A4245;flex:1 1 150px;min-width:0";

/** A number saved when it loses focus (or on Enter). */
export function NumberField({
  label,
  hint,
  value,
  min,
  max,
  step = 1,
  disabled,
  onSave,
  testId,
}: {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  disabled: boolean;
  onSave: (value: string) => boolean;
  testId: string;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = () => {
    if (text === String(value)) return;
    if (!onSave(text)) setText(String(value));
  };
  return (
    <label style={css(LABEL)}>
      {t(label)}
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={step}
        value={text}
        disabled={disabled}
        data-testid={testId}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        style={css(INPUT)}
      />
      {hint ? (
        <span style={css("color:#8A8083;text-wrap:pretty")}>{t(hint)}</span>
      ) : null}
    </label>
  );
}

function Row({
  icon,
  tone,
  title,
  sub,
  children,
}: {
  icon: string;
  tone: string;
  title: string;
  sub: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      style={css(
        "display:flex;align-items:center;gap:14px;padding:14px 0 4px;border-top:1px solid #F1ECED",
      )}
    >
      <span
        aria-hidden="true"
        style={css(
          "width:39px;height:39px;border-radius:12px;display:grid;place-items:center;flex-shrink:0;" +
            tone +
            ";" +
            ICON,
        )}
      >
        {icon}
      </span>
      <div style={css("flex:1;min-width:0")}>
        <div style={css("font-size:12px;font-weight:600")}>{title}</div>
        <div
          style={css(
            "font-size:11px;color:#6E6668;margin-top:2px;text-wrap:pretty",
          )}
        >
          {sub}
        </div>
      </div>
      {children}
    </div>
  );
}

/**
 * Definições → Matrícula: when monthly tuition is due, which months are not
 * charged and the fines on late tuition (centre settings, Gestor principal).
 */
export function TuitionSettings({ ts }: { ts: Record<string, any> }) {
  const { t } = useTranslation();
  const disabled = !ts.canEdit;
  return (
    <div
      data-testid="tuition-settings"
      style={css(
        "background:#fff;border:1px solid #ECE7E8;border-radius:21px;padding:18px;display:flex;flex-direction:column;gap:5px;max-width:665px",
      )}
    >
      <div style={css("font-size:14px;font-weight:600")}>
        {t("Mensalidades e multas")}
      </div>
      <div style={css("font-size:11px;color:#6E6668;text-wrap:pretty")}>
        {ts.centre}
        {" · "}
        {t(
          "O valor da mensalidade é o do curso. As mensalidades são geradas na inscrição do estudante numa turma, para todos os meses da turma, o que permite pagar adiantado.",
        )}
      </div>
      <div
        style={css(
          "display:flex;gap:11px;flex-wrap:wrap;padding:14px 0 6px;border-top:1px solid #F1ECED;margin-top:7px",
        )}
      >
        <NumberField
          label="Dia limite de pagamento"
          hint="Cada mensalidade vence neste dia do mês."
          value={ts.dueDay}
          min={1}
          max={28}
          disabled={disabled}
          onSave={(value) => ts.saveNumber("tuitionDueDay", value)}
          testId="tuition-due-day"
        />
        <NumberField
          label="Meio do mês (dia)"
          hint="Referência das regras abaixo."
          value={ts.cutoffDay}
          min={1}
          max={31}
          disabled={disabled}
          onSave={(value) => ts.saveNumber("tuitionCutoffDay", value)}
          testId="tuition-cutoff-day"
        />
      </div>
      <div
        style={css(
          "font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#8A8083;padding-top:9px",
        )}
      >
        {t("Meses que não são cobrados")}
      </div>
      {(ts.rules || []).map((rule) => (
        <Row
          key={rule.id}
          icon={rule.icon}
          tone="background:#EEF0F4;color:#4A5160"
          title={rule.title}
          sub={rule.sub}
        >
          <Switch
            on={rule.on}
            label={rule.title}
            disabled={disabled}
            onClick={rule.toggle}
            testId={"tuition-rule-" + rule.id}
          />
        </Row>
      ))}
      <div
        style={css(
          "font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#8A8083;padding-top:12px",
        )}
      >
        {t("Multas")}
      </div>
      <Row
        icon="gavel"
        tone="background:#FFF0D9;color:#8A4B00"
        title={t("Cobrar multa por atraso")}
        sub={ts.finesSub}
      >
        <Switch
          on={ts.finesOn}
          label={t("Cobrar multa por atraso")}
          disabled={disabled}
          onClick={ts.toggleFines}
          testId="fines-toggle"
        />
      </Row>
      {ts.finesOn ? (
        <div
          style={css("display:flex;gap:11px;flex-wrap:wrap;padding:9px 0 4px")}
        >
          <NumberField
            label="Multa (% da mensalidade)"
            value={ts.finePercent}
            min={0}
            max={100}
            step={0.5}
            disabled={disabled}
            onSave={(value) => ts.saveNumber("finePercent", value)}
            testId="fine-percent"
          />
          <NumberField
            label="Dias após o limite de pagamento"
            hint="A multa aplica-se a partir do dia seguinte."
            value={ts.fineAfterDays}
            min={0}
            max={365}
            disabled={disabled}
            onSave={(value) => ts.saveNumber("fineAfterDays", value)}
            testId="fine-after-days"
          />
        </div>
      ) : null}
      <div
        style={css(
          "font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#8A8083;padding-top:12px",
        )}
      >
        {t("Lembretes")}
      </div>
      {/* Payment reminders: not available yet, so always off. */}
      <Row
        icon="sms"
        tone="background:#EEF0F4;color:#4A5160"
        title={t("Lembretes aos encarregados em atraso")}
        sub={t(
          "Brevemente · enviar lembretes de pagamento aos encarregados dos estudantes com mensalidades em atraso.",
        )}
      >
        <Switch
          on={false}
          label={t("Lembretes aos encarregados em atraso")}
          disabled
          onClick={() => {}}
          testId="payment-reminders-toggle"
          title={t("Ainda não disponível")}
        />
      </Row>
    </div>
  );
}
