import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ATTENDANCE_FILLS,
  ATTENDANCE_OPTIONS,
  ATTENDANCE_RISK_RATE,
} from "../data/attendanceReport.ts";
import type {
  AttendanceReport,
  ClassAttendanceReport,
  StudentAttendanceReport,
} from "../data/attendanceReport.ts";

const STACK = ["P", "A", "J", "F", "none"] as const;

const pct = (rate: number | null) =>
  rate === null ? "—" : String(rate).replace(".", ",") + "%";

function Legend({ withNone = false }) {
  const { t } = useTranslation();
  const items = [
    ...(["P", "A", "J", "F"] as const).map((s) => [
      s,
      ATTENDANCE_OPTIONS[s][0],
    ]),
    ...(withNone ? [["none", "Por marcar"]] : []),
  ];
  return (
    <div className="attr-legend">
      {items.map(([key, label]) => (
        <span key={key}>
          <i style={{ background: ATTENDANCE_FILLS[key] }} />
          {t(label)}
        </span>
      ))}
    </div>
  );
}

function Kpis({ items }) {
  return (
    <div className="attr-kpis">
      {items.map(([label, value, note]) => (
        <div key={label} className="attr-kpi">
          <div className="attr-kpi-value">{value}</div>
          <div className="attr-kpi-label">{label}</div>
          {note ? <div className="attr-kpi-note">{note}</div> : null}
        </div>
      ))}
    </div>
  );
}

/** Tooltip position in pixels, relative to the chart container. */
function at(event, data) {
  const box = event.currentTarget
    .closest(".attr-chart")
    .getBoundingClientRect();
  return {
    ...data,
    x: event.clientX - box.left,
    y: event.clientY - box.top - 12,
  };
}

function Tooltip({ tip }) {
  if (!tip) return null;
  return (
    <div className="attr-tip" style={{ left: tip.x, top: tip.y }}>
      <div className="attr-tip-box">
        <strong>{tip.title}</strong>
        {tip.lines.map((line) => (
          <div key={line}>{line}</div>
        ))}
      </div>
    </div>
  );
}

/** Rate per month: one series, 0–100 %, with the risk threshold drawn as a rule. */
function MonthlyRate({ months }) {
  const { t } = useTranslation();
  const [tip, setTip] = useState(null);
  if (!months.length)
    return <div className="attr-empty">{t("Ainda sem marcações.")}</div>;
  const height = 150;
  const bar = 34;
  const gap = 18;
  const width = Math.max(260, months.length * (bar + gap) + gap + 36);
  const y = (rate: number) => height - (rate / 100) * height;
  return (
    <div className="attr-chart" onMouseLeave={() => setTip(null)}>
      <svg
        viewBox={`0 -20 ${width} ${height + 48}`}
        width="100%"
        height={height + 48}
        role="img"
        aria-label={t("Assiduidade por mês")}
      >
        {[0, 50, 100].map((tick) => (
          <g key={tick}>
            <line
              x1="36"
              x2={width}
              y1={y(tick)}
              y2={y(tick)}
              className="attr-grid"
            />
            <text x="30" y={y(tick) + 4} className="attr-axis" textAnchor="end">
              {tick}%
            </text>
          </g>
        ))}
        <line
          x1="36"
          x2={width}
          y1={y(ATTENDANCE_RISK_RATE)}
          y2={y(ATTENDANCE_RISK_RATE)}
          className="attr-threshold"
        />
        <text
          x={width - 2}
          y={y(ATTENDANCE_RISK_RATE) - 5}
          className="attr-axis"
          textAnchor="end"
        >
          {t("Mínimo {{n}}%", { n: ATTENDANCE_RISK_RATE })}
        </text>
        {months.map((m, i) => {
          const x = 36 + gap + i * (bar + gap);
          const top = y(m.rate ?? 0);
          return (
            <g
              key={m.month}
              onMouseMove={(event) =>
                setTip(
                  at(event, {
                    title: m.label,
                    lines: [
                      `${t("Assiduidade")}: ${pct(m.rate)}`,
                      `${m.P} P · ${m.A} A · ${m.J} J · ${m.F} F`,
                    ],
                  }),
                )
              }
            >
              <rect
                x={x - gap / 2}
                y="0"
                width={bar + gap}
                height={height}
                fill="transparent"
              />
              <path
                d={`M${x},${height} V${top + 4} Q${x},${top} ${x + 4},${top} H${x + bar - 4} Q${x + bar},${top} ${x + bar},${top + 4} V${height} Z`}
                fill={ATTENDANCE_FILLS.P}
              />
              <text
                x={x + bar / 2}
                y={top - 6}
                className="attr-value"
                textAnchor="middle"
              >
                {pct(m.rate)}
              </text>
              <text
                x={x + bar / 2}
                y={height + 18}
                className="attr-axis"
                textAnchor="middle"
              >
                {m.label.split(" ")[0]}
              </text>
            </g>
          );
        })}
      </svg>
      <Tooltip tip={tip} />
    </div>
  );
}

