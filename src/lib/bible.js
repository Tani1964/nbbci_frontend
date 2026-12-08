// Bible data layer.
//   Reading: AO Lab Free Use Bible API (https://bible.helloao.org): no key, CORS-open, CDN-cached.
//   Search:  Bible SuperSearch API (https://api.biblesupersearch.com): no key, CORS-open, 60 req/min.
// Only openly licensed translations are offered, so they can be displayed, compared and
// cached offline without permission. Copyrighted versions (e.g. NKJV, NIV) are deliberately
// not redistributed here.
import { BOOKS } from "../data/bibleBooks.js";

export const API = "https://bible.helloao.org/api";
export const SEARCH_API = "https://api.biblesupersearch.com/api";

// group: how the picker sorts them. lang: BCP-47 tag for the text (screen readers, hyphenation).
// search: the matching Bible SuperSearch text, or null if that translation can't be searched.
// credit: attribution required by the licence (CC BY-SA 4.0 texts must name the rights holder).
const CC_BY_SA = { href: "https://creativecommons.org/licenses/by-sa/4.0/", label: "CC BY-SA 4.0" };
export const TRANSLATION_GROUPS = ["Modern English", "Classic English", "Nigerian languages"];
export const TRANSLATIONS = [
  { id: "BSB", label: "BSB", name: "Berean Standard Bible", group: "Modern English", lang: "en", note: "Modern English · Public domain", search: "web", url: "https://berean.bible/" },
  { id: "ENGWEBP", label: "WEB", name: "World English Bible", group: "Modern English", lang: "en", note: "Modern English · Public domain", search: "web", url: "https://ebible.org/web/" },
  { id: "eng_msb", label: "MSB", name: "Majority Standard Bible", group: "Modern English", lang: "en", note: "Modern English · Public domain", search: "web", url: "https://ebible.org/Scriptures/details.php?id=engmsb" },
  { id: "eng_fbv", label: "FBV", name: "Free Bible Version", group: "Modern English", lang: "en", note: "Easy-to-read modern English", search: "web", url: "https://ebible.org/Scriptures/details.php?id=engfbv", credit: { text: "© 2018 Dr. Jonathan Gallagher", ...CC_BY_SA } },
  { id: "eng_bbe", label: "BBE", name: "Bible in Basic English", group: "Modern English", lang: "en", note: "Simple English, 1,000-word vocabulary · Public domain", search: "web", url: "https://ebible.org/Scriptures/details.php?id=engBBE" },
  { id: "eng_lsv", label: "LSV", name: "Literal Standard Version", group: "Modern English", lang: "en", note: "Word-for-word modern English", search: "web", url: "https://ebible.org/Scriptures/details.php?id=englsv", credit: { text: "© 2020 Covenant Press", ...CC_BY_SA } },
  { id: "eng_kjv", label: "KJV", name: "King James Version", group: "Classic English", lang: "en", note: "1611 English · Public domain", search: "kjv", url: "https://ebible.org/Scriptures/details.php?id=eng-kjv2006" },
  { id: "eng_asv", label: "ASV", name: "American Standard Version (1901)", group: "Classic English", lang: "en", note: "Public domain", search: "asv", url: "https://ebible.org/Scriptures/details.php?id=eng-asv" },
  { id: "eng_gnv", label: "GNV", name: "Geneva Bible (1599)", group: "Classic English", lang: "en", note: "Original spelling · Public domain", search: "geneva", url: "https://ebible.org/Scriptures/details.php?id=enggnv" },
  { id: "eng_ylt", label: "YLT", name: "Young's Literal Translation", group: "Classic English", lang: "en", note: "1898, very literal · Public domain", search: "web", url: "https://ebible.org/Scriptures/details.php?id=engylt" },
  { id: "eng_dby", label: "DBY", name: "Darby Translation", group: "Classic English", lang: "en", note: "1890 · Public domain", search: "web", url: "https://ebible.org/Scriptures/details.php?id=engDBY" },
  { id: "yor_bib", label: "Yorùbá", name: "Bíbélì Mímọ́ ní Èdè Yorùbá Òde-Òní", english: "Yoruba Contemporary Bible", group: "Nigerian languages", lang: "yo", note: "Yorùbá Contemporary Bible", search: null, url: "https://ebible.org/Scriptures/details.php?id=yor", credit: { text: "© 2009, 2017 Biblica, Inc.", ...CC_BY_SA } },
  { id: "ibo_bib", label: "Igbo", name: "Baịbụlụ Nsọ nʼIgbo Ndị Ugbu a", english: "Igbo Contemporary Bible", group: "Nigerian languages", lang: "ig", note: "Igbo Contemporary Bible", search: null, url: "https://ebible.org/Scriptures/details.php?id=ibo", credit: { text: "© 2020 Biblica, Inc.", ...CC_BY_SA } },
  { id: "hau_bib", label: "Hausa", name: "Littafi Mai Tsarki, Sabon Rai Don Kowa", english: "Hausa Contemporary Bible", group: "Nigerian languages", lang: "ha", note: "Hausa Contemporary Bible", search: "ha_con", url: "https://ebible.org/Scriptures/details.php?id=hausa", credit: { text: "© 2009, 2020 Biblica, Inc.", ...CC_BY_SA } },
];
/**
 * Copyrighted versions people ask for. Their text can't be hosted here without a publisher licence,
 * so the reader links to the same passage on BibleGateway, which is licensed to show them.
 */
