import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  PiCaretLeft, PiCaretRight, PiCaretDown, PiTextAa, PiArrowsOutSimple, PiArrowsInSimple, PiBookmarkSimple, PiBookmarkSimpleFill,
  PiNotePencil, PiCopy, PiShareNetwork, PiFolderSimplePlus, PiX, PiEraser, PiArrowClockwise, PiArrowUpRight, PiHeadphones,
} from "react-icons/pi";
import { DEFAULT_TRANSLATION, EXTERNAL_VERSIONS, LIBRARY_GROUP, TRANSLATIONS, fromCatalog, registerTranslations, TRANSLATION_GROUPS, adjacentChapter, externalPassageUrl, bookById, fetchChapter, formatReference, translationById, verseText } from "../../lib/bible";
import { HIGHLIGHTS, study, useStudy, verseKey } from "../../lib/study";
import { usePageMeta } from "../../lib/hooks";
import BookPicker from "../../components/bible/BookPicker";
import BibleSearchBox from "../../components/bible/BibleSearchBox";
import TranslationLibrary from "../../components/bible/TranslationLibrary";
import ListenBar from "../../components/bible/ListenBar";
import { listenSession } from "../../lib/listenSession";
import { BibleNav, shareOrCopy, toast, useChapter } from "../../components/bible/common";

const THEMES = [
  { id: "paper", label: "Paper" },
  { id: "sepia", label: "Sepia" },
  { id: "night", label: "Night" },
];

/* --------------------------- verse rendering --------------------------- */
function Verse({ block, selected, onToggle, highlight, hasNote, bookmarked, redLetter, footnotes, flash, speaking }) {
  const poem = block.segs.some((s) => s.poem);
  const Tag = poem ? "div" : "span";
  return (
    <Tag
      id={`v${block.n}`}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-current={speaking || undefined}
      onClick={(e) => { if (!e.target.closest("details")) onToggle(block.n); }}
      onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.target.closest("details")) { e.preventDefault(); onToggle(block.n); } }}
      className={`verse cursor-pointer rounded-[3px] outline-offset-2 transition-[background-color,box-shadow] duration-300 ${selected ? "is-selected" : ""} ${flash ? "is-flash" : ""} ${speaking ? "is-speaking" : ""} ${poem ? "block" : ""}`}
      style={highlight ? { backgroundColor: HIGHLIGHTS.find((h) => h.id === highlight)?.css } : undefined}
    >
      <sup className="verse-num mr-1 select-none font-sans text-[0.62em] font-semibold text-plum">{block.n}</sup>
      {(highlight || bookmarked || hasNote) && <span className="sr-only">({[highlight && "highlighted", bookmarked && "bookmarked", hasNote && "has a note"].filter(Boolean).join(", ")}) </span>}
      {bookmarked && <PiBookmarkSimpleFill aria-hidden className="mr-0.5 inline h-[0.7em] w-[0.7em] -translate-y-[0.35em] text-plum" />}
      {hasNote && <PiNotePencil aria-hidden className="mr-0.5 inline h-[0.7em] w-[0.7em] -translate-y-[0.35em] text-plum" />}
      {segsForRender(block.segs, poem).map((s, i) => {
        if (s.br) return <br key={i} />;
        const notes = footnotes && s.notes?.length ? s.notes.map((n, j) => <Footnote key={`n${j}`} note={n} />) : null;
        if (s.note !== undefined) return footnotes ? <Footnote key={i} note={s} /> : null;
        const cls = `${s.jesus && redLetter ? "text-[rgb(166_42_58)] dark:text-[rgb(240_140_150)] reader-jesus" : ""} ${s.descriptive ? "block font-sans text-[0.78em] italic text-ink-2" : ""}`;
        if (s.poem) return <span key={i} className={`block ${cls}`} style={{ paddingLeft: `${(s.poem - 1) * 1.5}em` }}>{s.text}{notes} </span>;
        return <span key={i} className={cls}>{s.text}{notes} </span>;
      })}
    </Tag>
  );
}

function Footnote({ note }) {
  return (
    <details className="footnote inline">
      <summary className="inline-flex min-h-[24px] min-w-[24px] cursor-pointer list-none items-center justify-center align-super font-sans text-[0.6em] font-semibold leading-none text-plum/80 hover:text-plum"><span aria-hidden>{note.caller === "+" ? "†" : "*"}</span><span className="sr-only">Footnote</span></summary>
      <span className="mx-1 rounded-sm bg-paper-2 px-2 py-0.5 font-sans text-[0.72em] not-italic text-ink-2">{note.note}</span>
    </details>
  );
}

