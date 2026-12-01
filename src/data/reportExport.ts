// Exports a report, as shown on screen, to Excel (.xlsx) or PDF.
// The libraries are loaded on first use so they stay out of the main bundle.

export type ExportCell = string | number | null | undefined;

export type ExportSection =
  | {
      kind: "kpis";
      title: string;
      rows: { label: string; value: ExportCell; note?: string }[];
    }
  | {
      kind: "table";
      title: string;
      columns: string[];
      rows: ExportCell[][];
    };

export type ExportDocument = {
  /** Report name, e.g. "Facturação". */
  title: string;
  /** Centre and period, e.g. "Omniscience School · Matola · Abr – Set 2026". */
  subtitle: string;
  /** File name without extension. */
  fileName: string;
  sections: ExportSection[];
};

// ---------------------------------------------------------------------------
// Values: the screen shows formatted text; spreadsheets want numbers.
// ---------------------------------------------------------------------------

const SPACES = /[\s  ]/g;

export type ParsedCell =
  | { kind: "money"; value: number }
  | { kind: "percent"; value: number }
  | { kind: "number"; value: number }
  | { kind: "text"; value: string };

/** "31 350 MTn" → money, "57,1%" → percent, "12" → number, anything else → text. */
export function parseCell(cell: ExportCell): ParsedCell {
  if (typeof cell === "number")
    return Number.isFinite(cell)
      ? { kind: "number", value: cell }
      : { kind: "text", value: "" };
  const text = String(cell ?? "").trim();
  const compact = text.replace(SPACES, "").replace(/[−–]/g, "-");
  let match = /^([+-]?\d+(?:,\d+)?)MTn$/.exec(compact);
  if (match)
    return { kind: "money", value: Number(match[1].replace(",", ".")) };
  match = /^([+-]?\d+(?:,\d+)?)%$/.exec(compact);
  if (match)
    return {
      kind: "percent",
      // Rounded so 57,1% is 0.571, not 0.5710000000000001.
      value: Math.round(Number(match[1].replace(",", ".")) * 1e4) / 1e6,
    };
  if (/^[+-]?\d+(?:,\d+)?$/.test(compact))
    return { kind: "number", value: Number(compact.replace(",", ".")) };
  return { kind: "text", value: text };
}

/** File names without characters operating systems reject. */
export function safeFileName(name: string) {
  return (
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^\w\s.-]+/g, " ")
      .trim()
      .replace(/\s+/g, "-")
      .toLowerCase() || "relatorio"
  );
}

/** Excel sheet names: at most 31 characters, unique, none of []:*?/\ */
export function sheetNames(titles: string[]) {
  const used = new Set<string>();
  return titles.map((title) => {
    const base = (title.replace(/[[\]:*?/\\]/g, " ").trim() || "Folha").slice(
      0,
      31,
    );
    let name = base;
    for (let n = 2; used.has(name.toLowerCase()); n++) {
      const suffix = " " + n;
      name = base.slice(0, 31 - suffix.length) + suffix;
    }
    used.add(name.toLowerCase());
    return name;
  });
}

// ---------------------------------------------------------------------------
// Excel
// ---------------------------------------------------------------------------

const MONEY_FORMAT = '#,##0 "MTn"';
const PERCENT_FORMAT = "0.0%";

function xlsxCell(cell: ExportCell, bold = false) {
  const parsed = parseCell(cell);
  const style = bold ? { fontWeight: "bold" as const } : {};
  if (parsed.kind === "text")
    return { value: parsed.value, type: String, ...style };
  return {
    value: parsed.value,
    type: Number,
    ...(parsed.kind === "money" ? { format: MONEY_FORMAT } : {}),
    ...(parsed.kind === "percent" ? { format: PERCENT_FORMAT } : {}),
    ...style,
  };
}

const header = (text: string) => ({
  value: text,
  type: String,
  fontWeight: "bold" as const,
  backgroundColor: "#F4F0F1",
});

export async function downloadXlsx(doc: ExportDocument) {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const tables = doc.sections.filter((section) => section.kind === "table");
  const kpis = doc.sections.filter((section) => section.kind === "kpis");
  const withSummary = kpis.length > 0;
  const names = sheetNames([
    ...(withSummary ? ["Resumo"] : []),
    ...tables.map((table) => table.title),
  ]);
  const summary: any[][] = [
    [{ value: doc.title, type: String, fontWeight: "bold", fontSize: 14 }],
    [{ value: doc.subtitle, type: String }],
    [],
  ];
  for (const section of kpis) {
    summary.push([header(section.title), header("Valor"), header("Nota")]);
    for (const row of section.rows)
      summary.push([
        { value: row.label, type: String },
        xlsxCell(row.value, true),
        { value: row.note ?? "", type: String },
      ]);
    summary.push([]);
  }
  const offset = withSummary ? 1 : 0;
  const sheets = [
    ...(withSummary
      ? [
          {
            sheet: names[0],
            data: summary,
            columns: [{ width: 34 }, { width: 20 }, { width: 44 }],
          },
        ]
      : []),
    ...tables.map((table, index) => ({
      sheet: names[index + offset],
      data: [
        table.columns.map(header),
        ...table.rows.map((row) => row.map((cell) => xlsxCell(cell))),
      ],
      columns: table.columns.map((_, column) => ({
        width: Math.min(
          48,
          Math.max(
            12,
            ...[
              table.columns[column],
              ...table.rows.map((row) => row[column]),
            ].map((cell) => String(cell ?? "").length + 2),
          ),
        ),
      })),
    })),
  ];
  await writeXlsxFile(sheets as any).toFile(`${doc.fileName}.xlsx`);
}

