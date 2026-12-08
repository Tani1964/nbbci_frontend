// Bible search box with autocomplete: books → chapters → verses (with previews), topics, recent searches.
// ARIA 1.2 combobox pattern: focus stays in the input; arrow keys move through the listbox.
import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PiMagnifyingGlass, PiBookOpenText, PiClockCounterClockwise, PiHash, PiTag, PiArrowRight, PiX } from "react-icons/pi";
import { fetchChapter, parseReference, verseText } from "../../lib/bible";
import { addRecent, clearRecent, getRecent, suggest, verseItems } from "../../lib/bibleSuggest";
import { useStudy } from "../../lib/study";

const ICONS = { recent: PiClockCounterClockwise, passage: PiBookOpenText, verse: PiBookOpenText, chapter: PiHash, fill: PiArrowRight, book: PiBookOpenText, topic: PiTag, search: PiMagnifyingGlass };

const SIZES = {
  lg: { input: "!min-h-[56px] text-lg !pl-12 !pr-28", icon: "left-5", button: true },
  md: { input: "!min-h-[52px] !pl-11 !pr-24", icon: "left-4", button: true },
  sm: { input: "!min-h-[40px] !py-2 !pl-9 !pr-8 text-sm", icon: "left-3 !h-4 !w-4", button: false },
};

/**
 * @param onSearch  called with a word search; default goes to /bible/search?q=
 * @param value/onChange  optional controlled text (the search page keeps it in the URL)
 */
