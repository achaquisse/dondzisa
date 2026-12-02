import { pdfText, safeFileName } from "./reportExport.ts";
import { whatsappChatUrl, whatsappNumber } from "./receiptDelivery.ts";

/** Everything printed on a payment receipt. */
export type ReceiptDocument = {
  number: string;
  amount: string;
  item: string;
  centre: {
    name: string;
    city?: string;
    address?: string;
    phone?: string;
    email?: string;
    taxId?: string;
    /** Line printed at the foot of the receipt. */
    footer?: string;
    /** Logo as a PNG or JPEG data URL. */
    logo?: string;
  };
  student: { name: string; code?: string; phone?: string; turma?: string };
  guardian?: { name?: string; phone?: string };
  /** Label/value pairs: date, reference, due date, discount, registered by… */
  rows: Array<{ k: string; v: string }>;
  /** Delivery lines printed under the details ("Enviado por email para…"). */
  deliveries?: string[];
};

const BRAND: [number, number, number] = [217, 18, 63];
const INK: [number, number, number] = [31, 26, 28];
const MUTED: [number, number, number] = [110, 102, 104];
const LINE: [number, number, number] = [236, 231, 232];
const PAID_BG: [number, number, number] = [243, 250, 246];
const PAID_FG: [number, number, number] = [30, 107, 67];

export const receiptFileName = (
  doc: Pick<ReceiptDocument, "number" | "student">,
) =>
  safeFileName(
    "recibo-" + doc.number.replace("/", "-") + "-" + doc.student.name,
  ) + ".pdf";

/** Builds the receipt as an A5 PDF. */
export async function receiptPdf(doc: ReceiptDocument): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "pt", format: "a5" });
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  const margin = 32;
  const right = width - margin;

  pdf.setFillColor(...BRAND);
  pdf.rect(0, 0, width, 6, "F");

  // Centre (with its logo on the left, when it has one)
  let left = margin;
  let logoBottom = 0;
  const logo = doc.centre.logo;
  if (logo && /^data:image\/(png|jpeg);base64,/.test(logo)) {
    try {
      const props = pdf.getImageProperties(logo);
      const maxW = 72,
        maxH = 40;
      const scale = Math.min(maxW / props.width, maxH / props.height);
      const w = props.width * scale,
        h = props.height * scale;
      pdf.addImage(
        logo,
        logo.startsWith("data:image/png") ? "PNG" : "JPEG",
        margin,
        22,
        w,
        h,
      );
      left = margin + w + 10;
      logoBottom = 22 + h;
    } catch {
      // An unreadable logo is left out.
    }
  }
  pdf.setTextColor(...INK);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  // The name wraps before the receipt number on the right.
  const nameLines: string[] = pdf.splitTextToSize(
    pdfText(doc.centre.name),
    right - 96 - left,
  );
  pdf.text(nameLines, left, 36, { lineHeightFactor: 1.1 });
  const top = 49 + (nameLines.length - 1) * 14;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(...MUTED);
  const centreLines = [
    [doc.centre.address, doc.centre.city].filter(Boolean).join(" · "),
    [doc.centre.phone, doc.centre.email].filter(Boolean).join(" · "),
    doc.centre.taxId ? "NUIT " + doc.centre.taxId : "",
  ].filter(Boolean);
  centreLines.forEach((line, i) => pdf.text(pdfText(line), left, top + i * 10));

  // Receipt number
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10);
  pdf.setTextColor(...BRAND);
  pdf.text("RECIBO", right, 30, { align: "right" });
  pdf.setTextColor(...INK);
  pdf.setFontSize(12);
  pdf.text("Nº " + pdfText(doc.number), right, 45, { align: "right" });

  let y = Math.max(top + centreLines.length * 10, logoBottom + 10) + 14;

  // Amount box
  pdf.setFillColor(...PAID_BG);
  pdf.roundedRect(margin, y, width - 2 * margin, 66, 10, 10, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.setTextColor(...PAID_FG);
  pdf.text("PAGO", width / 2, y + 17, { align: "center" });
  pdf.setFontSize(20);
  pdf.setTextColor(...INK);
  pdf.text(pdfText(doc.amount), width / 2, y + 40, { align: "center" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(...MUTED);
  pdf.text(pdfText(doc.item), width / 2, y + 55, { align: "center" });
  y += 84;

  // Student
  const section = (title: string) => {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(...BRAND);
    pdf.text(title, margin, y);
    y += 6;
  };
  const row = (k: string, v: string) => {
    pdf.setDrawColor(...LINE);
    pdf.setLineWidth(0.5);
    pdf.line(margin, y, right, y);
    y += 13;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(...MUTED);
    pdf.text(pdfText(k), margin, y);
    pdf.setTextColor(...INK);
    const value = pdf.splitTextToSize(pdfText(v || "—"), width / 2 - margin);
    pdf.text(value, right, y, { align: "right" });
    y += 6 + (value.length - 1) * 11;
  };
  section("ESTUDANTE");
  row("Nome", doc.student.name);
  if (doc.student.code) row("Código", doc.student.code);
  if (doc.student.turma) row("Turma", doc.student.turma);
  if (doc.student.phone) row("Contacto", doc.student.phone);
  if (doc.guardian?.name) row("Encarregado", doc.guardian.name);
  if (doc.guardian?.phone) row("Contacto do encarregado", doc.guardian.phone);
  y += 12;

  section("TRANSACÇÃO");
  for (const r of doc.rows) {
    if (y > height - 70) {
      pdf.addPage();
      y = margin;
    }
    row(r.k, r.v);
  }

  if (doc.deliveries?.length) {
    y += 12;
    section("ENVIO DO RECIBO");
    for (const line of doc.deliveries) row("", line);
  }

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7);
  pdf.setTextColor(...MUTED);
  if (doc.centre.footer) {
    const footer = pdf.splitTextToSize(
      pdfText(doc.centre.footer),
      width - 2 * margin,
    );
    pdf.text(footer, margin, height - 32 - (footer.length - 1) * 9);
  }
  pdf.text(
    pdfText(
      "Documento gerado em " +
        new Date().toLocaleString("pt-PT") +
        " · " +
        doc.centre.name,
    ),
    margin,
    height - 20,
  );
  return pdf.output("blob");
}

/** The PDF as base64 (no data: prefix), for direct delivery. */
export async function blobBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Shares the receipt PDF as a file attachment. Phones (and browsers with the
 * Web Share API for files) open the system share sheet, where WhatsApp
 * receives the PDF as an attachment. Elsewhere the PDF is downloaded and
 * WhatsApp (app or Web) opens on the contact's chat so it can be attached.
 *
 * Returns "shared", "cancelled" or "downloaded".
 */
export async function shareReceiptFile(
  blob: Blob,
  fileName: string,
  phone: string,
  message: string,
): Promise<"shared" | "cancelled" | "downloaded"> {
  const file = new File([blob], fileName, { type: "application/pdf" });
  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: fileName, text: message });
      return "shared";
    } catch (error) {
      if ((error as DOMException)?.name === "AbortError") return "cancelled";
      // Fall through to the download when the share sheet fails.
    }
  }
  saveBlob(blob, fileName);
  const url = whatsappNumber(phone)
    ? whatsappChatUrl(phone, message)
    : "https://wa.me/?text=" + encodeURIComponent(message);
  window.open(url, "_blank", "noopener");
  return "downloaded";
}
