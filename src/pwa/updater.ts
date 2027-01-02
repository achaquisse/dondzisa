/**
 * Moves the app to a new version without interrupting anyone.
 *
 * The browser downloads a new version in the background and keeps it waiting.
 * It is put to use, by reloading the page:
 *   - at once, when the page was just opened and nobody used it yet;
 *   - when the user goes to another screen or signs in (see Management);
 *   - when the user presses "Actualizar" in the notice.
 */
export type UpdaterOptions = {
  container: Pick<
    ServiceWorkerContainer,
    "controller" | "register" | "addEventListener"
  >;
  reload: () => void;
  /** Whether the page may reload by itself right now. */
  untouched: () => boolean;
  /** Reload anyway when the new version does not take over in this time. */
  timeoutMs?: number;
};

export function createUpdater({
  container,
  reload: reloadPage,
  untouched,
  timeoutMs = 4000,
}: UpdaterOptions) {
  let reloading = false;
  const reload = () => {
    if (reloading) return;
    reloading = true;
    reloadPage();
  };
  const listeners = new Set<() => void>();
  let registration: ServiceWorkerRegistration | null = null;
  let ready = false;
  let applying = false;
  // On the first visit no worker controls the page: the first one to do so is
  // an installation, not an update.
  let controlled = !!container.controller;

  const apply = () => {
    if (applying) return;
    applying = true;
    const waiting = registration?.waiting;
    if (!waiting) return reload();
    waiting.postMessage({ type: "SKIP_WAITING" });
    setTimeout(reload, timeoutMs);
  };

  const announce = () => {
    if (ready) return;
    ready = true;
    listeners.forEach((listener) => listener());
    if (untouched()) apply();
  };

  const watch = (worker: ServiceWorker | null) => {
    if (!worker) return;
    const check = () => {
      if (worker.state === "installed" && container.controller) announce();
    };
    worker.addEventListener("statechange", check);
    check();
  };

  container.addEventListener("controllerchange", () => {
    if (applying) return reload();
    // Another tab moved to the new version: this one still runs the old one.
    if (controlled) announce();
    controlled = true;
  });

  return {
    async start(scriptUrl: string) {
      registration = await container.register(scriptUrl, {
        updateViaCache: "none",
      });
      watch(registration.waiting);
      watch(registration.installing);
      registration.addEventListener("updatefound", () =>
        watch(registration!.installing),
      );
    },
    /** Asks the server for a new version. */
    async check() {
      try {
        await registration?.update();
      } catch {
        // Offline, or the server is restarting: the next check will do.
      }
    },
    apply,
    isReady: () => ready,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