// ---------------------------------------------------------------------------
// PDF
// ---------------------------------------------------------------------------

/** Standard PDF fonts cover Latin-1: map the few typographic characters they lack. */
export const pdfText = (value: ExportCell) =>
  String(value ?? "")
    .replace(/[   ]/g, " ")
    .replace(/−/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...");

const BRAND: [number, number, number] = [217, 18, 63];
const INK: [number, number, number] = [31, 26, 28];
const MUTED: [number, number, number] = [110, 102, 104];

export async function downloadPdf(doc: ExportDocument) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 40;
  const width = pdf.internal.pageSize.getWidth();
  pdf.setFillColor(...BRAND);
  pdf.rect(0, 0, width, 6, "F");
  pdf.setTextColor(...INK);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.text(pdfText(doc.title), margin, 46);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(...MUTED);
  // Long subtitles (centre · course · schedule · teacher) wrap to the page width.
  const subtitle = pdf.splitTextToSize(
    pdfText(doc.subtitle),
    width - 2 * margin,
  );
  pdf.text(subtitle, margin, 64);
  let y = 64 + subtitle.length * 12 + 8;
  const lastY = () => (pdf as any).lastAutoTable?.finalY ?? y;
  for (const section of doc.sections) {
    if (y > pdf.internal.pageSize.getHeight() - 120) {
      pdf.addPage();
      y = margin;
    }
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.setTextColor(...INK);
    pdf.text(pdfText(section.title), margin, y);
    const common = {
      startY: y + 8,
      margin: { left: margin, right: margin },
      styles: {
        font: "helvetica",
        fontSize: 9,
        cellPadding: 5,
        textColor: INK,
        lineColor: [236, 231, 232] as [number, number, number],
        lineWidth: 0.5,
      },
      headStyles: {
        fillColor: [244, 240, 241] as [number, number, number],
        textColor: INK,
        fontStyle: "bold" as const,
      },
      alternateRowStyles: {
        fillColor: [251, 250, 250] as [number, number, number],
      },
    };
    if (section.kind === "kpis")
      autoTable(pdf, {
        ...common,
        head: [["Indicador", "Valor", "Nota"]],
        body: section.rows.map((row) => [
          pdfText(row.label),
          pdfText(row.value),
          pdfText(row.note ?? ""),
        ]),
        columnStyles: { 1: { fontStyle: "bold" } },
      });
    else {
      // Numeric columns ("—" counts as empty) are right-aligned, header included.
      const numeric = new Set(
        section.columns
          .map((_, column) => column)
          .filter(
            (column) =>
              column > 0 &&
              section.rows.every((row) => {
                const cell = row[column];
                return (
                  cell === "—" || cell === "" || parseCell(cell).kind !== "text"
                );
              }),
          ),
      );
      autoTable(pdf, {
        ...common,
        head: [section.columns.map(pdfText)],
        body: section.rows.length
          ? section.rows.map((row) => row.map(pdfText))
          : [
              [
                {
                  content: "Sem dados no período",
                  colSpan: section.columns.length,
                  styles: { textColor: MUTED, halign: "center" as const },
                },
              ],
            ],
        didParseCell: (data) => {
          if (numeric.has(data.column.index)) data.cell.styles.halign = "right";
        },
      });
    }
    y = lastY() + 26;
  }
  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    pdf.setPage(page);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(...MUTED);
    const footer = `${pdfText(doc.title)} · gerado em ${new Date().toLocaleDateString("pt-PT")} · página ${page} de ${pages}`;
    pdf.text(footer, margin, pdf.internal.pageSize.getHeight() - 20);
  }
  pdf.save(`${doc.fileName}.pdf`);
}

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

/**
 * CSV for spreadsheets in Portuguese locales: ";" separators (the decimal
 * separator is ","), CRLF lines and a UTF-8 byte-order mark so accents open
 * correctly in Excel.
 */
export function toCsv(columns: string[], rows: ExportCell[][]) {
  const quote = (cell: ExportCell) => {
    const text = String(cell ?? "");
    return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return (
    "﻿" +
    [columns, ...rows].map((row) => row.map(quote).join(";")).join("\r\n") +
    "\r\n"
  );
}

export function downloadCsv(
  fileName: string,
  columns: string[],
  rows: ExportCell[][],
) {
  const url = URL.createObjectURL(
    new Blob([toCsv(columns, rows)], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