export const EXTERNAL_VERSIONS = [
  // The four most asked for at New Birth come first; the rest sit behind "more".
  { code: "NIV", name: "New International Version" },
  { code: "NKJV", name: "New King James Version" },
  { code: "GNT", name: "Good News Translation (Good News Bible)" },
  { code: "AMP", name: "Amplified Bible" },
  { code: "ESV", name: "English Standard Version" },
  { code: "NLT", name: "New Living Translation" },
  { code: "NASB", name: "New American Standard Bible" },
  { code: "CSB", name: "Christian Standard Bible" },
  { code: "MSG", name: "The Message" },
  { code: "AMPC", name: "Amplified Bible, Classic Edition" },
  { code: "NRSVUE", name: "New Revised Standard Version Updated Edition" },
  { code: "RSV", name: "Revised Standard Version" },
  { code: "CEV", name: "Contemporary English Version" },
  { code: "ERV", name: "Easy-to-Read Version" },
  { code: "NIRV", name: "New International Reader's Version" },
  { code: "NLV", name: "New Life Version" },
  { code: "NCV", name: "New Century Version" },
  { code: "ICB", name: "International Children's Bible" },
  { code: "CEB", name: "Common English Bible" },
  { code: "GW", name: "GOD'S WORD Translation" },
  { code: "TLB", name: "The Living Bible" },
  { code: "PHILLIPS", name: "J.B. Phillips New Testament" },
  { code: "LSB", name: "Legacy Standard Bible" },
  { code: "NET", name: "New English Translation (NET Bible)" },
  { code: "NIVUK", name: "New International Version (UK)" },
];
export const externalPassageUrl = (code, ref) => `https://www.biblegateway.com/passage/?search=${encodeURIComponent(ref)}&version=${code}`;

export const DEFAULT_TRANSLATION = "BSB";
/* ---------------------- translations from the full library ---------------------- */
// Readers can pick any of ~1,500 openly licensed translations (src/data/bibleCatalog.json).
// The ones they've used are kept in their settings and registered here so every page can name them.
const library = new Map();
export const LIBRARY_GROUP = "Your other translations";

/** Turn a compact catalog entry into the same shape as TRANSLATIONS. */
export function fromCatalog(c) {
  return {
    id: c.id, label: c.s || c.l, name: c.n, english: c.e, group: LIBRARY_GROUP, lang: c.c, dir: c.d,
    language: c.l, books: c.b, note: `${c.l} translation`, search: null, url: c.u, library: true,
  };
}
export function registerTranslations(list = []) {
  for (const t of list) if (t?.id && !TRANSLATIONS.some((x) => x.id === t.id)) library.set(t.id, t);
}
export const isKnownTranslation = (id) => TRANSLATIONS.some((t) => t.id === id) || library.has(id);

export const translationById = (id) => {
  if (!id) return TRANSLATIONS[0];
  return TRANSLATIONS.find((t) => t.id === id) ?? library.get(id)
    // A shared link to a translation this browser hasn't used yet: still readable, named by its id.
    ?? { id, label: id, name: id, group: LIBRARY_GROUP, search: null, url: "https://bible.helloao.org/", library: true };
};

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
    // Recorded narrations. Wordproject recordings are left out: its terms don't allow reuse elsewhere.
    audio: Object.entries(json.thisChapterAudioLinks ?? {}).filter(([id, url]) => id !== "wordproject" && typeof url === "string").map(([id, url]) => ({ id, url })),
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
        if (book) out.push({ book, chapter: Number(ch), verse: Number(v), text: String(obj.text ?? "").replace(/¶\s*/g, "").trim() });
        if (out.length >= limit) return { results: out, total: json.paging?.total ?? out.length, capped };
      }
    }
  }
  return { results: out, total: json.paging?.total ?? out.length, capped };
}
