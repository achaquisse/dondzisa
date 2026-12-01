import type { Worker } from "tesseract.js";
import { readDocument, readTSV } from "./documentReader.ts";
import type { PageImage, Rect } from "./documentReader.ts";

// Tesseract runs in the browser (WebAssembly). Models for Portuguese and
// English are downloaded once and cached by tesseract.js (IndexedDB).
const LANGUAGES = ["por", "eng"];

let worker: Promise<Worker> | null = null;
let queue: Promise<unknown> = Promise.resolve();

function getWorker(): Promise<Worker> {
  if (!worker) {
    worker = import("tesseract.js").then(({ createWorker }) =>
      createWorker(LANGUAGES),
    );
    worker.catch(() => {
      worker = null;
    });
  }
  return worker;
}

/** Tesseract workers run one job at a time; serialise PSM changes with them. */
function exclusive<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next.catch(() => undefined);
  return next;
}

async function loadBitmap(bytes: Uint8Array, type: string) {
  return createImageBitmap(new Blob([bytes as BlobPart], { type }));
}

async function cropToBlob(
  bitmap: ImageBitmap,
  area: Rect,
  scale = 1,
): Promise<Blob> {
  // Crops are read at their original size (scale 1): enlarging them made
  // Tesseract worse on the BI samples in .testdata.
  const width = area.x1 - area.x0;
  const height = area.y1 - area.y0;
  const canvas = new OffscreenCanvas(
    Math.round(width * scale),
    Math.round(height * scale),
  );
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D is not available.");
  context.imageSmoothingQuality = "high";
  context.drawImage(
    bitmap,
    area.x0,
    area.y0,
    width,
    height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return canvas.convertToBlob({ type: "image/png" });
}

async function pageImage(bytes: Uint8Array, type: string): Promise<PageImage> {
  const bitmap = await loadBitmap(bytes, type);
  // Tesseract's image loader has no WebP support: hand it PNG instead.
  const whole =
    type === "image/webp"
      ? await cropToBlob(bitmap, {
          x0: 0,
          y0: 0,
          x1: bitmap.width,
          y1: bitmap.height,
        })
      : new Blob([bytes as BlobPart], { type });
  return {
    width: bitmap.width,
    height: bitmap.height,
    async recognize(psm, crop) {
      const input = crop ? await cropToBlob(bitmap, crop) : whole;
      const tesseract = await getWorker();
      return exclusive(async () => {
        await tesseract.setParameters({ tessedit_pageseg_mode: psm as never });
        const { data } = await tesseract.recognize(input, {}, { tsv: true });
        return readTSV(data.tsv ?? "");
      });
    },
  };
}

/** Reads document pages with Tesseract; see documentReader.ts for the field rules. */
export async function readDocumentImages(
  documentType: string,
  pages: { side: string; type: string; bytes: Uint8Array }[],
) {
  const images = await Promise.all(
    pages.map(async (page) => ({
      side: page.side,
      image: await pageImage(page.bytes, page.type),
    })),
  );
  return readDocument(documentType, images);
}