export default function BibleSearchBox({ size = "md", placeholder = "Book, chapter, verse or word", label = "Search the Bible or go to a passage", onSearch, initial = "", autoFocus = false, keepText = true, className = "" }) {
  const navigate = useNavigate();
  const { settings } = useStudy();
  const [text, setText] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState(getRecent);
  const [verses, setVerses] = useState({ key: null, list: [] });
  const input = useRef(null);
  const wrap = useRef(null);
  const listId = useId();
  const optId = (i) => `${listId}-o${i}`;
  const sz = SIZES[size];

  useEffect(() => { setText(initial); }, [initial]);

  const { items: baseItems, needVerses } = useMemo(() => suggest(text, { recent }), [text, recent]);

  // Verse stage: fetch the chapter (cached by the reader and the service worker) for previews.
  const vKey = needVerses ? `${needVerses.book}.${needVerses.chapter}` : null;
  useEffect(() => {
    if (!vKey || verses.key === vKey) return;
    const ac = new AbortController();
    const [book, chapter] = vKey.split(".");
    fetchChapter(settings.translation || "BSB", book, Number(chapter), { signal: ac.signal })
      .then((d) => setVerses({ key: vKey, list: d.blocks.filter((b) => b.type === "verse").map((b) => ({ n: b.n, text: verseText(b) })) }))
      .catch(() => setVerses({ key: vKey, list: [] }));
    return () => ac.abort();
  }, [vKey, verses.key, settings.translation]);

  const items = useMemo(() => {
    if (!needVerses) return baseItems;
    const vs = verses.key === vKey ? verseItems(needVerses, verses.list) : [];
    const loading = verses.key !== vKey ? [{ id: "loading", group: "Verses", kind: "info", label: "Loading verses…" }] : [];
    return [...baseItems, ...vs, ...loading];
  }, [baseItems, needVerses, verses, vKey]);

  const selectable = items.map((it, i) => (it.kind === "info" ? -1 : i)).filter((i) => i >= 0);

  useEffect(() => { setActive(-1); }, [text]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);
  useEffect(() => { if (active >= 0) document.getElementById(optId(active))?.scrollIntoView({ block: "nearest" }); });

  const runSearch = (q) => {
    addRecent(q); setRecent(getRecent()); setOpen(false); if (!keepText) setText("");
    if (onSearch) onSearch(q); else navigate(`/bible/search?q=${encodeURIComponent(q)}`);
  };
  const choose = (it) => {
    if (!it || it.kind === "info") return;
    if (it.fill !== undefined) { setText(it.fill); setOpen(true); input.current?.focus(); return; }
    if (it.to) {
      addRecent(it.kind === "recent" ? it.label : it.label.replace(/:$/, "")); setRecent(getRecent()); setOpen(false);
      setText(keepText ? it.label : "");
      navigate(it.to); return;
    }
    if (it.q) { setText(it.q); runSearch(it.q); }
  };
  const submit = (e) => {
    e.preventDefault();
    if (open && active >= 0) { choose(items[active]); return; }
    const q = text.trim();
    if (!q) { setOpen(true); return; }
    const r = parseReference(q);
    if (r) { addRecent(q); setRecent(getRecent()); setOpen(false); if (!keepText) setText(""); navigate(`/bible/read/${r.book}/${r.chapter}${r.verse ? `?v=${r.verse}` : ""}`); return; }
    runSearch(q);
  };
  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) { setOpen(true); return; }
      if (!selectable.length) return;
      const pos = selectable.indexOf(active);
      const next = e.key === "ArrowDown" ? selectable[(pos + 1) % selectable.length] : selectable[(pos - 1 + selectable.length) % selectable.length];
      setActive(pos === -1 && e.key === "ArrowUp" ? selectable[selectable.length - 1] : next);
    } else if (e.key === "Escape") {
      if (open) { e.preventDefault(); setOpen(false); setActive(-1); } else if (text) { e.preventDefault(); setText(""); }
    } else if (e.key === "Tab" && open && active >= 0 && items[active]?.fill !== undefined) {
      e.preventDefault(); choose(items[active]); // Tab completes a book or chapter, like a shell
    } else if (e.key === "Tab") setOpen(false);
  };

  const showList = open && items.length > 0;
  let lastGroup = null;
  return (
    <div ref={wrap} className={`relative ${className}`}>
      <form onSubmit={submit} role="search" className="relative">
        <label htmlFor={`${listId}-in`} className="sr-only">{label}</label>
        <PiMagnifyingGlass aria-hidden className={`pointer-events-none absolute top-1/2 h-5 w-5 -translate-y-1/2 text-ink-2 ${sz.icon}`} />
        <input
          ref={input} id={`${listId}-in`} value={text} autoFocus={autoFocus} autoComplete="off" spellCheck={false} enterKeyHint="search"
          role="combobox" aria-expanded={showList} aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? optId(active) : undefined}
          onChange={(e) => { setText(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onKeyDown={onKeyDown}
          placeholder={placeholder} className={`field rounded-full ${sz.input}`}
        />
        {text && (
          <button type="button" onClick={() => { setText(""); setOpen(true); input.current?.focus(); }} aria-label="Clear"
            className={`absolute top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-ink-2 hover:bg-ink/5 hover:text-ink ${sz.button ? (size === "lg" ? "right-[5.5rem]" : "right-[5rem]") : "right-0.5"}`}>
            <PiX aria-hidden className="h-4 w-4" />
          </button>
        )}
        {sz.button && <button className={`btn-primary absolute right-1.5 top-1/2 -translate-y-1/2 ${size === "lg" ? "!min-h-[44px]" : "!min-h-[40px]"}`}>Go</button>}
      </form>

      <ul id={listId} role="listbox" aria-label="Suggestions" hidden={!showList}
        className={`absolute top-full z-40 mt-2 ${size === "sm" ? "right-0 w-[min(26rem,calc(100vw-2rem))]" : "inset-x-0"} max-h-[min(70vh,28rem)] overflow-y-auto overscroll-contain rounded-lg border hairline bg-paper py-2 text-ink shadow-xl`}>
        {showList && items.map((it, i) => {
          const header = it.group !== lastGroup ? it.group : null;
          lastGroup = it.group;
          const Icon = ICONS[it.kind];
          return (
            <Fragment key={`${it.group}-${it.id}`}>
              {header && (
                <li role="presentation" className="flex items-center justify-between px-4 pb-1 pt-3 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-ink-2 first:pt-1">
                  {header}
                  {header === "Recent" && !text && (
                    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { clearRecent(); setRecent([]); }} className="normal-case tracking-normal underline underline-offset-2 hover:text-ink">Clear</button>
                  )}
                </li>
              )}
              <li id={optId(i)} role="option" aria-selected={i === active} aria-disabled={it.kind === "info" || undefined}
                onMouseDown={(e) => e.preventDefault()} onClick={() => choose(it)} onMouseMove={() => it.kind !== "info" && active !== i && setActive(i)}
                className={`flex min-h-[44px] items-center gap-3 px-4 py-2 ${it.kind === "info" ? "text-sm text-ink-2" : "cursor-pointer"} ${i === active ? "bg-plum/10" : ""}`}>
                {Icon && <Icon aria-hidden className={`h-4 w-4 shrink-0 ${i === active ? "text-plum" : "text-ink-2"}`} />}
                <span className="min-w-0 flex-1">
                  <span className={`block ${it.kind === "verse" ? "text-sm font-semibold text-plum" : "font-medium"}`}>{it.label}</span>
                  {it.hint && <span className={`block text-sm text-ink-2 ${it.kind === "verse" ? "line-clamp-2" : "truncate"}`}>{it.hint}</span>}
                </span>
                {it.fill !== undefined && i === active && <kbd className="hidden rounded border hairline px-1.5 text-[0.6875rem] text-ink-2 sm:inline">Tab</kbd>}
              </li>
            </Fragment>
          );
        })}
      </ul>
      <p className="sr-only" aria-live="polite">{showList ? `${selectable.length} suggestion${selectable.length === 1 ? "" : "s"}. Use the up and down arrows to choose.` : ""}</p>
    </div>
  );
}
