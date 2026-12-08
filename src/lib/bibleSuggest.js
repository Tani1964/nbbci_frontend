// Autocomplete for Bible search: books, chapters, verses, topics and recent searches.
// Pure functions (no React) so they can be unit-tested; verse previews are added by the UI.
import { BOOKS } from "../data/bibleBooks.js";
import { bookById, findBook, formatReference, parseReference } from "./bible.js";

/* ------------------------------ canon structure ------------------------------ */
export const CATEGORIES = [
  { id: "law", t: "OT", name: "Law", books: ["GEN", "EXO", "LEV", "NUM", "DEU"] },
  { id: "ot-history", t: "OT", name: "History", books: ["JOS", "JDG", "RUT", "1SA", "2SA", "1KI", "2KI", "1CH", "2CH", "EZR", "NEH", "EST"] },
  { id: "wisdom", t: "OT", name: "Poetry & Wisdom", books: ["JOB", "PSA", "PRO", "ECC", "SNG"] },
  { id: "major", t: "OT", name: "Major Prophets", books: ["ISA", "JER", "LAM", "EZK", "DAN"] },
  { id: "minor", t: "OT", name: "Minor Prophets", books: ["HOS", "JOL", "AMO", "OBA", "JON", "MIC", "NAM", "HAB", "ZEP", "HAG", "ZEC", "MAL"] },
  { id: "gospels", t: "NT", name: "Gospels", books: ["MAT", "MRK", "LUK", "JHN"] },
  { id: "acts", t: "NT", name: "The Early Church", books: ["ACT"] },
  { id: "paul", t: "NT", name: "Paul's Letters", books: ["ROM", "1CO", "2CO", "GAL", "EPH", "PHP", "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM"] },
  { id: "general", t: "NT", name: "General Letters", books: ["HEB", "JAS", "1PE", "2PE", "1JN", "2JN", "3JN", "JUD"] },
  { id: "prophecy", t: "NT", name: "Prophecy", books: ["REV"] },
];
export const TESTAMENTS = [
  { id: "OT", name: "Old Testament", books: 39 },
  { id: "NT", name: "New Testament", books: 27 },
];

/** Search scopes understood by Bible SuperSearch's `reference` parameter. */
export const SCOPES = [
  { id: "all", label: "Whole Bible", ref: null },
  { id: "OT", label: "Old Testament", ref: "Old Testament" },
  { id: "NT", label: "New Testament", ref: "New Testament" },
  { id: "gospels", label: "Gospels", ref: "Matthew - John" },
  { id: "paul", label: "Paul's letters", ref: "Romans - Philemon" },
  { id: "wisdom", label: "Poetry & Wisdom", ref: "Job - Song of Solomon" },
  { id: "prophets", label: "Prophets", ref: "Isaiah - Malachi" },
];
export const scopeRef = (scope) => SCOPES.find((s) => s.id === scope)?.ref ?? bookById(scope)?.name ?? null;
export const scopeLabel = (scope) => SCOPES.find((s) => s.id === scope)?.label ?? bookById(scope)?.name ?? "Whole Bible";

/* ------------------------------ starter content ------------------------------ */
export const POPULAR = [
  { book: "JHN", chapter: 3, verse: 16, note: "For God so loved the world" },
  { book: "PSA", chapter: 23, note: "The Lord is my shepherd" },
  { book: "JER", chapter: 29, verse: 11, note: "Plans to give you hope" },
  { book: "ROM", chapter: 8, verse: 28, note: "All things work together" },
  { book: "PHP", chapter: 4, verse: 13, note: "Strength through Christ" },
  { book: "PRO", chapter: 3, verse: 5, verseEnd: 6, note: "Trust in the Lord" },
  { book: "ISA", chapter: 40, verse: 31, note: "Wings like eagles" },
  { book: "MAT", chapter: 11, verse: 28, note: "Come to me, all who are weary" },
];

