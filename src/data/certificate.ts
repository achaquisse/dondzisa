import { pdfText, safeFileName } from "./reportExport.ts";
import { gradeLabel } from "./assessment.ts";

/**
 * Course completion certificates: what the centre customises (Definições →
 * Certificados), the text with its placeholders and the PDF.
 *
 * The settings live in the centre settings (`cs`, keys `cert*`); empty
 * fields use the defaults below. The issued certificate (number, date and
 * deliveries) is kept with the student's grades in the class
 * (grade-entries → `certificate`).
 */

export const CERT_LAYOUTS = [
  ["classico", "Clássico", "Moldura dupla e letra serifada, centrado"],
  ["moderno", "Moderno", "Faixa de cor no topo, alinhado à esquerda"],
  ["minimalista", "Minimalista", "Sem moldura, linhas finas e muito espaço"],
] as const;

export type CertLayout = (typeof CERT_LAYOUTS)[number][0];

export const CERT_ACCENTS = [
  "#D9123F",
  "#1D4489",
  "#1E6B43",
  "#8A4B00",
  "#6B2FA3",
  "#1F1A1C",
] as const;

/** The placeholders the certificate text may use. */
export const CERT_PLACEHOLDERS = [
  ["{estudante}", "Nome do estudante"],
  ["{codigo}", "Código do estudante"],
  ["{curso}", "Curso"],
  ["{turma}", "Turma / nível"],
  ["{inicio}", "Data de início da turma"],
  ["{fim}", "Data de fim da turma"],
  ["{nota}", "Nota final"],
  ["{centro}", "Nome da instituição"],
] as const;

export const DEFAULT_CERT_TEXT =
  "Certifica-se que {estudante} concluiu com aproveitamento o curso de " +
  "{curso} ({turma}), frequentado de {inicio} a {fim}, tendo obtido a " +
  "classificação final de {nota} valores.";

export type CertificateSettings = {
  layout: CertLayout;
  title: string;
  text: string;
  accent: string;
  showGrade: boolean;
  /** Certificate logo; empty uses the receipt logo. */
  logo: string;
  signer1Name: string;
  signer1Role: string;
  signer2Name: string;
  signer2Role: string;
  footer: string;
};

export const CERT_DEFAULTS: CertificateSettings = {
  layout: "classico",
  title: "Certificado de Conclusão",
  text: DEFAULT_CERT_TEXT,
  accent: CERT_ACCENTS[0],
  showGrade: true,
  logo: "",
  signer1Name: "",
  signer1Role: "Direcção Pedagógica",
  signer2Name: "",
  signer2Role: "Professor",
  footer: "",
};

/** Centre-settings keys of each certificate setting. */
export const CERT_SETTING_KEYS: Record<keyof CertificateSettings, string> = {
  layout: "certLayout",
  title: "certTitle",
  text: "certText",
  accent: "certAccent",
  showGrade: "certShowGrade",
  logo: "certLogo",
  signer1Name: "certSigner1Name",
  signer1Role: "certSigner1Role",
  signer2Name: "certSigner2Name",
  signer2Role: "certSigner2Role",
  footer: "certFooter",
};

/** Limits of the text settings (characters). */
export const CERT_LIMITS = {
  title: 80,
  text: 600,
  signer: 80,
  footer: 240,
};

const HEX = /^#[0-9A-Fa-f]{6}$/;

/** The certificate settings of a centre (`cs`), completed with defaults. */
export function certificateSettings(
  cs: Record<string, unknown> | undefined,
): CertificateSettings {
  const get = (key: keyof CertificateSettings) => cs?.[CERT_SETTING_KEYS[key]];
  const str = (key: keyof CertificateSettings, keepEmpty = false) => {
    const value = get(key);
    if (typeof value !== "string") return CERT_DEFAULTS[key] as string;
    return keepEmpty || value.trim() ? value : (CERT_DEFAULTS[key] as string);
  };
  const layout = get("layout");
  const accent = get("accent");
  return {
    layout: CERT_LAYOUTS.some(([id]) => id === layout)
      ? (layout as CertLayout)
      : CERT_DEFAULTS.layout,
    title: str("title"),
    text: str("text"),
    accent:
      typeof accent === "string" && HEX.test(accent)
        ? accent
        : CERT_DEFAULTS.accent,
    showGrade: get("showGrade") !== false,
    logo: str("logo", true),
    signer1Name: str("signer1Name", true),
    signer1Role: str("signer1Role", true),
    signer2Name: str("signer2Name", true),
    signer2Role: str("signer2Role", true),
    footer: str("footer", true),
  };
}

