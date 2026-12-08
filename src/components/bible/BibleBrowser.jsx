// Browse the Bible step by step: testament → book (grouped by category) → chapter → verse.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PiCaretRight, PiArrowRight } from "react-icons/pi";
import { bookById, fetchChapter, verseText } from "../../lib/bible";
import { CATEGORIES, TESTAMENTS } from "../../lib/bibleSuggest";
import { useStudy } from "../../lib/study";

const label = (b) => (b.id === "PSA" ? "Psalm" : b.name);

/** Books grouped under category headings. Shared with the reader's book picker. */
export function BookGrid({ testament, filter = "", current, onPick, wide = true }) {
  const f = filter.trim().toLowerCase();
  const groups = CATEGORIES
    .filter((c) => !testament || c.t === testament)
    .map((c) => ({ ...c, list: c.books.map(bookById).filter((b) => !f || b.name.toLowerCase().includes(f) || b.aliases.some((a) => a.startsWith(f))) }))
    .filter((c) => c.list.length);
  if (!groups.length) return <p className="py-6 text-ink-2">No book matches &ldquo;{filter}&rdquo;.</p>;
  return (
    <div className="grid gap-7">
      {groups.map((g) => (
        <section key={g.id} aria-labelledby={`cat-${g.id}`}>
          <h3 id={`cat-${g.id}`} className="mb-2 flex items-baseline gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-ink-2">
            {g.name} <span className="font-normal normal-case tracking-normal">· {g.list.length} book{g.list.length === 1 ? "" : "s"}</span>
          </h3>
          <ul className={`grid grid-cols-2 gap-1 sm:grid-cols-3 ${wide ? "lg:grid-cols-4" : ""}`}>
            {g.list.map((b) => (
              <li key={b.id}>
                <button type="button" onClick={() => onPick(b)}
                  className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-sm px-3 text-left font-display text-lg transition-colors hover:bg-ink/5 ${b.id === current ? "bg-plum/10 text-plum" : ""}`}>
                  <span className="min-w-0 truncate">{b.name}</span>
                  <span className="shrink-0 font-sans text-xs text-ink-2" aria-label={`${b.chapters} chapters`}>{b.chapters}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Crumbs({ steps }) {
  return (
    <nav aria-label="Where you are" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1 text-sm">
        {steps.map((s, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <PiCaretRight aria-hidden className="h-3.5 w-3.5 text-ink-2" />}
            {s.onClick ? (
              <button type="button" onClick={s.onClick} className="min-h-[36px] rounded-full px-2 font-semibold text-plum underline-offset-4 hover:underline">{s.label}</button>
            ) : (
              <span aria-current="step" className="px-2 font-semibold">{s.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default function BibleBrowser() {
  const { settings } = useStudy();
  const [testament, setTestament] = useState("NT");
  const [filter, setFilter] = useState("");
  const [book, setBook] = useState(null);
  const [chapter, setChapter] = useState(null);
  const [verses, setVerses] = useState({ status: "idle", list: [] });
  const [preview, setPreview] = useState(null);
  const heading = useRef(null);
  const b = book ? bookById(book) : null;

  useEffect(() => {
    if (!book || !chapter) return;
    const ac = new AbortController();
    setVerses({ status: "loading", list: [] }); setPreview(null);
    fetchChapter(settings.translation || "BSB", book, chapter, { signal: ac.signal })
      .then((d) => setVerses({ status: "ready", list: d.blocks.filter((x) => x.type === "verse").map((x) => ({ n: x.n, text: verseText(x) })) }))
      .catch((e) => { if (e.name !== "AbortError") setVerses({ status: "error", list: [], error: e.message }); });
    return () => ac.abort();
  }, [book, chapter, settings.translation]);

  // Move focus to the new step's heading so keyboard and screen-reader users follow along.
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } heading.current?.focus({ preventScroll: false }); }, [book, chapter, testament]);

  const t = TESTAMENTS.find((x) => x.id === (b?.t ?? testament));
  const reset = () => { setBook(null); setChapter(null); };
  const crumbs = [{ label: "Bible", onClick: book ? reset : undefined }];
  if (b) crumbs.push({ label: t.name, onClick: () => { setTestament(b.t); reset(); } });
  if (b) crumbs.push({ label: b.name, onClick: chapter ? () => setChapter(null) : undefined });
  if (b && chapter) crumbs.push({ label: `Chapter ${chapter}` });

  const pickBook = (x) => { setBook(x.id); setChapter(x.chapters === 1 ? 1 : null); setFilter(""); };

  return (
    <div>
      {b && <Crumbs steps={crumbs} />}

      {!b && (
        <>
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <div role="tablist" aria-label="Testament" className="flex gap-1 rounded-full bg-ink/5 p-1">
              {TESTAMENTS.map((x) => (
                <button key={x.id} role="tab" aria-selected={testament === x.id} type="button" onClick={() => setTestament(x.id)}
                  className={`min-h-[40px] rounded-full px-4 text-sm font-semibold transition-colors ${testament === x.id ? "bg-paper text-ink shadow-sm" : "text-ink-2 hover:text-ink"}`}>
                  {x.name} <span className="font-normal text-ink-2">· {x.books}</span>
                </button>
              ))}
            </div>
            <label htmlFor="browse-filter" className="sr-only">Filter books</label>
            <input id="browse-filter" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter books…" autoComplete="off"
              className="field !min-h-[44px] max-w-[14rem] rounded-full !py-2 text-sm" />
          </div>
          <h3 ref={heading} tabIndex={-1} className="sr-only">{filter ? "Matching books" : `${t.name} books`}</h3>
          {/* While filtering, search both testaments so "john" finds the Gospel and the letters. */}
          <BookGrid testament={filter ? null : testament} filter={filter} onPick={pickBook} />
        </>
      )}

      {b && !chapter && (
        <>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
            <h3 ref={heading} tabIndex={-1} className="font-display text-display-s outline-none">Choose a chapter of {b.name}</h3>
            <Link to={`/bible/read/${b.id}/1`} className="link-arrow text-sm">Start at chapter 1</Link>
          </div>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-2">
            {Array.from({ length: b.chapters }, (_, i) => i + 1).map((c) => (
              <li key={c}>
                <button type="button" onClick={() => setChapter(c)} aria-label={`${label(b)} chapter ${c}`}
                  className="grid h-12 w-full place-items-center rounded-sm border hairline font-semibold tabular-nums transition-colors hover:border-plum hover:text-plum">
                  {c}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {b && chapter && (
        <>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
            <h3 ref={heading} tabIndex={-1} className="font-display text-display-s outline-none">Choose a verse in {label(b)} {chapter}</h3>
            <Link to={`/bible/read/${b.id}/${chapter}`} className="btn-outline !min-h-[40px]">Read the whole chapter <PiArrowRight aria-hidden className="h-4 w-4" /></Link>
          </div>
          {verses.status === "loading" && <p className="text-ink-2" aria-busy="true">Loading verses…</p>}
          {verses.status === "error" && <p role="alert" className="border-l-2 border-plum bg-paper-2 p-5">{verses.error}</p>}
          {verses.status === "ready" && (
            <>
              <p className="mb-3 text-sm text-ink-2">{verses.list.length} verses. Choose one to open it in the reader.</p>
              <div id="verse-preview" aria-live="polite" className="mb-5 min-h-[6rem] border-l-2 border-plum bg-paper-2 p-5">
                {preview ? (
                  <>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-plum">{label(b)} {chapter}:{preview.n}</p>
                    <p className="mt-1.5 font-display text-[1.2rem] leading-relaxed">{preview.text}</p>
                  </>
                ) : <p className="text-ink-2">On a computer, point at a number to preview the verse here.</p>}
              </div>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5">
                {verses.list.map((v) => (
                  <li key={v.n}>
                    <Link to={`/bible/read/${b.id}/${chapter}?v=${v.n}`} aria-label={`${label(b)} ${chapter}:${v.n}`} aria-describedby="verse-preview"
                      onMouseEnter={() => setPreview(v)} onFocus={() => setPreview(v)}
                      className={`grid h-11 w-full place-items-center rounded-sm border hairline text-sm font-semibold tabular-nums transition-colors hover:border-plum hover:text-plum ${preview?.n === v.n ? "border-plum text-plum" : ""}`}>
                      {v.n}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  );
}

