import { useTranslation } from "react-i18next";
import { display } from "../components/render.ts";
import { StudentPhoto } from "../components/StudentPhoto.tsx";
import { ClassAttendance } from "../components/ClassAttendance.tsx";
import { GradeInput } from "../components/GradeInput.tsx";
import { Dialog } from "../components/Dialog.tsx";
import { CertificateDialog } from "../components/CertificateDialog.tsx";

function Icon({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="cw-icon">
      {name}
    </span>
  );
}

function Avatar({ p }) {
  return (
    <span className="att-avatar" style={{ background: p.avBg, color: p.avFg }}>
      <StudentPhoto student={p} />
    </span>
  );
}

function Chip({ c }) {
  const { t } = useTranslation();
  return (
    <span className="cw-chip" style={{ background: c.bg, color: c.fg }}>
      {t(c.label)}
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
      <span aria-hidden="true" className="att-icon">
        {display(head.icon)}
      </span>
    </button>
  );
}

function Pager({ pg }) {
  const { t } = useTranslation();
  if (!pg?.has) return null;
  return (
    <div className="att-pager">
      <span>
        {t("A mostrar") + " "}
        {display(pg.range)}
      </span>
      <div className="att-select">
        <select value={pg.sizeV} onChange={pg.onSize}>
          <option value="10">{t("10 por página")}</option>
          <option value="25">{t("25 por página")}</option>
          <option value="50">{t("50 por página")}</option>
        </select>
        <span aria-hidden="true" className="att-icon">
          expand_more
        </span>
      </div>
      <div style={{ flex: 1 }} />
      <button
        className="att-round"
        onClick={pg.prev}
        title={t("Anterior")}
        style={{ opacity: pg.prevOp }}
      >
        <span aria-hidden="true" className="att-icon">
          chevron_left
        </span>
      </button>
      {(pg.pages || []).map((p) => (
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
        onClick={pg.next}
        title={t("Seguinte")}
        style={{ opacity: pg.nextOp }}
      >
        <span aria-hidden="true" className="att-icon">
          chevron_right
        </span>
      </button>
    </div>
  );
}

/** Header: where the class is, quick navigation and the manager's actions. */
function Header({ cw }) {
  const { t } = useTranslation();
  return (
    <>
      <nav className="cw-crumbs" aria-label={t("Navegação")}>
        {cw.crumbs.map((c) => (
          <span key={c.label} className="cw-crumb">
            <button onClick={c.onClick}>{t(c.label)}</button>
            <Icon name="chevron_right" />
          </span>
        ))}
        <span className="cw-crumb-current">{cw.name}</span>
      </nav>
      <section className="cw-card cw-head">
        <div className="cw-head-main">
          <span className="cw-head-icon">
            <Icon name={cw.icon} />
          </span>
          <div className="cw-head-text">
            <div className="cw-head-title">
              <h1>{cw.name}</h1>
              <Chip c={cw.status} />
            </div>
            <div className="cw-head-info">
              {cw.info.map((i) => (
                <span key={i.k}>
                  <em>{t(i.k)}</em> {i.v}
                </span>
              ))}
            </div>
          </div>
          <div className="cw-head-actions">
            <label className="cw-switch">
              <Icon name="swap_horiz" />
              <span className="cw-sr">{t("Mudar de turma")}</span>
              <select
                value={cw.switcher.value}
                onChange={cw.switcher.onChange}
                aria-label={t("Mudar de turma")}
              >
                {cw.switcher.extra ? (
                  <option value={cw.switcher.extra.id}>
                    {cw.switcher.extra.label}
                  </option>
                ) : null}
                {cw.switcher.groups.map((g) => (
                  <optgroup key={g.label} label={g.label}>
                    {g.options.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <Icon name="expand_more" />
            </label>
            {cw.canManage ? (
              <>
                <button className="cw-btn" onClick={cw.onEdit}>
                  <Icon name="edit" />
                  {t("Editar")}
                </button>
                <button className="cw-btn cw-btn-danger" onClick={cw.onCancel}>
                  <Icon name="block" />
                  {t("Anular")}
                </button>
              </>
            ) : null}
          </div>
        </div>
        {cw.siblings.length ? (
          <div className="cw-siblings">
            <span>
              {t("Outras turmas de {{course}}", { course: cw.course })}
            </span>
            {cw.siblings.map((s) => (
              <button key={s.id} onClick={s.onClick} title={s.sub}>
                {s.label}
                <small>{s.sub}</small>
              </button>
            ))}
          </div>
        ) : null}
      </section>
      {cw.readOnlyNote ? (
        <div className="cw-note">
          <Icon name="lock" />
          {t(cw.readOnlyNote)}
        </div>
      ) : null}
      <div className="cw-tabs" role="tablist">
        {cw.tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={tab.active}
            className={"cw-tab" + (tab.active ? " cw-tab-on" : "")}
            onClick={tab.onClick}
          >
            <Icon name={tab.icon} />
            {t(tab.label)}
            {tab.n !== "" ? <span className="cw-tab-n">{tab.n}</span> : null}
          </button>
        ))}
      </div>
    </>
  );
}

function Empty({ text }) {
  const { t } = useTranslation();
  return <div className="cw-empty">{t(text)}</div>;
}

function StudentsTab({ cw }) {
  const { t } = useTranslation();
  if (cw.empty) return <Empty text={cw.emptyMsg} />;
  return (
    <>
      <div className="att-stats">
        {cw.stuStats.map((k) => (
          <div key={k.label} className="att-stat">
            <div>
              <div className="att-stat-n">{display(k.val)}</div>
              <div className="att-stat-label">{t(k.label)}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="cw-card cw-table-wrap">
        <div className="cw-table cw-stu-table">
          <div className="cw-tr cw-th">
            <SortButton head={cw.stuHd.name} />
            <SortButton head={cw.stuHd.rate} />
            <SortButton head={cw.stuHd.freq} />
            <SortButton head={cw.stuHd.fin} />
            <SortButton head={cw.stuHd.st} />
            <span>{t("Certificado")}</span>
          </div>
          {cw.stuRows.map((r) => (
            <div key={r.id} className="cw-tr">
              <button className="cw-person" onClick={r.onOpen}>
                <Avatar p={r} />
                <span>
                  <strong>{r.name}</strong>
                  <small>{r.code}</small>
                </span>
              </button>
              <span>{r.rate}</span>
              <span>{r.freq}</span>
              <strong>{r.final}</strong>
              <span>
                <Chip c={r.chip} />
              </span>
              <span>
                {r.certOn ? (
                  <button className="cw-link" onClick={r.onCert}>
                    <Icon name="workspace_premium" />
                    {t(r.certLabel)}
                  </button>
                ) : (
                  <span className="cw-muted">—</span>
                )}
              </span>
            </div>
          ))}
        </div>
        <Pager pg={cw.stuPg} />
      </div>
    </>
  );
}

function GradesTab({ cw }) {
  const { t } = useTranslation();
  const pauta = cw.gradeMode === "pauta";
  return (
    <>
      <div className="cw-card cw-plan">
        <Icon name="rule" />
        <div className="cw-plan-text">
          <strong>{cw.plan.summary}</strong>
          <span>{cw.plan.formula}</span>
        </div>
        {cw.plan.canEdit ? (
          <button className="cw-btn cw-btn-sm" onClick={cw.plan.onEdit}>
            <Icon name="tune" />
            {t("Configurar avaliações")}
          </button>
        ) : null}
      </div>
      <div className="cw-toolbar">
        <div className="cw-seg" role="tablist">
          {[
            ["lancar", "Lançar notas", "edit_note"],
            ["pauta", "Pauta", "table_view"],
          ].map(([id, label, icon]) => (
            <button
              key={id}
              role="tab"
              aria-selected={cw.gradeMode === id}
              className={cw.gradeMode === id ? "cw-seg-on" : ""}
              onClick={() => cw.setGradeMode(id)}
            >
              <Icon name={icon} />
              {t(label)}
            </button>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        <button className="cw-btn" onClick={cw.exportPauta}>
          <Icon name="picture_as_pdf" />
          {t("Pauta em PDF")}
        </button>
      </div>
      {cw.empty ? (
        <Empty text={cw.emptyMsg} />
      ) : pauta ? (
        <Pauta cw={cw} />
      ) : (
        <GradeEntry cw={cw} />
      )}
    </>
  );
}

/** Pick the assessment (type, then 1.º, 2.º…), then enter everyone's grade. */
function GradeEntry({ cw }) {
  const { t } = useTranslation();
  return (
    <>
      <div className="cw-step">
        <span className="cw-step-label">{t("Avaliação")}</span>
        <div className="cw-chips">
          {cw.groupChips.map((g) => (
            <button
              key={g.id}
              className={
                "cw-pick" +
                (g.active ? " cw-pick-on" : "") +
                (g.complete ? " cw-pick-done" : "")
              }
              onClick={g.onClick}
              aria-pressed={g.active}
            >
              {g.complete ? <Icon name="check_circle" /> : null}
              {g.label}
              {g.count ? <em>{g.count}</em> : null}
              <small>{g.progress}</small>
            </button>
          ))}
        </div>
      </div>
      {cw.ordinalChips.length ? (
        <div className="cw-step">
          <span className="cw-step-label">{t("Qual")}</span>
          <div className="cw-chips">
            {cw.ordinalChips.map((o) => (
              <button
                key={o.key}
                className={
                  "cw-pick cw-pick-sm" +
                  (o.active ? " cw-pick-on" : "") +
                  (o.complete ? " cw-pick-done" : "")
                }
                onClick={o.onClick}
                aria-pressed={o.active}
              >
                {o.complete ? <Icon name="check_circle" /> : null}
                {o.label}
                <small>{o.progress}</small>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {cw.comp ? (
        <div className="cw-card">
          <div className="att-card-head">
            <div>
              <div className="att-card-title">{cw.comp.label}</div>
              <div className="att-card-sub">
                <Icon name={cw.compComplete ? "task_alt" : "pending"} />
                {t(cw.compProgress)}
                {cw.canGrade
                  ? " · " +
                    t("Enter guarda e passa ao seguinte; Esc anula a edição.")
                  : ""}
              </div>
            </div>
          </div>
          {cw.entryRows.map((r) => (
            <div
              key={cw.comp.key + ":" + r.id}
              className={"cw-entry" + (r.applies ? "" : " cw-entry-off")}
            >
              <button className="cw-person" onClick={r.onOpen}>
                <Avatar p={r} />
                <span>
                  <strong>{r.name}</strong>
                  <small>{r.code}</small>
                </span>
              </button>
              <div className="cw-entry-result">
                <Chip c={r.chip} />
                <span className="cw-muted">
                  {t("Final")} {r.final}
                </span>
              </div>
              {r.applies ? (
                <GradeInput
                  value={r.value}
                  onCommit={r.onCommit}
                  disabled={!cw.canGrade}
                  label={t("{{grade}} de {{name}}", {
                    grade: cw.comp.label,
                    name: r.name,
                  })}
                  group={"entry-" + cw.comp.key}
                />
              ) : (
                <span className="cw-muted cw-entry-note">{t(r.note)}</span>
              )}
            </div>
          ))}
        </div>
      ) : null}
    </>
  );
}

function Pauta({ cw }) {
  const { t } = useTranslation();
  return (
    <div className="cw-card cw-pauta-wrap">
      <table className="cw-pauta">
        <thead>
          <tr>
            <th className="cw-pauta-name">{t("Estudante")}</th>
            {cw.pautaCols.map((c) => (
              <th
                key={c.key}
                title={c.group ? c.group + " " + c.label : c.label}
              >
                {c.group ? <small>{c.group}</small> : null}
                {c.label}
              </th>
            ))}
            <th>{t("Média F.")}</th>
            <th>{t("Final")}</th>
            <th>{t("Resultado")}</th>
          </tr>
        </thead>
        <tbody>
          {cw.pautaRows.map((r) => (
            <tr key={r.id} onClick={r.onOpen}>
              <td className="cw-pauta-name">
                <strong>{r.name}</strong>
                <small>{r.code}</small>
              </td>
              {r.cells.map((cell, i) => (
                <td key={i}>{cell}</td>
              ))}
              <td>{r.freq}</td>
              <td>
                <strong>{r.final}</strong>
              </td>
              <td>
                <Chip c={r.chip} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CertificatesTab({ cw }) {
  const { t } = useTranslation();
  if (cw.empty) return <Empty text={cw.emptyMsg} />;
  return (
    <div className="cw-card">
      <div className="att-card-head">
        <div>
          <div className="att-card-title">{t("Certificados de conclusão")}</div>
          <div className="att-card-sub">{t(cw.certSummary)}</div>
        </div>
      </div>
      {cw.certRows.map((r) => (
        <div key={r.id} className="cw-cert-row">
          <button className="cw-person" onClick={r.onGrades}>
            <Avatar p={r} />
            <span>
              <strong>{r.name}</strong>
              <small>
                {r.code}
                {r.final !== "—" ? " · " + t("Final") + " " + r.final : ""}
              </small>
            </span>
          </button>
          <div className="cw-cert-state">
            <span className="cw-chip" style={{ background: r.bg, color: r.fg }}>
              {t(r.label)}
            </span>
            {r.sub ? <small>{t(r.sub)}</small> : null}
          </div>
          {r.canOpen ? (
            <button
              className={
                "cw-btn cw-btn-sm" +
                (r.state === "ready" ? " cw-btn-primary" : "")
              }
              onClick={r.onOpen}
            >
              <Icon name="workspace_premium" />
              {t(r.state === "issued" ? "Ver certificado" : "Emitir")}
            </button>
          ) : (
            <button className="cw-btn cw-btn-sm" onClick={r.onGrades}>
              <Icon name="grading" />
              {t("Ver notas")}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/** One student of the class: correct their grades or attendance. */
function StudentDialog({ s }) {
  const { t } = useTranslation();
  return (
    <Dialog
      eyebrow={s.code}
      title={s.name}
      subtitle={
        <>
          <Chip c={s.chip} /> {t("Média F.")} {s.freq} · {t("Final")} {s.final}{" "}
          · {t("Presença")} {s.rate}
        </>
      }
      onClose={s.onClose}
      width={640}
      footer={
        <>
          <button className="cw-btn" onClick={s.onProfile}>
            <Icon name="person" />
            {t("Perfil do estudante")}
          </button>
          {s.canCert ? (
            <button className="cw-btn cw-btn-primary" onClick={s.onCert}>
              <Icon name="workspace_premium" />
              {t("Certificado")}
            </button>
          ) : null}
        </>
      }
    >
      <div className="cw-seg">
        {s.tabs.map((tab) => (
          <button
            key={tab.id}
            className={tab.active ? "cw-seg-on" : ""}
            onClick={tab.onClick}
          >
            <Icon name={tab.icon} />
            {t(tab.label)}
          </button>
        ))}
      </div>
      {s.isNotas ? (
        <div className="cw-sgrades">
          {s.missing ? (
            <div className="cw-note">
              <Icon name="pending" />
              {t("Por lançar")}: {s.missing}
            </div>
          ) : null}
          {s.groups.map((g) => (
            <div key={g.id} className="cw-sgroup">
              <div className="cw-sgroup-head">
                <strong>{g.label}</strong>
                {g.average !== "" ? (
                  <span className="cw-muted">
                    {t("Média")} {g.average}
                  </span>
                ) : null}
              </div>
              <div className="cw-sgroup-items">
                {g.items.map((item) => (
                  <label key={item.key} className="cw-sitem">
                    <span>{item.label}</span>
                    {item.applies ? (
                      <GradeInput
                        value={item.value}
                        onCommit={item.onCommit}
                        disabled={!s.canEdit}
                        label={g.label + " " + item.label}
                        group={"student-" + s.id}
                      />
                    ) : (
                      <small className="cw-muted">{t(item.note)}</small>
                    )}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="cw-sessions">
          {s.noSessions ? (
            <Empty text="Ainda sem aulas nesta turma." />
          ) : (
            s.sessions.map((session) => (
              <div key={session.date} className="cw-session">
                <span>{session.label}</span>
                <div
                  className="att-row-marks"
                  role="group"
                  aria-label={session.label}
                >
                  {session.opts.map((o) => (
                    <button
                      key={o.s}
                      className="att-mark"
                      onClick={o.onClick}
                      title={t(o.title)}
                      aria-pressed={o.on}
                      disabled={!s.canEdit}
                      style={{
                        borderColor: o.bd,
                        background: o.bg,
                        color: o.fg,
                      }}
                    >
                      {o.s}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </Dialog>
  );
}

/**
 * Turmas → turma: students, attendance, grades and certificates of one
 * class, with quick navigation between classes.
 */
export function ClassPage({ v }) {
  const cw = v.cw;
  if (!cw) return null;
  return (
    <div className="cw-page">
      <Header cw={cw} />
      {cw.isAlunos ? <StudentsTab cw={cw} /> : null}
      {cw.isPresencas ? (
        cw.empty ? (
          <Empty text={cw.emptyMsg} />
        ) : (
          <ClassAttendance a={cw.att} v={v} />
        )
      ) : null}
      {cw.isAvaliacoes ? <GradesTab cw={cw} /> : null}
      {cw.isCertificados ? <CertificatesTab cw={cw} /> : null}
      {cw.student ? <StudentDialog s={cw.student} /> : null}
      {cw.certificate ? <CertificateDialog c={cw.certificate} /> : null}
    </div>
  );
}