/** Topics map to the word that actually appears in the text. */
export const TOPICS = [
  { label: "Love", q: "love" }, { label: "Peace", q: "peace" }, { label: "Faith", q: "faith" },
  { label: "Hope", q: "hope" }, { label: "Grace", q: "grace" }, { label: "Forgiveness", q: "forgive" },
  { label: "Fear", q: "fear not" }, { label: "Strength", q: "strength" }, { label: "Joy", q: "joy" },
  { label: "Prayer", q: "pray" }, { label: "Healing", q: "heal" }, { label: "Wisdom", q: "wisdom" },
  { label: "Salvation", q: "salvation" }, { label: "Comfort", q: "comfort" }, { label: "Anxiety", q: "anxious" },
  { label: "Patience", q: "patience" }, { label: "Marriage", q: "husband wife" }, { label: "Children", q: "children" },
  { label: "Money", q: "money" }, { label: "Thankfulness", q: "thanks" }, { label: "Courage", q: "courage" },
  { label: "Rest", q: "rest" }, { label: "Trust", q: "trust" }, { label: "Mercy", q: "mercy" },
];

/* ------------------------------ matching ------------------------------ */
const norm = (s) => s.toLowerCase().replace(/\./g, "").replace(/\s+/g, " ").replace(/^([123])\s*(?=[a-z])/, "$1 ").trim();

/** Books whose name or abbreviation starts with the text, best matches first. */
export function matchBooks(text, limit = 8) {
  const t = norm(text);
  if (!t) return [];
  const scored = [];
  BOOKS.forEach((b, i) => {
    const name = b.name.toLowerCase();
    const bare = name.replace(/^[123] /, "");
    let score = 0;
    if (name === t || b.aliases.includes(t)) score = 4;
    else if (name.startsWith(t)) score = 3;
    else if (b.aliases.some((a) => a.startsWith(t) || a.replace(/ /g, "").startsWith(t.replace(/ /g, "")))) score = 2;
    else if (bare.startsWith(t)) score = 1; // "john" also offers 1, 2, 3 John
    if (score) scored.push({ b, score, i });
  });
  return scored.sort((x, y) => y.score - x.score || x.i - y.i).slice(0, limit).map((x) => x.b);
}

/**
 * Break partial input into the stage the person has reached.
 * "jo" → { stage: "book" }; "john 3" → { stage: "chapter" }; "john 3:1" → { stage: "verse" }.
 */
export function parsePartial(input) {
  const raw = (input ?? "").replace(/\s+/g, " ").trimStart();
  const m = raw.toLowerCase().replace(/\./g, "").match(/^((?:[123] ?)?[a-z][a-z ]*?)(?:\s+(\d*)(?:\s*:\s*(\d*)(?:\s*[-–]\s*(\d*))?)?)?\s*$/);
  if (!m) return { stage: "text", text: raw.trim() };
  const [, bookText, ch, vs, ve] = m;
  const hasColon = /:/.test(raw);
  const trailingSpace = /\s$/.test(raw);
  const book = findBook(bookText.trim());
  if (!book) return { stage: "book", text: bookText.trim(), raw: raw.trim() };
  const b = bookById(book);
  if (ch === undefined && !trailingSpace) return { stage: "book", text: bookText.trim(), raw: raw.trim(), book };
  if (!hasColon) return { stage: "chapter", book, typed: ch ?? "", max: b.chapters };
  const chapter = Number(ch);
  if (!chapter || chapter > b.chapters) return { stage: "chapter", book, typed: ch ?? "", max: b.chapters };
  return { stage: "verse", book, chapter, typed: vs ?? "", end: ve ? Number(ve) : undefined };
}

const readTo = ({ book, chapter, verse }) => `/bible/read/${book}/${chapter}${verse ? `?v=${verse}` : ""}`;
const bookLabel = (b) => (b.id === "PSA" ? "Psalm" : b.name);

/**
 * Suggestions for the search box. Items:
 *   { id, group, kind, label, hint?, to? | fill? | q? }
 * `to` opens a passage, `fill` replaces the input text and keeps suggesting, `q` runs a word search.
 * The verse stage returns { needVerses: { book, chapter, typed } } so the UI can fetch the chapter.
 */
