import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Dialog } from "./Dialog.tsx";
import {
  MAX_PER_TYPE,
  MAX_TYPES,
  newTypeId,
  planComponents,
  planError,
  planFormula,
} from "../data/assessment.ts";
import type { AssessmentPlan } from "../data/assessment.ts";

function Icon({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="cw-icon">
      {name}
    </span>
  );
}

const SUGGESTIONS = [
  "Teste escrito",
  "Teste oral",
  "Mini-teste",
  "Trabalho",
  "Trabalho prático",
  "Trabalho de casa",
  "Projecto",
  "Apresentação",
];

function Toggle({ on, onChange, label, sub, disabled }) {
  const { t } = useTranslation();
  return (
    <label className={"cw-toggle" + (disabled ? " cw-toggle-off" : "")}>
      <span className="cw-toggle-text">
        <strong>{t(label)}</strong>
        <small>{t(sub)}</small>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={on}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="cw-toggle-ui" aria-hidden="true" />
    </label>
  );
}

/**
 * Assessment plan of a course: the assessment types (name and how many),
 * the final exam with its weight and whether a resit is allowed.
 */
export function AssessmentPlanDialog({ p }: { p: Record<string, any> }) {
  const { t } = useTranslation();
  const [plan, setPlan] = useState<AssessmentPlan>(() =>
    structuredClone(p.plan),
  );
  const edit = (patch: Partial<AssessmentPlan>) =>
    setPlan((current) => ({ ...current, ...patch }));
  const editType = (index: number, patch: Record<string, unknown>) =>
    edit({
      types: plan.types.map((type, i) =>
        i === index ? { ...type, ...patch } : type,
      ),
    });
  const addType = () => {
    const name =
      SUGGESTIONS.find(
        (s) =>
          !plan.types.some((t) => t.name.toLowerCase() === s.toLowerCase()),
      ) || "Avaliação";
    edit({
      types: [
        ...plan.types,
        { id: newTypeId(name, plan.types), name, count: 1 },
      ],
    });
  };
  const error = planError(plan);
  const total = planComponents(plan).filter((c) => c.kind === "type").length;
  const readOnly = !p.canEdit;
  return (
    <Dialog
      eyebrow={t("Plano de avaliação")}
      title={p.course}
      subtitle={t(
        "Igual para todas as turmas do curso. Os tipos novos ficam disponíveis de imediato para lançar notas.",
      )}
      onClose={p.onClose}
      width={620}
      footer={
        readOnly ? (
          <button className="cw-btn" onClick={p.onClose}>
            {t("Fechar")}
          </button>
        ) : (
          <>
            <button className="cw-btn" onClick={p.onClose}>
              {t("Cancelar")}
            </button>
            <button
              className="cw-btn cw-btn-primary"
              disabled={!!error}
              title={error ? t(error) : undefined}
              onClick={() => p.onSave(plan)}
            >
              {t("Guardar plano")}
            </button>
          </>
        )
      }
    >
      <div className="cw-plan-edit">
        <div className="cw-plan-sec">
          <div className="cw-plan-sec-head">
            <strong>{t("Avaliações de frequência")}</strong>
            <small>{t("{{n}} avaliações por estudante", { n: total })}</small>
          </div>
          <datalist id="assessment-type-names">
            {SUGGESTIONS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          {plan.types.map((type, index) => (
            <div key={type.id} className="cw-type-row">
              <input
                className="cw-input"
                list="assessment-type-names"
                aria-label={t("Nome do tipo de avaliação")}
                value={type.name}
                maxLength={60}
                disabled={readOnly}
                onChange={(event) =>
                  editType(index, { name: event.target.value })
                }
              />
              <div className="cw-stepper" aria-label={t("Quantidade")}>
                <button
                  disabled={readOnly || type.count <= 1}
                  onClick={() => editType(index, { count: type.count - 1 })}
                  title={t("Menos")}
                >
                  <Icon name="remove" />
                </button>
                <span>{type.count}</span>
                <button
                  disabled={readOnly || type.count >= MAX_PER_TYPE}
                  onClick={() => editType(index, { count: type.count + 1 })}
                  title={t("Mais")}
                >
                  <Icon name="add" />
                </button>
              </div>
              {!readOnly ? (
                <button
                  className="attr-icon-btn"
                  title={t("Remover")}
                  onClick={() =>
                    edit({ types: plan.types.filter((_, i) => i !== index) })
                  }
                >
                  <span aria-hidden="true">delete</span>
                </button>
              ) : null}
            </div>
          ))}
          {!readOnly && plan.types.length < MAX_TYPES ? (
            <button className="cw-btn cw-btn-sm" onClick={addType}>
              <Icon name="add" />
              {t("Adicionar tipo de avaliação")}
            </button>
          ) : null}
        </div>
        <div className="cw-plan-sec">
          <Toggle
            on={plan.exam}
            disabled={readOnly}
            onChange={(on) => edit({ exam: on, resit: on && plan.resit })}
            label="Exige exame final"
            sub="A nota final combina a média de frequência com o exame."
          />
          {plan.exam ? (
            <>
              <label className="cw-weight">
                <span>{t("Peso do exame na nota final")}</span>
                <input
                  type="range"
                  min={10}
                  max={90}
                  step={5}
                  value={plan.examWeight}
                  disabled={readOnly}
                  onChange={(event) =>
                    edit({ examWeight: Number(event.target.value) })
                  }
                />
                <strong>{plan.examWeight}%</strong>
              </label>
              <Toggle
                on={plan.resit}
                disabled={readOnly}
                onChange={(on) => edit({ resit: on })}
                label="Aceita exame de recorrência"
                sub="Para quem tira menos de 10 no exame; a nota da recorrência substitui a do exame."
              />
            </>
          ) : null}
        </div>
        <div className={"cw-note" + (error ? " cw-note-warn" : "")}>
          <Icon name={error ? "error" : "functions"} />
          {error ? t(error) : planFormula(plan)}
        </div>
        {p.graded ? (
          <div className="cw-note">
            <Icon name="info" />
            {t(
              "Já há notas lançadas neste curso. Ao remover um tipo ou reduzir a quantidade, essas notas deixam de contar para a média (não são apagadas).",
            )}
          </div>
        ) : null}
      </div>
    </Dialog>
  );
}
