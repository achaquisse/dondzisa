import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { logError } from "../data/errors.ts";
import { css } from "../style.ts";

/** Card documents (BI, carta) are ISO/IEC 7810 ID-1: 85.6 × 54 mm. */
const CARD_RATIO = 1.586;

type Guide = { x: number; y: number; w: number; h: number };

/**
 * The capture guide inside a `width` × `height` viewport: a card for a
 * document, a portrait oval for the student's photo.
 */
function guideRect(width: number, height: number, photo: boolean): Guide {
  if (photo) {
    const h = Math.min(height * 0.72, (width * 0.7 * 4) / 3);
    const w = (h * 3) / 4;
    return { x: (width - w) / 2, y: (height - h) / 2, w, h };
  }
  const w = Math.min(width * 0.86, height * 0.72 * CARD_RATIO);
  const h = w / CARD_RATIO;
  return { x: (width - w) / 2, y: (height - h) / 2, w, h };
}

const cameraError = (error: unknown) => {
  const name = (error as { name?: string })?.name;
  if (name === "NotAllowedError" || name === "SecurityError")
    return "O acesso à câmara foi recusado. Autorize a câmara no navegador ou carregue uma imagem.";
  if (name === "NotFoundError" || name === "OverconstrainedError")
    return "Nenhuma câmara encontrada neste dispositivo. Carregue uma imagem.";
  if (name === "NotReadableError")
    return "A câmara está a ser usada por outra aplicação.";
  return "Não foi possível abrir a câmara. Carregue uma imagem.";
};

/**
 * Full-screen live camera with a framing guide. The frame inside the guide
 * (with a small margin) is captured, previewed and handed to `onFile` as a
 * JPEG; a file can be uploaded instead when no camera is available.
 */