export function suggest(input, { recent = [] } = {}) {
  const text = (input ?? "").trim();
  const items = [];
  if (!text) {
    recent.slice(0, 5).forEach((r, i) => items.push({ id: `r${i}`, group: "Recent", kind: "recent", label: r, ...(toReference(r) ? { to: toReference(r) } : { q: r }) }));
    POPULAR.slice(0, 6).forEach((p, i) => items.push({ id: `p${i}`, group: "Popular passages", kind: "passage", label: formatReference(p), hint: p.note, to: readTo(p) }));
    TOPICS.slice(0, 6).forEach((t, i) => items.push({ id: `t${i}`, group: "Topics", kind: "topic", label: t.label, q: t.q }));
    return { items };
  }

  const p = parsePartial(input);

  if (p.stage === "verse") {
    const b = bookById(p.book);
    items.push({ id: "open", group: "Go to", kind: "passage", label: `${bookLabel(b)} ${p.chapter}`, hint: "Whole chapter", to: readTo(p) });
    return { items, needVerses: { book: p.book, chapter: p.chapter, typed: p.typed, end: p.end } };
  }

  if (p.stage === "chapter") {
    const b = bookById(p.book);
    const all = Array.from({ length: b.chapters }, (_, i) => String(i + 1));
    const matches = p.typed ? all.filter((c) => c.startsWith(p.typed)) : all;
    const exact = p.typed && Number(p.typed) <= b.chapters ? Number(p.typed) : null;
    if (exact) {
      items.push({ id: "open", group: "Go to", kind: "passage", label: `${bookLabel(b)} ${exact}`, hint: "Read chapter", to: readTo({ book: b.id, chapter: exact }) });
      items.push({ id: "verses", group: "Go to", kind: "fill", label: `${bookLabel(b)} ${exact}:`, hint: "Choose a verse", fill: `${b.name} ${exact}:` });
    }
    matches.filter((c) => Number(c) !== exact).slice(0, 8).forEach((c) =>
      items.push({ id: `c${c}`, group: `Chapters of ${b.name}`, kind: "chapter", label: `${bookLabel(b)} ${c}`, to: readTo({ book: b.id, chapter: Number(c) }) }));
    if (!matches.length) items.push({ id: "none", group: "Go to", kind: "info", label: `${b.name} has ${b.chapters} chapter${b.chapters === 1 ? "" : "s"}` });
    return { items };
  }

  // Book or free text
  const lower = text.toLowerCase();
  const books = matchBooks(p.stage === "book" ? p.text : text, 6);
  const topics = TOPICS.filter((t) => t.label.toLowerCase().startsWith(lower) || t.q.startsWith(lower)).slice(0, 4);
  const exactBook = books[0] && (books[0].name.toLowerCase() === lower || books[0].aliases.includes(lower.replace(/\./g, "")));
  const searchItem = text.length >= 2 ? { id: "search", group: "Search", kind: "search", label: `Search for “${text}”`, q: text } : null;

  if (searchItem && !exactBook) items.push(searchItem);
  books.forEach((b) => items.push({ id: `b${b.id}`, group: "Books", kind: "book", label: b.name, hint: `${b.chapters} chapter${b.chapters === 1 ? "" : "s"}`, fill: b.chapters === 1 ? `${b.name} 1:` : `${b.name} ` }));
  topics.forEach((t) => items.push({ id: `t${t.label}`, group: "Topics", kind: "topic", label: t.label, hint: t.q !== t.label.toLowerCase() ? `“${t.q}”` : undefined, q: t.q }));
  recent.filter((r) => r.toLowerCase().startsWith(lower) && r.toLowerCase() !== lower).slice(0, 3)
    .forEach((r, i) => items.push({ id: `r${i}`, group: "Recent", kind: "recent", label: r, ...(toReference(r) ? { to: toReference(r) } : { q: r }) }));
  if (searchItem && exactBook) items.push(searchItem);
  return { items };
}

/** Verse suggestions from a loaded chapter (blocks from normaliseChapter). */
export function verseItems({ book, chapter, typed }, verses, limit = 8) {
  const b = bookById(book);
  return verses
    .filter((v) => !typed || String(v.n).startsWith(typed))
    .slice(0, limit)
    .map((v) => ({ id: `v${v.n}`, group: `Verses in ${bookLabel(b)} ${chapter}`, kind: "verse", label: `${bookLabel(b)} ${chapter}:${v.n}`, hint: v.text, to: readTo({ book, chapter, verse: v.n }) }));
}

/** A link for text that is a complete reference ("Rom 8:28"), else null. */
export function toReference(text) {
  const r = parseReference(text);
  return r ? readTo(r) : null;
}

/* ------------------------------ recent searches ------------------------------ */
const RECENT_KEY = "nbbc-bible-recent";
export function getRecent() {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]").filter((x) => typeof x === "string"); } catch { return []; }
}
export function addRecent(q) {
  const t = q.trim();
  if (t.length < 2) return;
  const next = [t, ...getRecent().filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 8);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* storage full or blocked */ }
}
export function clearRecent() { try { localStorage.removeItem(RECENT_KEY); } catch { /* ignore */ } }
