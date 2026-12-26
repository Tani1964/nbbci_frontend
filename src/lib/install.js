// "Get the app": installing the site to a phone's home screen (it's a PWA: manifest.webmanifest
// plus public/sw.js).
//
// Chrome, Edge, Samsung Internet and other Chromium browsers fire `beforeinstallprompt` once the
// site qualifies; we keep that event so our own button can show the browser's install dialog.
// Safari (iPhone, iPad, Mac) never fires it: people install from the Share menu, so we show
// those steps instead. This module is imported first in main.jsx so the event is never missed.
import { useSyncExternalStore } from "react";

let deferred = null; // the saved beforeinstallprompt event
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

const standalone = () =>
  typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);

let installed = standalone();

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // we show our own button instead of the browser's mini-bar
    deferred = e;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null; installed = true;
    try { localStorage.setItem("nbbc-app-installed", "1"); } catch { /* storage blocked */ }
    emit();
  });
  window.matchMedia?.("(display-mode: standalone)").addEventListener?.("change", () => { installed = standalone(); emit(); });
}

/** What this device can do. */
function platform() {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (iOS) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? "ios-other" : "ios-safari";
  if (/Android/.test(ua)) return "android";
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) return "mac-safari";
  return "desktop";
}

let snapshot = null;
function getSnapshot() {
  const next = { installed, canPrompt: Boolean(deferred), platform: platform() };
  if (!snapshot || snapshot.installed !== next.installed || snapshot.canPrompt !== next.canPrompt || snapshot.platform !== next.platform) snapshot = next;
  return snapshot;
}

/**
 * { installed, canPrompt, platform }
 *   installed  running as the installed app, or installed earlier in this browser
 *   canPrompt  the browser's own install dialog is available (call promptInstall)
 *   platform   "ios-safari" | "ios-other" | "android" | "mac-safari" | "desktop" | "other"
 */
export function useInstall() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, getSnapshot, getSnapshot);
}

/** Show the browser's install dialog. Resolves "accepted", "dismissed" or "unavailable". */
export async function promptInstall() {
  if (!deferred) return "unavailable";
  const e = deferred;
  try {
    await e.prompt();
  } catch {
    return "unavailable"; // refused (e.g. not from a tap); keep the event so a real tap can retry
  }
  deferred = null; // each event can be used once
  emit();
  const { outcome } = await e.userChoice;
  return outcome;
}

/** Has this browser installed the app before (even if this tab is a normal browser tab)? */
export const installedBefore = () => { try { return localStorage.getItem("nbbc-app-installed") === "1"; } catch { return false; } };
