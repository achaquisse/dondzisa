import { useTranslation } from "react-i18next";
import { display } from "./render.ts";
import { StudentPhoto } from "./StudentPhoto.tsx";
import { AttendanceReportDialog } from "./AttendanceReportDialog.tsx";

function Icon({ name }) {
  return (
    <span aria-hidden="true" className="att-icon">
      {name}
    </span>
  );
}

function SortButton({ head }) {
  return (
    <button
      className="att-sort"
      onClick={head.onClick}
      style={{ color: head.fg }}
    >
      {display(head.label)}
      <Icon name={display(head.icon)} />
    </button>
  );
}

/**
 * Turmas → turma → Presenças: the register of one day, with the day's
 * navigation and the class and student attendance reports.
 *
 * `a` is the attendance view model of the class (screens/attendance.ts);
 * `v` carries the shared handlers (date picker, reports).
 */
export function ClassAttendance({ a, v }) {
  const { t: translateUi } = useTranslation();
  if (!a) return null;
  return (
    <div className="att-page">
      <div className="att-daybar">
        <div className="att-daynav">
          <button
            className="att-round"
            onClick={a.attPrev}
            disabled={!a.attPrevOk}
            title={translateUi("Aula anterior")}
          >
            <Icon name="chevron_left" />
          </button>
          <label className="att-date">
            <Icon name="calendar_month" />
            <span className="att-date-label">{display(a.attDateLabel)}</span>
            <input
              type="date"
              aria-label={translateUi("Escolher dia")}
              value={a.attDateV}
              min={a.attDateMin}
              max={a.attDateMax}
              onChange={v.onAttDate}
            />
          </label>
          <button
            className="att-round"
            onClick={a.attNext}
            disabled={!a.attNextOk}
            title={translateUi("Aula seguinte")}
          >
            <Icon name="chevron_right" />
          </button>
          {!a.attIsToday ? (
            <button className="att-pill" onClick={a.attGoToday}>
              {translateUi("Última aula")}
            </button>
          ) : null}
        </div>
        <button
          className="att-pill att-pill-strong"
          onClick={v.openClassReport}
        >
          <Icon name="monitoring" />
          {translateUi("Relatório da turma")}
        </button>
      </div>

      <div className="att-stats">
        {(a.attStats || []).map((k) => (
          <div key={k.label} className="att-stat">
            <div
              className="att-stat-badge"
              style={{ background: k.bg, color: k.fg }}
            >
              {display(k.s)}
            </div>
            <div>
              <div className="att-stat-n">{display(k.n)}</div>
              <div className="att-stat-label">{display(k.label)}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="att-card">
        <div className="att-card-head">
          <div>
            <div className="att-card-title">{display(a.attTitle)}</div>
            <div className="att-card-sub">
              <Icon name="cloud_done" />
              {translateUi(
                a.attCanEdit
                  ? "Cada marcação é guardada de imediato."
                  : "Apenas consulta.",
              )}
              {a.attUnmarked
                ? " " + translateUi("{{n}} por marcar.", { n: a.attUnmarked })
                : ""}
            </div>
          </div>
          {a.attCanEdit ? (
            <div className="att-card-actions">
              <button className="att-pill" onClick={a.clearAttendance}>
                {translateUi("Limpar dia")}
              </button>
              <button
                className="att-pill att-pill-strong"
                onClick={a.allPresent}
              >
                {translateUi("Todos presentes")}
              </button>
            </div>
          ) : null}
        </div>

        <div className="att-row att-row-head">
          <div style={{ width: 36 }} />
          <div className="att-row-main att-sorts">
            <SortButton head={a.attHd.name} />
            <SortButton head={a.attHd.rate} />
          </div>
          <div className="att-row-marks">
            <SortButton head={a.attHd.st} />
          </div>
        </div>

        {(a.attRows || []).map((r) => (
          <div key={r.studentId} className="att-row">
            <div
              className="att-avatar"
              style={{ background: r.avBg, color: r.avFg }}
            >
              <StudentPhoto student={r} />
            </div>
            <div className="att-row-main">
              <button
                className="att-name"
                onClick={r.openReport}
                title={translateUi("Ver assiduidade")}
              >
                {display(r.name)}
              </button>
              <div className="att-row-rate">
                {translateUi("Presença acumulada") + " "}
                {display(r.rate)}
                <button
                  className="att-link"
                  onClick={r.openReport}
                  aria-label={translateUi("Ver assiduidade de {{name}}", {
                    name: r.name,
                  })}
                >
                  <Icon name="insights" />
                  {translateUi("Assiduidade")}
                </button>
              </div>
            </div>
            <div
              className="att-row-marks"
              role="group"
              aria-label={translateUi("Marcação de {{name}}", { name: r.name })}
            >
              {(r.opts || []).map((o) => (
                <button
                  key={o.s}
                  className="att-mark"
                  onClick={o.onClick}
                  title={o.title}
                  aria-pressed={o.on}
                  disabled={!a.attCanEdit}
                  style={{ borderColor: o.bd, background: o.bg, color: o.fg }}
                >
                  {display(o.s)}
                </button>
              ))}
            </div>
          </div>
        ))}

        {a.attPg.has ? (
          <div className="att-pager">
            <span>
              {translateUi("A mostrar") + " "}
              {display(a.attPg.range)}
            </span>
            <div className="att-select">
              <select value={a.attPg.sizeV} onChange={a.attPg.onSize}>
                <option value="10">{translateUi("10 por página")}</option>
                <option value="25">{translateUi("25 por página")}</option>
                <option value="50">{translateUi("50 por página")}</option>
              </select>
              <Icon name="expand_more" />
            </div>
            <div style={{ flex: 1 }} />
            <button
              className="att-round"
              onClick={a.attPg.prev}
              title={translateUi("Anterior")}
              style={{ opacity: a.attPg.prevOp }}
            >
              <Icon name="chevron_left" />
            </button>
            {(a.attPg.pages || []).map((p) => (
              <button
                key={p.label}
                className="att-page-no"
                onClick={p.onClick}
                style={{ background: p.bg, color: p.fg }}
              >
                {display(p.label)}
              </button>
            ))}
            <button
              className="att-round"
              onClick={a.attPg.next}
              title={translateUi("Seguinte")}
              style={{ opacity: a.attPg.nextOp }}
            >
              <Icon name="chevron_right" />
            </button>
          </div>
        ) : null}
      </div>

      {a.attReport ? (
        <AttendanceReportDialog
          report={a.attReport}
          onClose={v.closeAttReport}
          onOpenStudent={v.openStudentReport}
          onBack={v.openClassReport}
        />
      ) : null}
    </div>
  );
}