export function CameraCapture({
  title,
  photo,
  onFile,
  onClose,
}: {
  title: string;
  photo: boolean;
  onFile: (file: File) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const video = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [facing, setFacing] = useState<"user" | "environment">(
    photo ? "user" : "environment",
  );
  const [cameras, setCameras] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [shot, setShot] = useState<{ url: string; blob: Blob } | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [flash, setFlash] = useState(0);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let gone = false;
    setReady(false);
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        "Este navegador não permite usar a câmara. Carregue uma imagem.",
      );
      return;
    }
    navigator.mediaDevices
      .getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: facing },
          width: { ideal: photo ? 1280 : 1920 },
          height: { ideal: photo ? 960 : 1080 },
        },
      })
      .then(async (media) => {
        if (gone) return media.getTracks().forEach((track) => track.stop());
        stream = media;
        const element = video.current;
        if (element) {
          element.srcObject = media;
          await element.play().catch(() => undefined);
        }
        const devices = await navigator.mediaDevices
          .enumerateDevices()
          .catch(() => []);
        if (!gone)
          setCameras(devices.filter((d) => d.kind === "videoinput").length);
      })
      .catch((reason) => {
        logError("Opening the camera", reason);
        if (!gone) setError(cameraError(reason));
      });
    return () => {
      gone = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [facing, photo]);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const measure = () =>
      setSize({ w: element.clientWidth, h: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => shot && URL.revokeObjectURL(shot.url), [shot]);

  const mirrored = photo && facing === "user";
  const guide = guideRect(size.w, size.h, photo);

  const capture = useCallback(() => {
    const element = video.current;
    if (!element || !element.videoWidth || !size.w) return;
    const vw = element.videoWidth,
      vh = element.videoHeight;
    // The video fills the stage (object-fit: cover): map the guide back to
    // video pixels, with a margin so the edges of the card are kept.
    const scale = Math.max(size.w / vw, size.h / vh);
    const ox = (size.w - vw * scale) / 2,
      oy = (size.h - vh * scale) / 2;
    const margin = photo ? 0.12 : 0.05;
    const gx = guide.x - guide.w * margin,
      gy = guide.y - guide.h * margin,
      gw = guide.w * (1 + 2 * margin),
      gh = guide.h * (1 + 2 * margin);
    let sx = (gx - ox) / scale,
      sy = (gy - oy) / scale,
      sw = gw / scale,
      sh = gh / scale;
    // The preview of the front camera is mirrored; the image is not.
    if (mirrored) sx = vw - sx - sw;
    sx = Math.max(0, sx);
    sy = Math.max(0, sy);
    sw = Math.min(vw - sx, sw);
    sh = Math.min(vh - sy, sh);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(sw);
    canvas.height = Math.round(sh);
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(element, sx, sy, sw, sh, 0, 0, sw, sh);
    setFlash((n) => n + 1);
    canvas.toBlob(
      (blob) => {
        if (blob) setShot({ url: URL.createObjectURL(blob), blob });
      },
      "image/jpeg",
      0.92,
    );
  }, [guide.h, guide.w, guide.x, guide.y, mirrored, photo, size.h, size.w]);

  const use = () => {
    if (!shot) return;
    onFile(
      new File([shot.blob], photo ? "fotografia.jpg" : "documento.jpg", {
        type: "image/jpeg",
      }),
    );
  };

  const upload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) onFile(file);
  };

  const roundBtn =
    "border:0;border-radius:50%;width:42px;height:42px;display:grid;place-items:center;cursor:pointer;background:rgba(255,255,255,.14);color:#fff;backdrop-filter:blur(7px);transition:all .18s ease";
  const icon = (name: string, size = 22) => (
    <span
      aria-hidden="true"
      style={css(
        "font-family:'Material Symbols Rounded';line-height:1;font-size:" +
          size +
          "px",
      )}
    >
      {name}
    </span>
  );

  // Rendered at the end of the document, above every other layer.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(title)}
      style={css(
        "position:fixed;inset:0;z-index:95;background:#0F0C0D;color:#fff;display:flex;flex-direction:column;animation:fade .2s ease backwards",
      )}
    >
      <div
        style={css(
          "display:flex;align-items:center;gap:11px;padding:12px 16px;flex-shrink:0",
        )}
      >
        <div style={css("flex:1;min-width:0")}>
          <div style={css("font-size:14px;font-weight:600")}>{t(title)}</div>
          <div style={css("font-size:11px;color:rgba(255,255,255,.66)")}>
            {shot
              ? t("Confirme que a imagem está nítida e completa.")
              : photo
                ? t(
                    "Rosto dentro do oval, fundo claro, sem óculos escuros nem chapéu.",
                  )
                : t("Encaixe o documento na moldura · boa luz, sem reflexos.")}
          </div>
        </div>
        <button
          onClick={onClose}
          title={t("Fechar câmara")}
          aria-label={t("Fechar câmara")}
          style={css(roundBtn + ";width:35px;height:35px")}
        >
          {icon("close", 20)}
        </button>
      </div>
      <div
        ref={stage}
        style={css(
          "position:relative;flex:1;min-height:0;overflow:hidden;background:#000",
        )}
      >
        <video
          ref={video}
          playsInline
          muted
          onLoadedData={() => setReady(true)}
          style={css(
            "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;" +
              (mirrored ? "transform:scaleX(-1);" : "") +
              (shot ? "visibility:hidden" : ""),
          )}
        />
        {shot ? (
          <img
            src={shot.url}
            alt={t("Imagem capturada")}
            style={css(
              "position:absolute;inset:0;margin:auto;max-width:calc(100% - 28px);max-height:calc(100% - 28px);border-radius:" +
                (photo ? "21px" : "12px") +
                ";box-shadow:0 26px 53px -18px rgba(0,0,0,.7);animation:pop .3s cubic-bezier(.2,.8,.2,1) backwards",
            )}
          />
        ) : null}
        {!shot && ready && size.w ? (
          <div
            aria-hidden="true"
            style={css(
              "position:absolute;pointer-events:none;left:" +
                guide.x +
                "px;top:" +
                guide.y +
                "px;width:" +
                guide.w +
                "px;height:" +
                guide.h +
                "px;border-radius:" +
                (photo ? "50%" : "14px") +
                ";box-shadow:0 0 0 8749px rgba(15,12,13,.58);border:2px solid rgba(255,255,255,.9)",
            )}
          >
            {!photo
              ? (["tl", "tr", "bl", "br"] as const).map((corner) => (
                  <span
                    key={corner}
                    style={css(
                      "position:absolute;width:23px;height:23px;border:4px solid #D9123F;" +
                        (corner[0] === "t" ? "top:-4px;" : "bottom:-4px;") +
                        (corner[1] === "l" ? "left:-4px;" : "right:-4px;") +
                        "border-" +
                        (corner[0] === "t" ? "bottom" : "top") +
                        ":0;border-" +
                        (corner[1] === "l" ? "right" : "left") +
                        ":0;border-radius:" +
                        (corner === "tl"
                          ? "14px 0 0 0"
                          : corner === "tr"
                            ? "0 14px 0 0"
                            : corner === "bl"
                              ? "0 0 0 14px"
                              : "0 0 14px 0"),
                    )}
                  />
                ))
              : null}
          </div>
        ) : null}
        {flash ? (
          <div
            key={flash}
            aria-hidden="true"
            style={css(
              "position:absolute;inset:0;background:#fff;pointer-events:none;animation:camFlash .35s ease-out both",
            )}
          />
        ) : null}
        {!ready && !error && !shot ? (
          <div
            role="status"
            style={css(
              "position:absolute;inset:0;display:grid;place-items:center;color:rgba(255,255,255,.72);font-size:12px",
            )}
          >
            {t("A abrir a câmara…")}
          </div>
        ) : null}
        {error && !shot ? (
          <div
            role="alert"
            style={css(
              "position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:21px;text-align:center",
            )}
          >
            {icon("no_photography", 40)}
            <div style={css("max-width:315px;font-size:12px;line-height:1.5")}>
              {t(error)}
            </div>
          </div>
        ) : null}
      </div>
      <div
        style={css(
          "display:flex;align-items:center;justify-content:center;gap:25px;padding:16px 16px 21px;flex-shrink:0",
        )}
      >
        {shot ? (
          <>
            <button
              onClick={() => setShot(null)}
              style={css(
                "border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;border-radius:999px;height:42px;padding:0 18px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:5px",
              )}
            >
              {icon("refresh", 18)}
              {t("Repetir")}
            </button>
            <button
              onClick={use}
              autoFocus
              style={css(
                "border:0;background:#D9123F;color:#fff;border-radius:999px;height:42px;padding:0 21px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:5px;box-shadow:0 9px 21px -9px rgba(217,18,63,.8)",
              )}
            >
              {icon("check", 18)}
              {t("Usar imagem")}
            </button>
          </>
        ) : (
          <>
            <label
              title={t("Carregar imagem")}
              aria-label={t("Carregar imagem")}
              style={css(roundBtn)}
            >
              <input
                type="file"
                accept="image/*"
                onChange={upload}
                style={css("display:none")}
              />
              {icon("upload", 22)}
            </label>
            <button
              onClick={capture}
              disabled={!ready}
              title={t("Capturar")}
              aria-label={t("Capturar")}
              style={css(
                "width:67px;height:67px;border-radius:50%;border:4px solid #fff;background:" +
                  (ready ? "#D9123F" : "rgba(255,255,255,.2)") +
                  ";cursor:" +
                  (ready ? "pointer" : "default") +
                  ";box-shadow:0 0 0 4px rgba(255,255,255,.18);transition:transform .12s ease",
              )}
            />
            <button
              onClick={() =>
                setFacing((f) => (f === "user" ? "environment" : "user"))
              }
              disabled={cameras < 2}
              title={t("Trocar de câmara")}
              aria-label={t("Trocar de câmara")}
              style={css(roundBtn + (cameras < 2 ? ";opacity:.35" : ""))}
            >
              {icon("cameraswitch", 22)}
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
