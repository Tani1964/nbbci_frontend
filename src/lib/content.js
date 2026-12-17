// Content that staff edit in the dashboard (Staff → Events, Staff → Training centre):
// events, courses and a few settings, read from the church's Supabase database.
//
// Visitors never download the Supabase library for this: it's one plain request per kind of
// content, shared by every component on the page. The last copy is kept in localStorage so pages
// paint immediately (and offline), and the content built into the code (src/data/) is the
// fallback when the database isn't configured or can't be reached.
import { useSyncExternalStore } from "react";
import { programme as staticProgramme } from "../data/church";
import * as staticTraining from "../data/training";

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const live = Boolean(URL && KEY);
const CACHE = "nbbc-content-v1:";
const PAST_DAYS = 60; // past events stay listed (under "Past") this long

const iso = (d) => d.toISOString().slice(0, 10);

/** Database row → the event shape the pages use (same as src/data/church.js programme.items). */
export const eventFromRow = (r) => ({
  id: r.id, start: r.start_date, end: r.end_date ?? undefined, title: r.title, detail: r.detail ?? undefined,
  time: r.time_text ?? "", place: r.place ?? undefined, season: r.seasons ?? [], rsvp: r.rsvp, published: r.published,
});
export const courseFromRow = (r) => ({ ...r, covers: r.covers ?? [] });

const { items: staticEvents, ...staticProgrammeHead } = staticProgramme;
const staticTrainingSettings = { ...staticTraining.centre, open: true, classTimes: staticTraining.classTimes, experience: staticTraining.experience, laptop: staticTraining.laptop };

const SOURCES = {
  events: {
    fallback: staticEvents,
    path: () => {
      const since = iso(new Date(Date.now() - PAST_DAYS * 864e5));
      return `events?select=*&published=is.true&or=(start_date.gte.${since},end_date.gte.${since})&order=start_date.asc`;
    },
    map: (rows) => rows.map(eventFromRow),
  },
  courses: {
    fallback: staticTraining.courses.map((c) => ({ ...c, open: true })),
    path: () => "courses?select=*&published=is.true&order=sort.asc,name.asc",
    map: (rows) => rows.map(courseFromRow),
  },
  settings: {
    fallback: { programme: staticProgrammeHead, training: staticTrainingSettings },
    path: () => "site_content?select=key,value",
    // Missing keys fall back field by field, so a half-filled setting never blanks the page.
    map: (rows) => {
      const by = Object.fromEntries(rows.map((r) => [r.key, r.value]));
      return { programme: { ...staticProgrammeHead, ...by.programme }, training: { ...staticTrainingSettings, ...by.training } };
    },
  },
};

const store = {};
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

function readCache(name) {
  try { const v = localStorage.getItem(CACHE + name); return v ? JSON.parse(v) : undefined; } catch { return undefined; }
}

function load(name) {
  const src = SOURCES[name];
  store[name] ??= { data: (live && readCache(name)) || src.fallback, fresh: false };
  if (!live || store[name].loading) return;
  store[name].loading = fetch(`${URL}/rest/v1/${src.path()}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((rows) => {
      const data = src.map(rows);
      store[name] = { data, fresh: true };
      try { localStorage.setItem(CACHE + name, JSON.stringify(data)); } catch { /* storage full or blocked */ }
      emit();
    })
    .catch(() => { store[name] = { ...store[name], loading: null }; }); // keep the cached or built-in copy
}

function useContent(name) {
  if (!store[name]) load(name);
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => store[name].data,
    () => SOURCES[name].fallback,
  );
}

/** Fetch again (after a staff edit) so the public pages in this tab show the change. */
export function refreshContent(name) {
  if (!store[name]) return load(name);
  store[name] = { ...store[name], loading: null };
  load(name);
}

/** Published events from PAST_DAYS ago onwards, in date order. */
export const useEvents = () => useContent("events");
/** Published training courses, in the order staff set. */
export const useCourses = () => useContent("courses");
/** The programme's month and theme. */
export const useProgramme = () => useContent("settings").programme;
/** The training centre's details and form choices. */
export const useTrainingSettings = () => useContent("settings").training;

export const SEASON_NAMES = { christmas: "Christmas", newyear: "New Year", easter: "Easter" };
