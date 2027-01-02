/**
 * Installing the app on the device. Chromium browsers hand the page an event
 * to open their own dialog later; Safari on iPhone and iPad has no such event,
 * so the user gets instructions instead.
 */
export type InstallMethod = "dialog" | "ios";

type BeforeInstallPromptEvent = Event & {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export const INSTALL_SNOOZE_STORAGE_KEY = "omni_install_snooze_v1";
/** How long "Agora não" keeps the prompt away on this device. */
export const INSTALL_SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;

type SnoozeStorage = Pick<Storage, "getItem" | "setItem">;

const deviceStorage = (): SnoozeStorage | undefined =>
  typeof localStorage === "undefined" ? undefined : localStorage;

export function isSnoozed(
  now = Date.now(),
  storage: SnoozeStorage | undefined = deviceStorage(),
): boolean {
  try {
    const since = Number(storage?.getItem(INSTALL_SNOOZE_STORAGE_KEY));
    return since > 0 && now - since < INSTALL_SNOOZE_MS;
  } catch {
    return false;
  }
}

export function snooze(
  now = Date.now(),
  storage: SnoozeStorage | undefined = deviceStorage(),
) {
  try {
    storage?.setItem(INSTALL_SNOOZE_STORAGE_KEY, String(now));
  } catch {}
}

/** iPads present themselves as Macs, but Macs have no touch screen. */
export function isIos({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, "userAgent" | "maxTouchPoints">): boolean {
  return (
    /iPhone|iPad|iPod/.test(userAgent) ||
    (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
  );
}

function runsInstalled(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as { standalone?: boolean }).standalone === true
  );
}

const listeners = new Set<() => void>();
let method: InstallMethod | null = null;
let dialog: BeforeInstallPromptEvent | null = null;
let requested = false;

const notify = () => listeners.forEach((listener) => listener());

/** Call it as early as possible: the browser sends its event only once. */
export function listenForInstall() {
  if (runsInstalled()) return;
  if (isIos(navigator)) method = "ios";
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    dialog = event as BeforeInstallPromptEvent;
    method = "dialog";
    notify();
  });
  window.addEventListener("appinstalled", () => {
    dialog = null;
    method = null;
    notify();
  });
}

export function subscribeInstall(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** How this device can install the app; null when it cannot or already did. */
export const installMethod = () => method;

/** Whether the user asked for the prompt from the menu. */
export const installRequested = () => requested;

export function requestInstall() {
  if (method === "dialog") return void openInstallDialog();
  requested = true;
  notify();
}

export function closeInstall() {
  requested = false;
  snooze();
  notify();
}

/** Opens the browser's own dialog. The event cannot be used a second time. */
export async function openInstallDialog() {
  const event = dialog;
  if (!event) return;
  dialog = null;
  method = null;
  await event.prompt();
  const { outcome } = await event.userChoice;
  if (outcome === "dismissed") snooze();
  notify();
}
