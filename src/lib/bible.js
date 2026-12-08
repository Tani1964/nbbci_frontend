// Bible data layer.
//   Reading: AO Lab Free Use Bible API (https://bible.helloao.org): no key, CORS-open, CDN-cached.
//   Search:  Bible SuperSearch API (https://api.biblesupersearch.com): no key, CORS-open, 60 req/min.
// Only openly licensed translations are offered, so they can be displayed, compared and
// cached offline without permission. Copyrighted versions (e.g. NKJV, NIV) are deliberately
// not redistributed here.
import { BOOKS } from "../data/bibleBooks.js";

export const API = "https://bible.helloao.org/api";
export const SEARCH_API = "https://api.biblesupersearch.com/api";

export const TRANSLATIONS = [
  { id: "BSB", label: "BSB", name: "Berean Standard Bible", note: "Modern English · Public domain", search: "web", url: "https://berean.bible/" },
  { id: "ENGWEBP", label: "WEB", name: "World English Bible", note: "Modern English · Public domain", search: "web", url: "https://ebible.org/web/" },
  { id: "eng_kjv", label: "KJV", name: "King James Version", note: "1611 English · Public domain", search: "kjv", url: "https://ebible.org/Scriptures/details.php?id=eng-kjv2006" },
  { id: "eng_asv", label: "ASV", name: "American Standard Version (1901)", note: "Public domain", search: "asv", url: "https://ebible.org/Scriptures/details.php?id=eng-asv" },
];
export const DEFAULT_TRANSLATION = "BSB";
export const translationById = (id) => TRANSLATIONS.find((t) => t.id === id) ?? TRANSLATIONS[0];

export const bookById = (id) => BOOKS.find((b) => b.id === id);
export const bookIndex = (id) => BOOKS.findIndex((b) => b.id === id);

/* ------------------------------ references ------------------------------ */

const norm = (s) => s.toLowerCase().replace(/\./g, "").replace(/\s+/g, " ").trim();
const aliasMap = new Map();
for (const b of BOOKS) for (const a of b.aliases) aliasMap.set(norm(a), b.id);

/** Resolve free text to a book id: exact alias first, then a unique prefix ("gene", "revel"). */
export function findBook(text) {
  const t = norm(text).replace(/^([123])\s*(?=[a-z])/, "$1 ");
  if (aliasMap.has(t)) return aliasMap.get(t);
  const compact = t.replace(/ /g, "");
  if (aliasMap.has(compact)) return aliasMap.get(compact);
  const hits = new Set();
  for (const [a, id] of aliasMap) if (a.startsWith(t) && t.length >= 2) hits.add(id);
  return hits.size === 1 ? [...hits][0] : null;
}

/**
 * Parse "John 3:16", "jn 3 16", "1 cor 13", "Ps 23:1-4", "Genesis".
 * Returns { book, chapter, verse?, verseEnd? } or null. Chapter/verse are range-checked
 * against the canon where possible.
 */
