import { useSyncExternalStore } from "react";
import { createUpdater } from "./updater.ts";

const CHECK_EVERY_MS = 30 * 60 * 1000;
const CHECK_AT_MOST_EVERY_MS = 60 * 1000;
/** A page that has been open for longer is in use, even if only to read. */
const JUST_OPENED_MS = 15 * 1000;
const RELOADED_STORAGE_KEY = "omni_reloaded_v1";
const RELOAD_AT_MOST_EVERY_MS = 60 * 1000;

/** At most one reload a minute without the user asking, so it never loops. */
function mayReloadByItself(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOADED_STORAGE_KEY));
    if (Date.now() - last < RELOAD_AT_MOST_EVERY_MS) return false;
    sessionStorage.setItem(RELOADED_STORAGE_KEY, String(Date.now()));
    return true;
  } catch {
    return false;
  }
}

let touched = false;
const touch = () => {
  touched = true;
};

let updater: ReturnType<typeof createUpdater> | null = null;

/** Installs the service worker and keeps looking for new versions. */
export function startAppUpdates() {
  if (!("serviceWorker" in navigator)) return;
  for (const type of ["pointerdown", "keydown"])
    window.addEventListener(type, touch, { once: true, capture: true });
  updater = createUpdater({
    container: navigator.serviceWorker,
    reload: () => window.location.reload(),
    untouched: () =>
      !touched && performance.now() < JUST_OPENED_MS && mayReloadByItself(),
  });
  const { start, check } = updater;
  let checked = Date.now();
  const checkNow = () => {
    if (document.visibilityState !== "visible" || !navigator.onLine) return;
    if (Date.now() - checked < CHECK_AT_MOST_EVERY_MS) return;
    checked = Date.now();
    void check();
  };
  start("/sw.js").catch((error) =>
    console.warn("The app will not update itself:", error),
  );
  setInterval(checkNow, CHECK_EVERY_MS);
  document.addEventListener("visibilitychange", checkNow);
  window.addEventListener("online", checkNow);
}

export const applyAppUpdate = () => updater?.apply();

const subscribe = (listener: () => void) =>
  updater?.subscribe(listener) ?? (() => {});

/** Whether a new version is waiting to be used. */
export const useAppUpdateReady = () =>
  useSyncExternalStore(subscribe, () => updater?.isReady() ?? false);

/**
 * For a screen whose code could not be loaded: after a new version is
 * published, the server no longer has the files of the previous one.
 */
export function reloadForMissingCode(error: unknown): Promise<never> {
  if (!navigator.onLine || !mayReloadByItself()) throw error;
  window.location.reload();
  return new Promise(() => {});
}