/** One cell per held session: colour plus the status letter (never colour alone). */
function SessionStrip({ sessions }) {
  const { t } = useTranslation();
  if (!sessions.length)
    return (
      <div className="attr-empty">{t("A turma ainda não teve aulas.")}</div>
    );
  return (
    <ol className="attr-strip" aria-label={t("Últimas aulas")}>
      {sessions.map((s) => {
        const label = s.status
          ? ATTENDANCE_OPTIONS[s.status][0]
          : t("Por marcar");
        return (
          <li
            key={s.date}
            title={`${s.label} · ${label}`}
            style={{
              background: ATTENDANCE_FILLS[s.status ?? "none"],
              color: s.status ? "#fff" : "#8A8083",
            }}
          >
            <span>{s.status ?? "·"}</span>
            <em>{s.label}</em>
          </li>
        );
      })}
    </ol>
  );
}

/** Students per session stacked by status; hovering a column lists the counts. */
function SessionStack({ sessions, size }) {
  const { t } = useTranslation();
  const [tip, setTip] = useState(null);
  if (!sessions.length)
    return (
      <div className="attr-empty">{t("A turma ainda não teve aulas.")}</div>
    );
  const height = 160;
  const step = Math.max(14, Math.min(34, Math.floor(620 / sessions.length)));
  const bar = Math.max(8, step - 6);
  const width = 36 + sessions.length * step + 8;
  const unit = height / Math.max(1, size);
  return (
    <div className="attr-chart" onMouseLeave={() => setTip(null)}>
      <svg
        viewBox={`0 -20 ${width} ${height + 48}`}
        width="100%"
        height={height + 48}
        role="img"
        aria-label={t("Presenças por aula")}
      >
        {[0, size].map((tick) => (
          <g key={tick}>
            <line
              x1="36"
              x2={width}
              y1={height - tick * unit}
              y2={height - tick * unit}
              className="attr-grid"
            />
            <text
              x="30"
              y={height - tick * unit + 4}
              className="attr-axis"
              textAnchor="end"
            >
              {tick}
            </text>
          </g>
        ))}
        {sessions.map((s, i) => {
          const x = 36 + i * step + (step - bar) / 2;
          let base = height;
          // About six date labels, always the latest, never crowding it.
          const every = Math.max(1, Math.ceil(sessions.length / 6));
          const showLabel =
            i === sessions.length - 1 ||
            (i % every === 0 && sessions.length - 1 - i >= every);
          return (
            <g
              key={s.date}
              onMouseMove={(event) =>
                setTip(
                  at(event, {
                    title: s.label,
                    lines: STACK.filter((k) => s[k]).map(
                      (k) =>
                        `${k === "none" ? t("Por marcar") : ATTENDANCE_OPTIONS[k][0]}: ${s[k]}`,
                    ),
                  }),
                )
              }
            >
              <rect
                x={36 + i * step}
                y="0"
                width={step}
                height={height}
                fill="transparent"
              />
              {STACK.map((k) => {
                if (!s[k]) return null;
                const h = s[k] * unit;
                base -= h;
                return (
                  <rect
                    key={k}
                    x={x}
                    y={base + 1}
                    width={bar}
                    height={Math.max(1, h - 2)}
                    rx="3"
                    fill={ATTENDANCE_FILLS[k]}
                  />
                );
              })}
              {showLabel ? (
                <text
                  x={x + bar / 2}
                  y={height + 18}
                  className="attr-axis"
                  textAnchor="middle"
                >
                  {s.label}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      <Tooltip tip={tip} />
    </div>
  );
}

function StudentReport({ report }: { report: StudentAttendanceReport }) {
  const { t } = useTranslation();
  const s = report.summary;
  return (
    <>
      <Kpis
        items={[
          [
            t("Assiduidade"),
            pct(s.rate),
            report.atRisk ? t("Abaixo do mínimo") : null,
          ],
          [t("Presenças"), s.P],
          [t("Atrasos"), s.A],
          [t("Faltas"), s.F],
          [t("Justificadas"), s.J],
          [t("Aulas marcadas"), `${s.total}/${report.heldSessions}`],
        ]}
      />
      <section className="attr-section">
        <h3>{t("Últimas {{n}} aulas", { n: report.sessions.length })}</h3>
        <SessionStrip sessions={report.sessions} />
        <Legend withNone />
      </section>
      <section className="attr-section">
        <h3>{t("Assiduidade por mês")}</h3>
        <MonthlyRate months={report.months} />
      </section>
    </>
  );
}

function ClassReport({
  report,
  onOpenStudent,
}: {
  report: ClassAttendanceReport;
  onOpenStudent: (id: string) => void;
}) {
  const { t } = useTranslation();
  const risk = report.students.filter((student) => student.atRisk).length;
  return (
    <>
      <Kpis
        items={[
          [t("Assiduidade da turma"), pct(report.summary.rate)],
          [t("Aulas dadas"), report.heldSessions],
          [t("Aulas com marcações"), report.markedSessions],
          [
            t("Estudantes em risco"),
            risk,
            t("Abaixo de {{n}}%", { n: ATTENDANCE_RISK_RATE }),
          ],
        ]}
      />
      <section className="attr-section">
        <h3>
          {t("Presenças por aula · últimas {{n}}", {
            n: report.sessions.length,
          })}
        </h3>
        <SessionStack
          sessions={report.sessions}
          size={report.students.length}
        />
        <Legend withNone />
      </section>
      <section className="attr-section">
        <h3>{t("Por estudante")}</h3>
        <table className="attr-table">
          <thead>
            <tr>
              <th>{t("Estudante")}</th>
              <th>P</th>
              <th>A</th>
              <th>J</th>
              <th>F</th>
              <th>{t("Assiduidade")}</th>
            </tr>
          </thead>
          <tbody>
            {report.students.map((student) => (
              <tr key={student.id}>
                <td>
                  <button
                    className="attr-student"
                    onClick={() => onOpenStudent(student.id)}
                  >
                    {student.name}
                  </button>
                  {student.atRisk ? (
                    <span className="attr-risk">{t("Em risco")}</span>
                  ) : null}
                </td>
                <td>{student.P}</td>
                <td>{student.A}</td>
                <td>{student.J}</td>
                <td>{student.F}</td>
                <td>
                  <div className="attr-rate">
                    <span className="attr-rate-track">
                      <span style={{ width: `${student.rate ?? 0}%` }} />
                    </span>
                    {pct(student.rate)}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

export function AttendanceReportDialog({
  report,
  onClose,
  onOpenStudent,
  onBack,
}: {
  report: AttendanceReport;
  onClose: () => void;
  onOpenStudent: (id: string) => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <>
      <div className="attr-scrim" onClick={onClose} />
      <div className="attr-layer">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t(
            report.kind === "class"
              ? "Relatório de assiduidade da turma"
              : "Relatório de assiduidade",
          )}
          className="attr-dialog"
        >
          <header className="attr-head">
            {report.kind === "student" ? (
              <button
                className="attr-icon-btn"
                onClick={onBack}
                title={t("Relatório da turma")}
              >
                <span aria-hidden="true">arrow_back</span>
              </button>
            ) : null}
            <div className="attr-head-text">
              <div className="attr-eyebrow">
                {t(
                  report.kind === "class"
                    ? "Assiduidade da turma"
                    : "Assiduidade individual",
                )}
              </div>
              <h2>{report.title}</h2>
              <div className="attr-sub">{report.subtitle}</div>
            </div>
            <button
              className="attr-icon-btn"
              onClick={onClose}
              title={t("Fechar")}
            >
              <span aria-hidden="true">close</span>
            </button>
          </header>
          <div className="attr-body">
            {report.kind === "class" ? (
              <ClassReport report={report} onOpenStudent={onOpenStudent} />
            ) : (
              <StudentReport report={report} />
            )}
          </div>
        </div>
      </div>
    </>
  );
}