export function parseReference(input) {
  if (!input) return null;
  const m = norm(input).match(/^((?:[123]\s*)?[a-z][a-z ]*?)\s*(\d+)?(?:\s*[: ]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?$/);
  if (!m) return null;
  const book = findBook(m[1]);
  if (!book) return null;
  const b = bookById(book);
  const chapter = m[2] ? Number(m[2]) : 1;
  if (chapter < 1 || chapter > b.chapters) return null;
  const verse = m[3] ? Number(m[3]) : undefined;
  const verseEnd = m[4] ? Number(m[4]) : undefined;
  if (verse !== undefined && verse < 1) return null;
  if (verseEnd !== undefined && verse !== undefined && verseEnd < verse) return null;
  return { book, chapter, verse, verseEnd };
}

export function formatReference({ book, chapter, verse, verseEnd }) {
  const b = bookById(book);
  if (!b) return "";
  let s = `${b.id === "PSA" ? "Psalm" : b.name} ${chapter}`;
  if (verse) s += `:${verse}${verseEnd && verseEnd !== verse ? `–${verseEnd}` : ""}`;
  return s;
}

/** Previous / next chapter across book boundaries. */
export function adjacentChapter(book, chapter, dir) {
  const i = bookIndex(book);
  const b = BOOKS[i];
  if (dir > 0) {
    if (chapter < b.chapters) return { book, chapter: chapter + 1 };
    return i < BOOKS.length - 1 ? { book: BOOKS[i + 1].id, chapter: 1 } : null;
  }
  if (chapter > 1) return { book, chapter: chapter - 1 };
  return i > 0 ? { book: BOOKS[i - 1].id, chapter: BOOKS[i - 1].chapters } : null;
}

/* ------------------------------ fetching ------------------------------ */

const memory = new Map(); // translation|book|chapter -> normalised chapter

export class BibleError extends Error {
  constructor(message, kind) {
    super(message);
    this.kind = kind; // "offline" | "notfound" | "server"
  }
}

/** Turn the API's content array into a small render model. */
export function normaliseChapter(json) {
  const notes = new Map((json.chapter.footnotes ?? []).map((f) => [f.noteId, f]));
  const blocks = [];
  for (const item of json.chapter.content) {
    if (item.type === "heading") blocks.push({ type: "heading", text: item.content.join(" ") });
    else if (item.type === "line_break") blocks.push({ type: "break" });
    else if (item.type === "hebrew_subtitle") blocks.push({ type: "subtitle", text: (item.content ?? []).map((c) => (typeof c === "string" ? c : c.text ?? "")).join(" ") });
    else if (item.type === "verse") {
      const segs = [];
      for (const c of item.content) {
        if (typeof c === "string") segs.push({ text: c });
        else if (c.noteId !== undefined) {
          const f = notes.get(c.noteId);
          if (f) segs.push({ note: f.text.split("|")[0], caller: f.caller });
        } else if (c.lineBreak) segs.push({ br: true });
        else if (c.text !== undefined) segs.push({ text: c.text, poem: c.poem, jesus: !!c.wordsOfJesus, descriptive: !!c.descriptive });
      }
      blocks.push({ type: "verse", n: item.number, segs });
    }
  }
  return {
    translation: json.translation.id,
    book: json.book.id,
    bookName: json.book.commonName || json.book.name,
    chapter: json.chapter.number,
    verseCount: json.numberOfVerses,
    blocks,
    hasJesus: blocks.some((b) => b.type === "verse" && b.segs.some((s) => s.jesus)),
  };
}

/** Plain text of one verse (for copying, sharing, highlights list). */
export const verseText = (block) => block.segs.filter((s) => s.text).map((s) => s.text).join(" ").replace(/\s+/g, " ").trim();

export async function fetchChapter(translation, book, chapter, { signal } = {}) {
  const key = `${translation}|${book}|${chapter}`;
  if (memory.has(key)) return memory.get(key);
  let res;
  try {
    res = await fetch(`${API}/${translation}/${book}/${chapter}.json`, { signal });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new BibleError("You seem to be offline, and this chapter isn't saved on this device yet.", "offline");
  }
  if (res.status === 404) throw new BibleError("That chapter isn't available in this translation.", "notfound");
  if (!res.ok) throw new BibleError("The Bible service didn't respond. Please try again in a moment.", "server");
  const data = normaliseChapter(await res.json());
  memory.set(key, data);
  return data;
}

/* ------------------------------ search ------------------------------ */

/**
 * Keyword / phrase search via Bible SuperSearch. Returns up to `limit` verses:
 * [{ book, chapter, verse, text }]. Book ids are mapped from SuperSearch's 1-66 numbering.
 */
export async function searchBible(query, { translation = "web", limit = 60, signal, reference = null, match = "and" } = {}) {
  const type = ["and", "or", "phrase"].includes(match) ? match : "and";
  const url = `${SEARCH_API}?bible=${encodeURIComponent(translation)}&search=${encodeURIComponent(query)}&search_type=${type}&page_all=true${reference ? `&reference=${encodeURIComponent(reference)}` : ""}`;
  let res;
  try {
    res = await fetch(url, { signal });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new BibleError("Search needs an internet connection.", "offline");
  }
  if (res.status === 429) throw new BibleError("Too many searches in a minute. Please wait a moment and try again.", "server");
  let json;
  try { json = await res.json(); } catch { json = null; }
  // SuperSearch answers "no results" with HTTP 400 and an explanatory error; that is an empty result, not a failure.
  const capped = json?.errors?.some((e) => /limited to/i.test(e)) ?? false;
  if (!res.ok && !json?.results?.length) {
    if (json?.errors?.some((e) => /no results/i.test(e))) return { results: [], total: 0 };
    throw new BibleError("The search service didn't respond. Please try again shortly.", "server");
  }
  const out = [];
  for (const r of json.results ?? []) {
    const byChapter = r.verses?.[translation] ?? {};
    for (const [ch, verses] of Object.entries(byChapter)) {
      for (const [v, obj] of Object.entries(verses)) {
        const book = BOOKS[(obj.book ?? r.book_id) - 1]?.id;
        if (book) out.push({ book, chapter: Number(ch), verse: Number(v), text: obj.text });
        if (out.length >= limit) return { results: out, total: json.paging?.total ?? out.length, capped };
      }
    }
  }
  return { results: out, total: json.paging?.total ?? out.length, capped };
}
