let deferredInstallPrompt = null;
let initialized = false;
const listeners = new Set();

export function isPwaStandalone() {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(display-mode: standalone)")?.matches
    || window.navigator?.standalone === true;
}

export function isIosDevice() {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent || "");
}

export function getPwaInstallState() {
  const hasNavigatorInstall = typeof navigator !== "undefined"
    && typeof navigator.install === "function";

  return {
    installed: isPwaStandalone(),
    isIos: isIosDevice(),
    canPrompt: Boolean(deferredInstallPrompt) || hasNavigatorInstall,
  };
}

function emitInstallState() {
  const state = getPwaInstallState();
  listeners.forEach((listener) => listener(state));
}

export function subscribePwaInstall(listener) {
  listeners.add(listener);
  listener(getPwaInstallState());
  return () => listeners.delete(listener);
}

export function initializePwa() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    emitInstallState();
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    emitInstallState();
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch((error) => {
        console.error("Não foi possível registrar o service worker do Aura Finance.", error);
      });
    }, { once: true });
  }
}

export async function requestPwaInstall() {
  if (isPwaStandalone()) return { outcome: "installed" };

  if (deferredInstallPrompt) {
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    emitInstallState();
    const result = await promptEvent.prompt();
    return result || { outcome: "unknown" };
  }

  if (typeof navigator !== "undefined" && typeof navigator.install === "function") {
    await navigator.install();
    return { outcome: "accepted" };
  }

  return { outcome: "unavailable" };
}
