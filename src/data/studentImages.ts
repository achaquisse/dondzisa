import { dataUrlPayload } from "./imageCapture.ts";
import { documentSides } from "./documentScan.ts";
import type { StudentImageChange } from "./resources.ts";

export type CapturedDocument = {
  id: string;
  name: string;
  meta: string;
  st: string;
  documentType: string;
  side: string;
  capturedAt: string;
  confidence?: number;
  validUntil?: string;
};

export function capturedStudentImages(
  studentId: string,
  capture: {
    photo?: string | null;
    cap?: Record<string, string>;
    docType?: string;
    ocr?: number;
    ocrConf?: number;
    form?: { biValid?: string };
  },
  now = new Date().toISOString(),
) {
  const documentType = capture.docType || "bi";
  const label =
    {
      bi: "BI",
      carta: "Carta de condução",
      eleitor: "Cartão de eleitor",
      outro: "Documento",
    }[documentType] || documentType;
  const documents: CapturedDocument[] = [];
  const images: StudentImageChange[] = [];
  if (capture.photo)
    images.push({ studentId, image: dataUrlPayload(capture.photo) });
  for (const side of documentSides(documentType)) {
    const url = capture.cap?.[side];
    if (!url) continue;
    const id = `d${crypto.randomUUID().replaceAll("-", "")}`;
    const confidence = capture.ocr === 2 ? capture.ocrConf : undefined;
    documents.push({
      id,
      name: `${label} · ${side === "back" ? "verso" : "frente"}`,
      meta:
        confidence === undefined
          ? "Imagem capturada"
          : `Lido por OCR · ${confidence}% confiança`,
      st: "ok",
      documentType,
      side,
      capturedAt: now,
      ...(confidence === undefined ? {} : { confidence }),
      ...(capture.form?.biValid ? { validUntil: capture.form.biValid } : {}),
    });
    images.push({ studentId, documentId: id, image: dataUrlPayload(url) });
  }
  return { documents, images };
}
