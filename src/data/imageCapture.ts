import { MAX_SCAN_PAGE_BYTES } from "./documentScan.ts";

export class ImageCaptureError extends Error {
  reason: "type" | "size" | "decode";

  constructor(reason: "type" | "size" | "decode") {
    super(reason);
    this.name = "ImageCaptureError";
    this.reason = reason;
  }
}

export const imageCaptureMessage = (error: unknown) =>
  error instanceof ImageCaptureError && error.reason === "size"
    ? "A imagem excede 10 MB"
    : error instanceof ImageCaptureError && error.reason === "type"
      ? "Seleccione uma imagem (JPG, PNG ou WebP)"
      : "Não foi possível abrir a imagem";

export const dataUrlPayload = (dataUrl: string) => {
  const comma = dataUrl.indexOf(",");
  const meta = dataUrl.slice(5, comma);
  return {
    content_type: meta.split(";")[0] || "image/jpeg",
    data: dataUrl.slice(comma + 1),
  };
};

export function loadImageFile(
  file: File,
  maxSide: number,
  quality = 0.85,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type))
      return reject(new ImageCaptureError("type"));
    if (file.size > MAX_SCAN_PAGE_BYTES)
      return reject(new ImageCaptureError("size"));
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      const width = image.naturalWidth,
        height = image.naturalHeight;
      if (!width || !height) return reject(new ImageCaptureError("decode"));
      const scale = Math.min(1, maxSide / Math.max(width, height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext("2d");
      if (!context) return reject(new ImageCaptureError("decode"));
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new ImageCaptureError("decode"));
    };
    image.src = url;
  });
}