/**
 * Prepare segments for display: footnote markers attach to the text before them
 * (so they never sit on a line of their own), and in poetry explicit line breaks
 * are dropped because each poetic line is already a block.
 */
function segsForRender(segs, poem) {
  const out = [];
  for (const s of segs) {
    if (s.note !== undefined && out.length && out[out.length - 1].text !== undefined) {
      const prev = out[out.length - 1];
      out[out.length - 1] = { ...prev, notes: [...(prev.notes ?? []), s] };
    } else if (s.br && poem) {
      continue;
    } else out.push(s);
  }
  return out;
}

/** Group blocks into paragraphs at line breaks and headings. */
function toParagraphs(blocks) {
  const out = [];
  let para = [];
  const flush = () => { if (para.length) out.push({ type: "p", verses: para }); para = []; };
  for (const b of blocks) {
    if (b.type === "verse") para.push(b);
    else { flush(); if (b.type === "heading" || b.type === "subtitle") out.push(b); }
  }
  flush();
  return out;
}

/** Download every chapter of a book so it can be read offline (the service worker keeps them). */
function SaveOffline({ translation, book }) {
  const b = bookById(book);
  const [state, setState] = useState({ status: "idle", done: 0 });
  useEffect(() => setState({ status: "idle", done: 0 }), [translation, book]);
  const run = async () => {
    setState({ status: "saving", done: 0 });
    let done = 0, failed = 0;
    const queue = Array.from({ length: b.chapters }, (_, i) => i + 1);
    const worker = async () => {
      while (queue.length) {
        const c = queue.shift();
        try { await fetchChapter(translation, book, c); } catch { failed++; }
        setState({ status: "saving", done: ++done });
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    setState({ status: failed ? "partial" : "saved", done, failed });
  };
  const hasSW = typeof navigator !== "undefined" && !!navigator.serviceWorker?.controller;
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-2">Offline</p>
      {state.status === "idle" && <button type="button" onClick={run} className="btn-outline !min-h-[40px] !px-4 text-sm">Save {b.name} for offline</button>}
      {state.status === "saving" && <p className="text-sm" aria-live="polite">Saving… {state.done} of {b.chapters} chapters</p>}
      {state.status === "saved" && <p className="text-sm" aria-live="polite">{b.name} is saved{hasSW ? " on this device. It will open without a connection." : " for this session."}</p>}
      {state.status === "partial" && <p className="text-sm" aria-live="polite">Saved {state.done - state.failed} of {b.chapters}. Check your connection and try again. <button type="button" onClick={run} className="font-semibold underline">Retry</button></p>}
    </div>
  );
}

/* --------------------------- small dialogs --------------------------- */
function Modal({ open, onClose, title, children }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (open && d && !d.open) d.showModal(); if (!open && d?.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} aria-label={title}
      className="bible-dialog w-[min(32rem,92vw)] rounded-md bg-paper p-0 text-ink backdrop:bg-black/40">
      <div className="flex items-center justify-between border-b hairline px-5 py-3">
        <h2 className="font-display text-display-s">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full hover:bg-ink/5"><PiX aria-hidden className="h-5 w-5" /></button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

/* ------------------------------ translation menu ------------------------------ */
const LIBRARY = "__library";
/** Curated groups, the reader's own library picks, then a door to all ~1,500. */
function TranslationOptions({ exclude, current }) {
  const { settings } = useStudy();
  const mine = (settings.libraryTranslations ?? []).filter((t) => t.id !== exclude);
  // A shared ?t= link to a translation not in either list still needs an option to show as selected.
  const orphan = current && current !== exclude && !TRANSLATIONS.some((t) => t.id === current) && !mine.some((t) => t.id === current) ? translationById(current) : null;
  const text = (t) => (t.english ? `${t.label} (${t.english})` : `${t.label} · ${t.name}`);
  return (
    <>
      {TRANSLATION_GROUPS.map((g) => (
        <optgroup key={g} label={g}>
          {TRANSLATIONS.filter((t) => t.group === g && t.id !== exclude).map((t) => <option key={t.id} value={t.id}>{text(t)}</option>)}
        </optgroup>
      ))}
      {(mine.length > 0 || orphan) && (
        <optgroup label={LIBRARY_GROUP}>
          {orphan && <option value={orphan.id}>{orphan.label}</option>}
          {mine.map((t) => <option key={t.id} value={t.id}>{`${t.language ?? ""}${t.language ? " · " : ""}${t.english || t.name}`}</option>)}
        </optgroup>
      )}
      <optgroup label="More">
        <option value={LIBRARY}>All translations (1,500+ in 1,100+ languages)…</option>
      </optgroup>
    </>
  );
}

/* --------------------------------- page --------------------------------- */
export default function Reader() {
  const { book = "JHN", chapter: chParam = "1" } = useParams();
  const chapter = Number(chParam);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const st = useStudy();
  const { settings } = st;
  // ?t= accepts any catalog id so shared links to library translations work.
  const tParam = params.get("t");
  const translation = tParam && /^[A-Za-z0-9_-]{2,40}$/.test(tParam) ? tParam : settings.translation;
  const compareWith = settings.compareWith && settings.compareWith !== translation ? settings.compareWith : null;
  const b = bookById(book);

  const primary = useChapter(b ? translation : null, book, chapter);
  const secondary = useChapter(compareWith && b ? compareWith : null, book, chapter);

  const [selected, setSelected] = useState(() => new Set());
  const [picker, setPicker] = useState(false);
  const [libraryFor, setLibraryFor] = useState(null); // "read" | "compare" | null
  const [moreVersions, setMoreVersions] = useState(false);
  const [listening, setListeningState] = useState(() => listenSession.open);
  const setListening = (v) => setListeningState((was) => { const now = typeof v === "function" ? v(was) : v; listenSession.open = now; if (!now) listenSession.resumeUntil = 0; return now; });
  const [speaking, setSpeaking] = useState(null);
  // Follow the verse being read aloud, without yanking the page if it's already in view.
  useEffect(() => {
    if (!speaking) return;
    const el = document.getElementById(`v${speaking}`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 140 || r.bottom > window.innerHeight - 140) el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [speaking]);
  const [panel, setPanel] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [collOpen, setCollOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [focus, setFocus] = useState(false);
  const [flash, setFlash] = useState(null);
  const headingRef = useRef(null);
  const toolbarRef = useRef(null);
  const panelBtn = useRef(null);
  const closePanel = (refocus = false) => { setPanel(false); if (refocus) panelBtn.current?.focus(); };

  // The settings panel closes on Escape, on a tap outside the toolbar, and when the chapter changes.
  useEffect(() => { setPanel(false); }, [book, chapter]);
  useEffect(() => {
    if (!panel) return;
    const onDown = (e) => { if (!toolbarRef.current?.contains(e.target)) setPanel(false); };
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); closePanel(true); } };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey, true); };
  }, [panel]);

  const tr = translationById(translation);
  // A shared link to a library translation this browser hasn't used: look up its name and licence.
  const [, setNamed] = useState(0);
  useEffect(() => {
    if (!tr.library || tr.language) return;
    let alive = true;
    import("../../data/bibleCatalog.json").then((m) => {
      const c = m.default.find((x) => x.id === translation);
      if (c && alive) { registerTranslations([fromCatalog(c)]); setNamed((n) => n + 1); }
    }).catch(() => {});
    return () => { alive = false; };
  }, [translation, tr.library, tr.language]);
  const label = b ? formatReference({ book, chapter }) : "Not found";
  usePageMeta({ title: `${label} (${translationById(translation).label}) · Bible`, description: `Read ${label} in the ${translationById(translation).name} on the New Birth Baptist Church website.`, path: `/bible/read/${book}/${chapter}` });

  // reset selection on navigation; record history; jump to ?v=
  useEffect(() => { setSelected(new Set()); }, [book, chapter, translation]);
  useEffect(() => {
    if (primary.status !== "ready") return;
    study.recordVisit(translation, book, chapter);
    const v = Number(params.get("v"));
    if (v) {
      requestAnimationFrame(() => {
        document.getElementById(`v${v}`)?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        setFlash(v);
        setTimeout(() => setFlash(null), 2400);
      });
    } else {
      window.scrollTo({ top: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primary.status, book, chapter, translation]);

  // focus mode hides site chrome
  useEffect(() => {
    document.documentElement.classList.toggle("reading-focus", focus);
    return () => document.documentElement.classList.remove("reading-focus");
  }, [focus]);

  const go = (ref) => { if (ref) navigate(`/bible/read/${ref.book}/${ref.chapter}${params.get("t") ? `?t=${params.get("t")}` : ""}`); };
  const chooseTranslation = (id) => {
    study.setSetting("translation", id);
    if (params.get("t")) { params.delete("t"); setParams(params, { replace: true }); }
  };
  const prev = adjacentChapter(book, chapter, -1);
  const next = adjacentChapter(book, chapter, 1);

  // keyboard: ← → chapters, Esc clears selection / leaves focus mode
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest("input, textarea, select, dialog[open]") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowLeft" && prev) go(prev);
      if (e.key === "ArrowRight" && next) go(next);
      if (e.key === "Escape") { if (selected.size) setSelected(new Set()); else if (focus) setFocus(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const toggle = (n) => setSelected((s) => { const x = new Set(s); x.has(n) ? x.delete(n) : x.add(n); return x; });
  const sel = [...selected].sort((a, b) => a - b);
  const selKeys = sel.map((n) => verseKey(book, chapter, n));
  const selRef = sel.length ? formatReference({ book, chapter, verse: sel[0], verseEnd: sel.length > 1 && sel[sel.length - 1] - sel[0] === sel.length - 1 ? sel[sel.length - 1] : undefined }) + (sel.length > 1 && sel[sel.length - 1] - sel[0] !== sel.length - 1 ? ` (+${sel.length - 1} more)` : "") : "";
  const selText = () => (primary.data?.blocks ?? []).filter((x) => x.type === "verse" && selected.has(x.n)).map(verseText).join(" ");
  const tLabel = translationById(translation).label;

  const doCopy = async () => {
    await navigator.clipboard.writeText(`“${selText()}” — ${selRef} (${tLabel})`);
    toast("Copied with reference");
  };
  const doShare = async () => {
    const r = await shareOrCopy({ title: selRef, text: `“${selText()}” — ${selRef} (${tLabel})`, url: `${location.origin}/bible/read/${book}/${chapter}?v=${sel[0]}` });
    if (r === "copied") toast("Link and verse copied");
  };
  const allBookmarked = selKeys.length > 0 && selKeys.every((k) => st.bookmarks.some((x) => x.key === k));

  const paragraphs = useMemo(() => (primary.data ? toParagraphs(primary.data.blocks) : []), [primary.data]);
  const secondaryVerses = useMemo(() => new Map((secondary.data?.blocks ?? []).filter((x) => x.type === "verse").map((x) => [x.n, x])), [secondary.data]);

  if (!b) {
    return (
      <section className="container-site py-section">
        <h1 className="text-display-l">We couldn&rsquo;t find that book.</h1>
        <p className="mt-4 text-ink-2">Try the book list, or search for a reference such as &ldquo;John 3:16&rdquo;.</p>
        <Link to="/bible/read/JHN/1" className="btn-primary mt-8">Open John 1</Link>
      </section>
    );
  }

  return (
    <div className={`reader reader--${settings.theme} min-h-screen`} style={{ "--reader-size": `${settings.fontSize}rem` }}>
      <div className="reader-chrome"><BibleNav /></div>

      {/* Toolbar */}
      <div ref={toolbarRef} className="reader-toolbar sticky top-[72px] z-30 border-b hairline bg-[var(--reader-bg)] md:top-20">
        <div className="container-site flex items-center gap-1.5 py-2 sm:gap-2">
          <button type="button" onClick={() => setPicker(true)} className="inline-flex min-h-[44px] min-w-0 items-center gap-1.5 rounded-full px-2 font-display text-lg hover:bg-ink/5 sm:px-3 sm:text-xl" aria-haspopup="dialog">
            <span className="truncate">{label}</span> <PiCaretDown aria-hidden className="h-4 w-4 shrink-0 text-ink-2" />
          </button>
          {/* Shows the short code; the native menu underneath lists the full names. */}
          <div className="relative inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-ink/15 px-3 text-sm font-semibold focus-within:ring-2 focus-within:ring-plum">
            <span aria-hidden lang={tr.lang}>{tr.label}</span>
            <PiCaretDown aria-hidden className="h-3.5 w-3.5 text-ink-2" />
            <label className="sr-only" htmlFor="tr-select">Translation</label>
            <select id="tr-select" value={translation} onChange={(e) => { if (e.target.value === LIBRARY) { setLibraryFor("read"); return; } chooseTranslation(e.target.value); }}
              className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0">
              <TranslationOptions exclude={null} current={translation} />
            </select>
          </div>
          <div className="ml-auto hidden min-w-0 flex-1 sm:block sm:max-w-xs">
            <BibleSearchBox size="sm" placeholder="Go to “Ps 23” or search" label="Go to a passage or search" keepText={false} />
          </div>
          <button type="button" onClick={() => setListening((l) => !l)} aria-pressed={listening} aria-label={listening ? "Hide audio player" : "Listen to this chapter"} title="Listen"
            className={`ml-auto grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5 sm:ml-0 ${listening ? "bg-plum/10 text-plum" : ""}`}>
            <PiHeadphones aria-hidden className="h-5 w-5" />
          </button>
          <button ref={panelBtn} type="button" onClick={() => setPanel((p) => !p)} aria-expanded={panel} aria-controls="reader-settings" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5" aria-label="Reading settings">
            <PiTextAa aria-hidden className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => setFocus((f) => !f)} aria-pressed={focus} className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5" aria-label={focus ? "Leave focus mode" : "Focus mode"} title={focus ? "Leave focus mode (Esc)" : "Focus mode"}>
            {focus ? <PiArrowsInSimple aria-hidden className="h-5 w-5" /> : <PiArrowsOutSimple aria-hidden className="h-5 w-5" />}
          </button>
        </div>

        {panel && (
          <div id="reader-settings" className="container-site relative grid max-h-[calc(100dvh-9rem)] gap-5 overflow-y-auto overscroll-contain border-t hairline pb-5 pt-4 shadow-[0_12px_24px_-12px_rgb(0_0_0/0.35)] sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-2">Text size</p>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => study.setSetting("fontSize", Math.max(0.95, +(settings.fontSize - 0.1).toFixed(2)))} className="btn-outline !min-h-[40px] !px-4" aria-label="Smaller text">A−</button>
                <span className="w-12 text-center text-sm tabular-nums" aria-live="polite">{Math.round(settings.fontSize * 16)}px</span>
                <button type="button" onClick={() => study.setSetting("fontSize", Math.min(2, +(settings.fontSize + 0.1).toFixed(2)))} className="btn-outline !min-h-[40px] !px-4" aria-label="Larger text">A+</button>
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-2">Page</p>
              <div className="flex gap-2" role="radiogroup" aria-label="Reading theme">
                {THEMES.map((t) => (
                  <button key={t.id} type="button" role="radio" aria-checked={settings.theme === t.id} onClick={() => study.setSetting("theme", t.id)}
                    className={`reader-swatch reader-swatch--${t.id} min-h-[40px] rounded-full border px-4 text-sm font-semibold ${settings.theme === t.id ? "border-plum ring-2 ring-plum/30" : "border-ink/15"}`}>{t.label}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-ink-2" htmlFor="compare">Compare with</label>
              <select id="compare" value={settings.compareWith ?? ""} onChange={(e) => { if (e.target.value === LIBRARY) { setLibraryFor("compare"); return; } study.setSetting("compareWith", e.target.value || null); }} className="field !min-h-[40px] !py-2 text-sm">
                <option value="">Off</option>
                <TranslationOptions exclude={translation} current={settings.compareWith} />
              </select>
            </div>
            <div className="flex flex-col justify-end gap-2 text-sm">
              <label className="flex min-h-[32px] items-center gap-2"><input type="checkbox" checked={settings.redLetter} onChange={(e) => study.setSetting("redLetter", e.target.checked)} className="h-4 w-4 accent-[rgb(var(--plum))]" /> Words of Jesus in red</label>
              <label className="flex min-h-[32px] items-center gap-2"><input type="checkbox" checked={settings.footnotes} onChange={(e) => study.setSetting("footnotes", e.target.checked)} className="h-4 w-4 accent-[rgb(var(--plum))]" /> Show footnotes</label>
            </div>
            <SaveOffline translation={translation} book={book} />
            <div className="flex justify-end sm:col-span-2 lg:col-span-5">
              <button type="button" onClick={() => closePanel(true)} className="btn-primary !min-h-[44px]">Done</button>
            </div>
          </div>
        )}
      </div>

      {/* Text */}
      <article className={`container-site pb-40 pt-10 md:pt-14 ${compareWith ? "max-w-6xl" : ""}`} aria-labelledby="chapter-title" aria-busy={primary.status === "loading"}>
        <header className={`mx-auto mb-10 ${compareWith ? "" : "max-w-[38rem]"}`}>
          <p className="eyebrow mb-3" lang={tr.lang}>{tr.name}</p>
          <h1 id="chapter-title" ref={headingRef} tabIndex={-1} className="text-display-l outline-none">{label}</h1>
          {tr.lang !== "en" && primary.data?.bookName && (
            <p className="mt-2 font-display text-display-s text-ink-2" lang={tr.lang}>{primary.data.bookName} {chapter}</p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            {!listening && (
              <button type="button" onClick={() => setListening(true)} className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-plum px-4 text-sm font-semibold text-plum hover:bg-plum hover:text-plum-ink">
                <PiHeadphones aria-hidden className="h-4 w-4" /> Listen to this chapter
              </button>
            )}
            <p className="text-sm text-ink-2">Tap a verse to highlight, bookmark, note, copy or share it.</p>
          </div>
        </header>

        {primary.status === "error" && (
          <div role="alert" className="mx-auto max-w-[38rem] border-l-2 border-plum bg-paper-2 p-6">
            {primary.error.kind === "notfound" ? (
              <>
                <p className="font-display text-display-s">{label} isn&rsquo;t in this translation.</p>
                <p className="mt-2 text-ink-2">
                  {tr.books === 27 ? "It has the New Testament only." : tr.books === 39 ? "It has the Old Testament only." : tr.books && tr.books < 66 ? `It has ${tr.books} of the 66 books.` : "Some translations don't include every book."}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {tr.books === 27 && <button type="button" onClick={() => go({ book: "MAT", chapter: 1 })} className="btn-outline">Go to Matthew 1</button>}
                  <button type="button" onClick={() => chooseTranslation(DEFAULT_TRANSLATION)} className="btn-outline">Read it in the BSB</button>
                  <button type="button" onClick={() => setLibraryFor("read")} className="btn-outline">Choose another translation</button>
                </div>
              </>
            ) : (
              <>
                <p className="font-display text-display-s">{primary.error.message}</p>
                <button type="button" onClick={primary.retry} className="btn-outline mt-5"><PiArrowClockwise aria-hidden className="h-4 w-4" /> Try again</button>
              </>
            )}
          </div>
        )}

        {primary.status === "loading" && !primary.data && (
          <div className="mx-auto max-w-[38rem] space-y-4" aria-hidden>
            {Array.from({ length: 9 }, (_, i) => <div key={i} className="h-5 animate-pulse rounded bg-ink/[0.07]" style={{ width: `${70 + ((i * 37) % 30)}%` }} />)}
          </div>
        )}

        {primary.data && !compareWith && (
          <div className="reader-text mx-auto max-w-[38rem]" lang={tr.lang} dir={tr.dir}>
            {paragraphs.map((p, i) =>
              p.type === "heading" ? <h2 key={i} className="reader-heading">{p.text}</h2>
              : p.type === "subtitle" ? <p key={i} className="font-sans text-[0.8em] italic text-ink-2">{p.text}</p>
              : (
                <p key={i} className="reader-para">
                  {p.verses.map((v) => (
                    <Fragment key={v.n}>
                      <Verse block={v} selected={selected.has(v.n)} onToggle={toggle} flash={flash === v.n}
                        highlight={st.highlights[verseKey(book, chapter, v.n)]} hasNote={!!st.notes[verseKey(book, chapter, v.n)]}
                        bookmarked={st.bookmarks.some((x) => x.key === verseKey(book, chapter, v.n))}
                        redLetter={settings.redLetter} footnotes={settings.footnotes} speaking={speaking === v.n} />{" "}
                    </Fragment>
                  ))}
                </p>
              )
            )}
          </div>
        )}

        {primary.data && compareWith && (
          <div className="reader-text">
            <div className="mb-4 grid grid-cols-2 gap-6 border-b hairline pb-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink-2 md:gap-10">
              <span>{tr.english ?? tr.label}</span>
              <span>{translationById(compareWith).english ?? translationById(compareWith).label}{secondary.status === "loading" ? " · loading…" : secondary.status === "error" ? " · unavailable" : ""}</span>
            </div>
            {primary.data.blocks.filter((x) => x.type === "verse").map((v) => (
              <div key={v.n} className="grid grid-cols-2 gap-6 border-b border-line/[0.07] py-3 md:gap-10">
                <div lang={tr.lang} dir={tr.dir}>
                  <Verse block={v} selected={selected.has(v.n)} onToggle={toggle} flash={flash === v.n}
                    highlight={st.highlights[verseKey(book, chapter, v.n)]} hasNote={!!st.notes[verseKey(book, chapter, v.n)]}
                    bookmarked={st.bookmarks.some((x) => x.key === verseKey(book, chapter, v.n))} redLetter={settings.redLetter} footnotes={false} speaking={speaking === v.n} />
                </div>
                <div className="text-[0.92em] text-ink-2" lang={translationById(compareWith).lang} dir={translationById(compareWith).dir}>
                  {secondaryVerses.get(v.n) ? <><sup className="mr-1 font-sans text-[0.62em] font-semibold">{v.n}</sup>{verseText(secondaryVerses.get(v.n))}</> : null}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Chapter navigation */}
        {primary.data && (
          <nav aria-label="Chapters" className={`mx-auto mt-16 flex items-center justify-between gap-4 border-t hairline pt-8 ${compareWith ? "" : "max-w-[38rem]"}`}>
            {prev ? (
              <button type="button" onClick={() => go(prev)} className="group inline-flex min-h-[48px] items-center gap-2 text-left">
                <PiCaretLeft aria-hidden className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
                <span><span className="block text-xs uppercase tracking-[0.14em] text-ink-2">Previous</span><span className="font-display text-lg">{formatReference(prev)}</span></span>
              </button>
            ) : <span />}
            {next ? (
              <button type="button" onClick={() => go(next)} className="group inline-flex min-h-[48px] items-center gap-2 text-right">
                <span><span className="block text-xs uppercase tracking-[0.14em] text-ink-2">Next</span><span className="font-display text-lg">{formatReference(next)}</span></span>
                <PiCaretRight aria-hidden className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </button>
            ) : <span />}
          </nav>
        )}

        {primary.data && (
          <div className={`mx-auto mt-10 border hairline p-5 ${compareWith ? "" : "max-w-[38rem]"}`}>
            <p className="text-sm font-semibold">Read {label} in another version</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {(moreVersions ? EXTERNAL_VERSIONS : EXTERNAL_VERSIONS.slice(0, 4)).map((v) => (
                <li key={v.code}>
                  <a href={externalPassageUrl(v.code, label)} target="_blank" rel="noopener noreferrer" title={v.name}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-ink/15 px-4 text-sm font-semibold hover:border-plum hover:text-plum">
                    {v.code}<PiArrowUpRight aria-hidden className="h-3.5 w-3.5" /><span className="sr-only">: {v.name} on BibleGateway (opens in a new tab)</span>
                  </a>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => setMoreVersions((m) => !m)} aria-expanded={moreVersions}
                  className="inline-flex min-h-[40px] items-center rounded-full px-3 text-sm font-semibold text-plum underline-offset-4 hover:underline">
                  {moreVersions ? "Fewer" : `${EXTERNAL_VERSIONS.length - 4} more`}
                </button>
              </li>
            </ul>
            <p className="mt-3 text-xs text-ink-2">These versions are copyrighted, so they open on BibleGateway. For 1,500 openly licensed translations you can read here, choose <button type="button" onClick={() => setLibraryFor("read")} className="font-semibold text-plum underline underline-offset-2">All translations</button>.</p>
          </div>
        )}

        {primary.data && (
          <p className="mx-auto mt-10 max-w-[38rem] text-xs text-ink-2">
            <a className="underline" href={tr.url} target="_blank" rel="noopener noreferrer" lang={tr.lang}>{tr.name}<span className="sr-only"> (opens in a new tab)</span></a>
            {tr.english ? ` (${tr.english})` : ""}: {tr.credit ? <>{tr.credit.text}, licensed under <a className="underline" href={tr.credit.href} target="_blank" rel="noopener noreferrer">{tr.credit.label}<span className="sr-only"> (opens in a new tab)</span></a></> : tr.library ? <>{tr.note}. <a className="underline" href={tr.url} target="_blank" rel="noopener noreferrer">Licence and source<span className="sr-only"> (opens in a new tab)</span></a></> : tr.note}. Text from the{" "}
            <a className="underline" href="https://bible.helloao.org/" target="_blank" rel="noopener noreferrer">Free Use Bible API<span className="sr-only"> (opens in a new tab)</span></a>.
          </p>
        )}
      </article>

      {/* Selection actions */}
      {sel.length > 0 && (
        <div className={`verse-actions fixed inset-x-0 z-40 flex justify-center px-3 ${listening ? "bottom-[calc(var(--listen-h,8.5rem)+0.75rem)]" : "bottom-4"}`} role="toolbar" aria-label={`Actions for ${selRef}`}>
          <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-ink/10 bg-paper px-2 py-1.5 shadow-[0_12px_40px_-12px_rgba(30,20,25,0.45)] [scrollbar-width:none]">
            <span className="hidden whitespace-nowrap px-3 text-sm font-semibold sm:inline">{selRef}</span>
            {HIGHLIGHTS.map((h) => (
              <button key={h.id} type="button" onClick={() => { study.highlight(selKeys, h.id); setSelected(new Set()); toast(`Highlighted ${h.label.toLowerCase()}`); }}
                aria-label={`Highlight ${h.label}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5">
                <span className="h-6 w-6 rounded-full border border-ink/10" style={{ background: h.css.replace(/\/ [\d.]+\)/, "/ 0.95)") }} />
              </button>
            ))}
            <button type="button" onClick={() => { study.highlight(selKeys, null); setSelected(new Set()); }} aria-label="Remove highlight" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5"><PiEraser aria-hidden className="h-5 w-5" /></button>
            <span className="mx-1 h-6 w-px shrink-0 bg-ink/15" aria-hidden />
            <button type="button" onClick={() => { selKeys.forEach((k) => { const has = st.bookmarks.some((x) => x.key === k); if (has === allBookmarked) study.toggleBookmark(k); }); toast(allBookmarked ? "Bookmark removed" : "Bookmarked"); setSelected(new Set()); }}
              aria-label={allBookmarked ? "Remove bookmark" : "Bookmark"} className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5">
              {allBookmarked ? <PiBookmarkSimpleFill aria-hidden className="h-5 w-5 text-plum" /> : <PiBookmarkSimple aria-hidden className="h-5 w-5" />}
            </button>
            <button type="button" onClick={() => { setNoteDraft(st.notes[selKeys[0]]?.text ?? ""); setNoteOpen(true); }} aria-label="Write a note" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5"><PiNotePencil aria-hidden className="h-5 w-5" /></button>
            <button type="button" onClick={() => setCollOpen(true)} aria-label="Add to a collection" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5"><PiFolderSimplePlus aria-hidden className="h-5 w-5" /></button>
            <button type="button" onClick={doCopy} aria-label="Copy with reference" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5"><PiCopy aria-hidden className="h-5 w-5" /></button>
            <button type="button" onClick={doShare} aria-label="Share" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5"><PiShareNetwork aria-hidden className="h-5 w-5" /></button>
            <button type="button" onClick={() => setSelected(new Set())} aria-label="Clear selection" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5"><PiX aria-hidden className="h-5 w-5" /></button>
          </div>
        </div>
      )}

      {listening && (
        <ListenBar data={primary.status === "ready" ? primary.data : null} tr={tr} label={label}
          onNext={next ? () => go(next) : null} onClose={() => setListening(false)} onSpeaking={setSpeaking}
          onSwitchToRecording={translation !== DEFAULT_TRANSLATION ? () => chooseTranslation(DEFAULT_TRANSLATION) : null} />
      )}
      <TranslationLibrary open={!!libraryFor} onClose={() => setLibraryFor(null)} current={libraryFor === "compare" ? settings.compareWith : translation}
        title={libraryFor === "compare" ? "Compare with any translation" : "All translations"}
        onPick={(t) => {
          if (t.library) study.rememberTranslation(t);
          if (libraryFor === "compare") study.setSetting("compareWith", t.id); else chooseTranslation(t.id);
          setLibraryFor(null);
        }} />
      <BookPicker open={picker} onClose={() => setPicker(false)} current={{ book, chapter }} onPick={(r) => { setPicker(false); go(r); }} />

      <Modal open={noteOpen} onClose={() => setNoteOpen(false)} title={`Note on ${selRef}`}>
        <form onSubmit={(e) => { e.preventDefault(); study.setNote(selKeys[0], noteDraft); setNoteOpen(false); setSelected(new Set()); toast(noteDraft.trim() ? "Note saved on this device" : "Note removed"); }}>
          <label htmlFor="note" className="field-label">Your note</label>
          <textarea id="note" rows={6} value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} className="field resize-y" placeholder="What stood out to you?" />
          <p className="mt-2 text-xs text-ink-2">Notes are saved privately in this browser. Nothing is sent to the church.</p>
          <div className="mt-5 flex gap-3"><button type="submit" className="btn-primary">Save note</button><button type="button" onClick={() => setNoteOpen(false)} className="btn-outline">Cancel</button></div>
        </form>
      </Modal>

      <Modal open={collOpen} onClose={() => setCollOpen(false)} title={`Add ${selRef} to a collection`}>
        {st.collections.length > 0 && (
          <ul className="mb-5 divide-y divide-line/10 border-y hairline">
            {st.collections.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => { study.addToCollection(c.id, selKeys); setCollOpen(false); setSelected(new Set()); toast(`Added to “${c.name}”`); }}
                  className="flex min-h-[48px] w-full items-center justify-between px-1 text-left hover:text-plum">
                  {c.name} <span className="text-sm text-ink-2">{c.keys.length}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={(e) => { e.preventDefault(); const name = new FormData(e.currentTarget).get("name")?.toString().trim(); if (!name) return; const id = study.createCollection(name); study.addToCollection(id, selKeys); setCollOpen(false); setSelected(new Set()); toast(`Saved to “${name}”`); }}>
          <label htmlFor="newcoll" className="field-label">New collection</label>
          <div className="flex gap-2"><input id="newcoll" name="name" className="field" placeholder="e.g. Promises, Peace, Sunday notes" /><button className="btn-primary shrink-0">Create</button></div>
        </form>
      </Modal>
    </div>
  );
}
