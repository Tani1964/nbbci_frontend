// Personal Bible study data, stored privately on this device (localStorage).
// No account, nothing sent to a server. Visitors can export/import a backup file.
// Keys for verses are translation-independent: "JHN.3.16".
import { useSyncExternalStore } from "react";
import { DEFAULT_TRANSLATION, registerTranslations } from "./bible.js";

const KEY = "nbbc-bible-v1";
export const HIGHLIGHTS = [
  { id: "gold", label: "Gold", css: "rgb(242 199 107 / 0.45)" },
  { id: "rose", label: "Rose", css: "rgb(226 120 150 / 0.35)" },
  { id: "sage", label: "Sage", css: "rgb(110 170 130 / 0.35)" },
  { id: "sky", label: "Sky", css: "rgb(110 160 220 / 0.35)" },
];

const EMPTY = {
  highlights: {}, // verseKey -> colour id
  notes: {}, // verseKey -> { text, at }
  bookmarks: [], // [{ key, at }]
  collections: [], // [{ id, name, keys: [] }]
  history: [], // [{ t, b, c, at }] most recent first
  plans: {}, // planId -> { start: "YYYY-MM-DD", done: [dayIndex] }
  settings: { translation: DEFAULT_TRANSLATION, fontSize: 1.25, theme: "paper", redLetter: true, footnotes: true, compareWith: null, libraryTranslations: [] },
};

export const verseKey = (book, chapter, verse) => `${book}.${chapter}.${verse}`;
export const parseKey = (k) => { const [book, c, v] = k.split("."); return { book, chapter: Number(c), verse: Number(v) }; };

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!raw) return structuredClone(EMPTY);
    return { ...structuredClone(EMPTY), ...raw, settings: { ...EMPTY.settings, ...(raw.settings ?? {}) } };
  } catch {
    return structuredClone(EMPTY);
  }
}

let state = typeof window === "undefined" ? structuredClone(EMPTY) : load();
registerTranslations(state.settings.libraryTranslations);
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

function commit(next) {
  state = next;
  registerTranslations(state.settings?.libraryTranslations);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked: keep in memory */ }
  emit();
}

if (typeof window !== "undefined") {
  // Keep tabs in sync
  window.addEventListener("storage", (e) => { if (e.key === KEY) { state = load(); registerTranslations(state.settings.libraryTranslations); emit(); } });
}

export function useStudy() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state, () => state);
}

/* --------------------------------- actions --------------------------------- */
const now = () => new Date().toISOString();

export const study = {
  get: () => state,
  setSetting: (k, v) => commit({ ...state, settings: { ...state.settings, [k]: v } }),
  /** Remember a translation chosen from the full library (most recent first, up to 10). */
  rememberTranslation: (t) => {
    const list = [t, ...(state.settings.libraryTranslations ?? []).filter((x) => x.id !== t.id)].slice(0, 10);
    commit({ ...state, settings: { ...state.settings, libraryTranslations: list } });
  },
  highlight(keys, colour) {
    const h = { ...state.highlights };
    for (const k of keys) colour ? (h[k] = colour) : delete h[k];
    commit({ ...state, highlights: h });
  },
  toggleBookmark(key) {
    const exists = state.bookmarks.some((b) => b.key === key);
    commit({ ...state, bookmarks: exists ? state.bookmarks.filter((b) => b.key !== key) : [{ key, at: now() }, ...state.bookmarks] });
  },
  setNote(key, text) {
    const n = { ...state.notes };
    text?.trim() ? (n[key] = { text: text.trim(), at: now() }) : delete n[key];
    commit({ ...state, notes: n });
  },
  createCollection(name) {
    const c = { id: Math.random().toString(36).slice(2, 9), name: name.trim(), keys: [] };
    commit({ ...state, collections: [...state.collections, c] });
    return c.id;
  },
  addToCollection(id, keys) {
    commit({ ...state, collections: state.collections.map((c) => (c.id === id ? { ...c, keys: [...new Set([...c.keys, ...keys])] } : c)) });
  },
  removeFromCollection(id, key) {
    commit({ ...state, collections: state.collections.map((c) => (c.id === id ? { ...c, keys: c.keys.filter((k) => k !== key) } : c)) });
  },
  deleteCollection(id) { commit({ ...state, collections: state.collections.filter((c) => c.id !== id) }); },
  recordVisit(t, b, c) {
    const h = [{ t, b, c, at: now() }, ...state.history.filter((x) => !(x.b === b && x.c === c))].slice(0, 30);
    commit({ ...state, history: h });
  },
  clearHistory() { commit({ ...state, history: [] }); },
  startPlan(id, start) { commit({ ...state, plans: { ...state.plans, [id]: { start, done: [] } } }); },
  togglePlanDay(id, day) {
    const p = state.plans[id]; if (!p) return;
    const done = p.done.includes(day) ? p.done.filter((d) => d !== day) : [...p.done, day].sort((a, b) => a - b);
    commit({ ...state, plans: { ...state.plans, [id]: { ...p, done } } });
  },
  leavePlan(id) { const p = { ...state.plans }; delete p[id]; commit({ ...state, plans: p }); },
  exportData() {
    return new Blob([JSON.stringify({ app: "nbbc-bible", version: 1, exported: now(), data: state }, null, 2)], { type: "application/json" });
  },
  async importData(file) {
    const json = JSON.parse(await file.text());
    if (json?.app !== "nbbc-bible" || !json.data) throw new Error("This doesn't look like a New Birth Bible backup file.");
    commit({ ...structuredClone(EMPTY), ...json.data, settings: { ...EMPTY.settings, ...(json.data.settings ?? {}) } });
  },
  clearAll() { commit(structuredClone(EMPTY)); },
  /** Replace everything (used by account sync after merging). */
  replace(data) { commit({ ...structuredClone(EMPTY), ...data, settings: { ...EMPTY.settings, ...(data?.settings ?? {}) } }); },
  /** Listen for any change (returns an unsubscribe function). */
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};
