import { useEffect, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { errorCause } from "../data/errors.ts";
import type { SaveQueue } from "../data/saveQueue.ts";
import { ErrorCauseText } from "./ErrorCauseText.tsx";

export function SaveStatus({ queue }: { queue: SaveQueue }) {
  const { t } = useTranslation();
  const status = useSyncExternalStore(queue.subscribe, queue.getStatus);
  const unsaved = status.pending > 0 || status.state !== "idle";

  // Lets tests and tooling wait until every change has reached the server.
  useEffect(() => {
    document.documentElement.dataset.saveState = unsaved ? "saving" : "idle";
  }, [unsaved]);

  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  if (status.state !== "retrying" && status.state !== "error") return null;

  const retryable = status.error?.retryable !== false;
  return (
    <div
      role={status.state === "error" ? "alert" : "status"}
      className="above-nav fixed right-4 bottom-4 z-[95] flex max-w-[calc(100vw-28px)] items-center gap-3 rounded-2xl bg-[#1f1a1c] px-4 py-3 text-white shadow-[0_18px_40px_-12px_rgba(0,0,0,.4)]"
    >
      <span className="font-['Material_Symbols_Rounded'] text-xl text-[#f5b971]">
        {status.state === "error" ? "cloud_off" : "sync"}
      </span>
      <span>
        {status.state === "retrying"
          ? t("A tentar guardar novamente…")
          : retryable
            ? t("Não foi possível guardar os dados.")
            : t("Os dados foram rejeitados pelo servidor.")}
        {status.state === "error" && status.error && (
          <ErrorCauseText cause={errorCause(status.error)} />
        )}
      </span>
      {status.state === "error" && (
        <button
          type="button"
          onClick={() =>
            retryable ? void queue.retry() : window.location.reload()
          }
          className="rounded-full bg-white px-3 py-1.5 font-medium text-[#1f1a1c]"
        >
          {retryable ? t("Tentar novamente") : t("Recarregar")}
        </button>
      )}
    </div>
  );
}