/** Problems with certificate settings being saved ("" when valid). */
export function certificateSettingsError(s: CertificateSettings): string {
  if (s.title.trim().length < 3) return "Indique o título do certificado";
  if (s.title.length > CERT_LIMITS.title)
    return "O título tem no máximo " + CERT_LIMITS.title + " caracteres";
  if (s.text.trim().length < 20) return "Escreva o texto do certificado";
  if (s.text.length > CERT_LIMITS.text)
    return "O texto tem no máximo " + CERT_LIMITS.text + " caracteres";
  if (!s.text.includes("{estudante}"))
    return "O texto deve incluir {estudante}";
  const unknown = (s.text.match(/\{[^}]*\}/g) || []).find(
    (token) => !CERT_PLACEHOLDERS.some(([key]) => key === token),
  );
  if (unknown) return "Marcador desconhecido no texto: " + unknown;
  for (const value of [
    s.signer1Name,
    s.signer1Role,
    s.signer2Name,
    s.signer2Role,
  ])
    if (value.length > CERT_LIMITS.signer)
      return (
        "Nomes e cargos têm no máximo " + CERT_LIMITS.signer + " caracteres"
      );
  if (s.footer.length > CERT_LIMITS.footer)
    return "O rodapé tem no máximo " + CERT_LIMITS.footer + " caracteres";
  if (!HEX.test(s.accent)) return "Escolha uma cor válida";
  return "";
}

const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

/** "2 de dezembro de 2026" */
export function longDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!match) return iso || "";
  return (
    Number(match[3]) + " de " + MONTHS[Number(match[2]) - 1] + " de " + match[1]
  );
}

export type CertificateDocument = {
  number: string;
  /** Issue date (ISO). */
  date: string;
  student: { name: string; code?: string };
  course: string;
  className: string;
  /** Class period (ISO dates). */
  start: string;
  end: string;
  grade: number | null;
  centre: { name: string; city?: string; logo?: string };
  settings: CertificateSettings;
};

/** The certificate text with its placeholders filled in. */
export function certificateText(doc: CertificateDocument): string {
  const values: Record<string, string> = {
    "{estudante}": doc.student.name,
    "{codigo}": doc.student.code || "",
    "{curso}": doc.course,
    "{turma}": doc.className,
    "{inicio}": longDate(doc.start),
    "{fim}": longDate(doc.end),
    "{nota}": gradeLabel(doc.grade),
    "{centro}": doc.centre.name,
  };
  return doc.settings.text
    .replace(/\{[^}]*\}/g, (token) => values[token] ?? token)
    .replace(/\s+/g, " ")
    .trim();
}

/** "Maputo, 2 de dezembro de 2026" */
export const certificatePlaceDate = (doc: CertificateDocument) =>
  [doc.centre.city, longDate(doc.date)].filter(Boolean).join(", ");

export const certificateFileName = (
  doc: Pick<CertificateDocument, "number" | "student">,
) =>
  safeFileName(
    "certificado-" + doc.number.replace("/", "-") + "-" + doc.student.name,
  ) + ".pdf";

/**
 * The next certificate number of `year` ("2026/12"), after every number
 * already issued (`certificates`: the issued certificates of the centre).
 */
export function nextCertificateNumber(
  certificates: Iterable<{ no?: unknown } | null | undefined>,
  year: string,
): string {
  let last = 0;
  for (const cert of certificates) {
    const match = /^(\d{4})\/(\d+)$/.exec(String(cert?.no ?? ""));
    if (match && match[1] === year) last = Math.max(last, Number(match[2]));
  }
  return year + "/" + (last + 1);
}

const rgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

const INK: [number, number, number] = [31, 26, 28];
const MUTED: [number, number, number] = [110, 102, 104];
const LINE: [number, number, number] = [214, 206, 208];

