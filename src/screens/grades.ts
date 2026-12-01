import { safeFileName } from "../data/reportExport.ts";
import { sanitizeGrade } from "../data/inputRules.ts";
import type { Logic } from "../logic.ts";

/**
 * Grades screen: the class grade sheet and its export.
 *
 * Called by Logic.renderVals only while this part of the app is visible;
 * `ctx` carries the shared values it reads from the base view model.
 */
export function gradesView(this: Logic, ctx: Record<string, any>) {
  const { D, S, tn } = ctx;

  // grades
  const grStu = D.students.filter(
    (x) => x.turmas.includes(S.gradeTurma) && x.status !== "drop",
  );
  const gradeRows = grStu.map((x) => {
    const hh = this.h(x.id);
    const def = {
      t1: 9 + (hh % 9),
      t2: 8 + ((hh >> 2) % 10),
      tr: 11 + ((hh >> 3) % 8),
      ex: "",
    };
    const g = { ...def, ...(S.grades[S.gradeTurma + x.id] || {}) };
    const num = (v) => parseFloat(String(v).replace(",", "."));
    const freq = (num(g.t1) + num(g.t2) + num(g.tr)) / 3;
    const ex = num(g.ex);
    const fin = isNaN(ex) ? null : freq * 0.4 + ex * 0.6;
    const st =
      fin === null
        ? ["Aguarda exame", "#EEF0F4", "#4A5160"]
        : fin >= 10
          ? ["Aprovado", "#E6F4EC", "#1E6B43"]
          : ["Reprovado", "#FDECEF", "#B50F35"];
    return {
      _q: isNaN(freq) ? -1 : freq,
      _f: fin === null ? -1 : fin,
      name: x.name,
      freq: isNaN(freq) ? "—" : freq.toFixed(1).replace(".", ","),
      final: fin === null ? "—" : fin.toFixed(1).replace(".", ","),
      st: st[0],
      stBg: st[1],
      stFg: st[2],
      cells: ["t1", "t2", "tr", "ex"].map((f) => ({
        v: String(g[f]),
        onChange: (e) => {
          const v = sanitizeGrade(e.target.value);
          this.setState((stt) => {
            const key = stt.gradeTurma + x.id;
            return {
              grades: {
                ...stt.grades,
                [key]: { ...(stt.grades[key] || {}), [f]: v },
              },
            };
          });
        },
      })),
    };
  });
  const grdById = new Map(grStu.map((x, i) => [x.id, gradeRows[i]]));
  const grdP = grStu.length
    ? this.remotePager(
        "grd",
        "/classes/" + encodeURIComponent(S.gradeTurma) + "/students",
        {
          sort: this.sortParam(
            "grd",
            {
              name: "name",
              freq: "average_score",
              fin: "final_score",
              st: "result",
            },
            "name",
          ),
        },
        (item) => grdById.get(item.id),
      )
    : this.pager("grd", []);
  const grdHd = {
    name: this.hd("grd", "name", "Estudante", "name"),
    freq: this.hd("grd", "freq", "Média F.", "name"),
    fin: this.hd("grd", "fin", "Final", "name"),
    st: this.hd("grd", "st", "Resultado", "name"),
  };
  return {
    gradeRows: grdP.rows,
    grdPg: grdP.pg,
    grdHd,
    exportPauta: () => {
      const turma = this.turma(S.gradeTurma);
      const course = this.course(turma.course);
      this.exportDocument("pdf", {
        title: "Pauta · " + turma.name,
        subtitle: [
          tn.name + " · " + tn.city,
          course.name,
          [turma.days, turma.time].filter(Boolean).join(" · "),
          turma.prof ? "Professor: " + turma.prof : "",
        ]
          .filter(Boolean)
          .join(" · "),
        fileName: safeFileName("pauta-" + turma.name + "-" + turma.id),
        sections: [
          {
            kind: "table",
            title: grStu.length + " estudantes",
            columns: [
              "Estudante",
              "Código",
              "Teste 1",
              "Teste 2",
              "Trabalho",
              "Média F.",
              "Exame",
              "Final",
              "Resultado",
            ],
            rows: grStu.map((x, i) => {
              const row = gradeRows[i];
              const [t1, t2, tr, ex] = row.cells.map((c) => c.v || "—");
              return [
                row.name,
                x.code || "",
                t1,
                t2,
                tr,
                row.freq,
                ex,
                row.final,
                row.st,
              ];
            }),
          },
        ],
      });
    },
  };
}