/** Builds the certificate as an A4 landscape PDF. */
export async function certificatePdf(doc: CertificateDocument): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
  const W = pdf.internal.pageSize.getWidth();
  const H = pdf.internal.pageSize.getHeight();
  const s = doc.settings;
  const accent = rgb(s.accent);
  const layout = s.layout;
  const serif = layout === "classico" ? "times" : "helvetica";
  const centred = layout === "classico";
  const margin = layout === "minimalista" ? 72 : 64;
  const x = centred ? W / 2 : margin;
  const align = centred ? "center" : "left";
  const textWidth = centred ? W - 2 * 120 : W - 2 * margin - 40;

  const logo = s.logo || doc.centre.logo || "";
  const drawLogo = (lx: number, ly: number, maxW: number, maxH: number) => {
    if (!/^data:image\/(png|jpeg);base64,/.test(logo)) return 0;
    try {
      const props = pdf.getImageProperties(logo);
      const scale = Math.min(maxW / props.width, maxH / props.height);
      const w = props.width * scale,
        h = props.height * scale;
      const left = lx === -1 ? (W - w) / 2 : lx === -2 ? W - margin - w : lx;
      pdf.addImage(
        logo,
        logo.startsWith("data:image/png") ? "PNG" : "JPEG",
        left,
        ly,
        w,
        h,
      );
      return h;
    } catch {
      return 0; // An unreadable logo is left out.
    }
  };

  let y: number;
  if (layout === "classico") {
    pdf.setDrawColor(...accent);
    pdf.setLineWidth(2.5);
    pdf.rect(22, 22, W - 44, H - 44);
    pdf.setLineWidth(0.8);
    pdf.rect(31, 31, W - 62, H - 62);
    pdf.setFillColor(...accent);
    for (const [cx, cy] of [
      [31, 31],
      [W - 31, 31],
      [31, H - 31],
      [W - 31, H - 31],
    ])
      pdf.rect(cx - 4, cy - 4, 8, 8, "F");
    const h = drawLogo(-1, 52, 150, 58);
    y = 52 + (h ? h + 18 : 6);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(...MUTED);
    pdf.text(pdfText(doc.centre.name.toUpperCase()), W / 2, y, {
      align: "center",
      charSpace: 1.5,
    });
    y += 46;
  } else if (layout === "moderno") {
    pdf.setFillColor(...accent);
    pdf.rect(0, 0, W, 104, "F");
    pdf.setFillColor(255, 255, 255);
    let left = margin;
    if (/^data:image\/(png|jpeg);base64,/.test(logo)) {
      pdf.roundedRect(margin - 10, 22, 130, 60, 8, 8, "F");
      const h = drawLogo(margin, 28, 110, 48);
      if (h) left = margin + 140;
    }
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(16);
    pdf.setTextColor(255, 255, 255);
    pdf.text(pdfText(doc.centre.name), left, 58);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.text(pdfText("Nº " + doc.number), W - margin, 58, { align: "right" });
    y = 168;
  } else {
    const h = drawLogo(-2, 56, 120, 46);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(...INK);
    pdf.text(pdfText(doc.centre.name), margin, 70);
    y = Math.max(150, 56 + h + 60);
  }

  // Title
  pdf.setFont(serif, "bold");
  pdf.setFontSize(layout === "classico" ? 34 : 30);
  pdf.setTextColor(...(layout === "minimalista" ? INK : accent));
  const titleText = layout === "classico" ? s.title.toUpperCase() : s.title;
  pdf.text(pdfText(titleText), x, y, { align, maxWidth: W - 2 * margin });
  y += 16;
  if (layout !== "moderno") {
    pdf.setDrawColor(...accent);
    pdf.setLineWidth(layout === "minimalista" ? 0.8 : 1.2);
    if (centred) pdf.line(W / 2 - 60, y, W / 2 + 60, y);
    else pdf.line(margin, y, margin + 80, y);
  }
  y += 34;

  // Student name, then the text
  pdf.setFont(serif, layout === "classico" ? "bolditalic" : "bold");
  pdf.setFontSize(24);
  pdf.setTextColor(...INK);
  pdf.text(pdfText(doc.student.name), x, y, { align });
  y += 30;
  pdf.setFont(serif, "normal");
  pdf.setFontSize(layout === "classico" ? 13.5 : 12.5);
  pdf.setTextColor(...INK);
  const lines = pdf.splitTextToSize(pdfText(certificateText(doc)), textWidth);
  pdf.text(lines, x, y, { align, lineHeightFactor: 1.5 });
  y += lines.length * 19 + 10;

  if (s.showGrade && doc.grade !== null) {
    const label = gradeLabel(doc.grade) + " valores";
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    const w = pdf.getTextWidth(label) + 34;
    const bx = centred ? W / 2 - w / 2 : margin;
    pdf.setDrawColor(...accent);
    pdf.setLineWidth(1);
    pdf.roundedRect(bx, y, w, 26, 13, 13, "S");
    pdf.setTextColor(...accent);
    pdf.text(label, bx + w / 2, y + 17, { align: "center" });
    y += 40;
  }

  // Place and date
  pdf.setFont(serif, "normal");
  pdf.setFontSize(11);
  pdf.setTextColor(...MUTED);
  pdf.text(pdfText(certificatePlaceDate(doc)), x, Math.max(y + 6, H - 150), {
    align,
  });

  // Signatures
  const signers = [
    [s.signer1Name, s.signer1Role],
    [s.signer2Name, s.signer2Role],
  ].filter(([name, role]) => name.trim() || role.trim());
  const lineY = H - 92;
  const slotW = 190;
  const slots =
    signers.length === 2
      ? centred
        ? [W / 2 - 150, W / 2 + 150]
        : [margin + slotW / 2, margin + slotW * 1.5 + 50]
      : [centred ? W / 2 : margin + slotW / 2];
  signers.forEach(([name, role], i) => {
    const cx = slots[i];
    pdf.setDrawColor(...LINE);
    pdf.setLineWidth(0.8);
    pdf.line(cx - slotW / 2, lineY, cx + slotW / 2, lineY);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(...INK);
    if (name.trim())
      pdf.text(pdfText(name), cx, lineY + 14, { align: "center" });
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(...MUTED);
    if (role.trim())
      pdf.text(pdfText(role), cx, lineY + (name.trim() ? 27 : 14), {
        align: "center",
      });
  });

  // Footer: number and the centre's line
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(...MUTED);
  const foot = [
    layout === "moderno" ? "" : "Certificado Nº " + doc.number,
    s.footer,
  ]
    .filter(Boolean)
    .join("  ·  ");
  if (foot)
    pdf.text(pdfText(foot), W / 2, H - (layout === "classico" ? 42 : 34), {
      align: "center",
      maxWidth: W - 2 * margin,
    });
  return pdf.output("blob");
}
