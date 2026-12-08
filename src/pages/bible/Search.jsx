import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PiArrowRight, PiBookOpenText, PiTag } from "react-icons/pi";
import { bookById, translationById, formatReference, parseReference, searchBible } from "../../lib/bible";
import { BOOKS } from "../../data/bibleBooks";
import { POPULAR, SCOPES, TOPICS, scopeLabel, scopeRef } from "../../lib/bibleSuggest";
import { useStudy } from "../../lib/study";
import { usePageMeta } from "../../lib/hooks";
import { BibleNav } from "../../components/bible/common";
import BibleSearchBox from "../../components/bible/BibleSearchBox";
import BibleBrowser from "../../components/bible/BibleBrowser";

// Search runs against public-domain texts held by Bible SuperSearch.
const SEARCHABLE = [
  { id: "web", label: "World English Bible" },
  { id: "kjv", label: "King James Version" },
  { id: "asv", label: "American Standard Version" },
  { id: "geneva", label: "Geneva Bible (1599)" },
  { id: "ha_con", label: "Hausa Contemporary Bible" },
];
const MATCHES = [
  { id: "and", label: "All the words" },
  { id: "phrase", label: "Exact phrase" },
  { id: "or", label: "Any of the words" },
];
const PAGE = 40;

function Highlighted({ text, query, match }) {
  const terms = match === "phrase" ? [query.trim()] : query.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  const words = terms.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return text;
  const re = new RegExp(`(${words.join("|")})`, "gi");
  return text.split(re).map((part, i) => (i % 2 ? <mark key={i} className="rounded-sm bg-[rgb(242_199_107/0.45)] px-0.5 text-ink">{part}</mark> : part));
}

export default function Search() {
  const [params, setParams] = useSearchParams();
  const { settings } = useStudy();
  const q = params.get("q") ?? "";
  const reading = translationById(settings.translation);
  const defaultBible = reading?.search ?? "web";
  const bible = params.get("in") ?? defaultBible;
  const scope = params.get("scope") ?? "all";
  const match = params.get("match") ?? "and";
  const [state, setState] = useState({ status: "idle", results: [], total: 0, capped: false, error: null });
  const [bookFilter, setBookFilter] = useState(null);
  const [shown, setShown] = useState(PAGE);
  usePageMeta({ title: q ? `“${q}” · Bible search` : "Search the Bible", description: "Search the Bible by word, phrase or reference, or browse by testament, book, chapter and verse.", path: "/bible/search" });

  const ref = parseReference(q);
  const update = (patch) => {
    const next = { q, in: params.get("in"), scope, match, ...patch };
    setParams(Object.fromEntries(Object.entries(next).filter(([k, v]) => v && !(k === "scope" && v === "all") && !(k === "match" && v === "and"))));
  };

  useEffect(() => {
    setBookFilter(null); setShown(PAGE);
    if (!q.trim() || q.trim().length < 2) { setState({ status: "idle", results: [], total: 0, capped: false, error: null }); return; }
    const ac = new AbortController();
    setState((s) => ({ ...s, status: "loading", error: null }));
    searchBible(q.trim(), { translation: bible, signal: ac.signal, limit: 500, reference: scopeRef(scope), match })
      .then(({ results, total, capped }) => setState({ status: "ready", results, total, capped, error: null }))
      .catch((e) => { if (e.name !== "AbortError") setState({ status: "error", results: [], total: 0, capped: false, error: e }); });
    return () => ac.abort();
  }, [q, bible, scope, match]);

  // Results per book, in canonical order, for the filter chips.
  const facets = useMemo(() => {
    const counts = new Map();
    for (const r of state.results) counts.set(r.book, (counts.get(r.book) ?? 0) + 1);
    return BOOKS.filter((b) => counts.has(b.id)).map((b) => ({ id: b.id, name: b.name, t: b.t, n: counts.get(b.id) }));
  }, [state.results]);
  const testamentCounts = useMemo(() => ({
    OT: facets.filter((f) => f.t === "OT").reduce((a, f) => a + f.n, 0),
    NT: facets.filter((f) => f.t === "NT").reduce((a, f) => a + f.n, 0),
  }), [facets]);
  const visible = bookFilter ? state.results.filter((r) => (bookFilter.length === 2 ? bookById(r.book).t === bookFilter : r.book === bookFilter)) : state.results;
  const others = SEARCHABLE.filter((s) => s.id !== bible);
  const chip = (on) => `inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors ${on ? "border-plum bg-plum text-plum-ink" : "border-ink/15 hover:border-plum hover:text-plum"}`;

  return (
    <>
      <BibleNav />
      <section className="container-site pb-section pt-12 md:pt-16">
        <h1 className="text-display-l">Search the Bible</h1>
        <p className="mt-3 max-w-prose text-ink-2">Type a book, chapter or verse to jump straight there, or any word or phrase to search. Suggestions appear as you type.</p>

        {reading && !reading.search && (
          <p className="mt-4 max-w-prose border-l-2 border-plum bg-paper-2 px-4 py-3 text-sm text-ink-2">
            Search isn&rsquo;t available in <span lang={reading.lang}>{reading.language ?? reading.label}</span> yet, so word searches use an English translation. Book, chapter and verse suggestions still open in <span lang={reading.lang}>{reading.language ?? reading.label}</span>.
          </p>
        )}
        <BibleSearchBox className="mt-8 max-w-3xl" initial={q} autoFocus={!q} onSearch={(text) => update({ q: text })} />

        <div className="mt-4 flex max-w-3xl flex-wrap gap-3" role="group" aria-label="Search options">
          <div>
            <label htmlFor="sscope" className="sr-only">Search in</label>
            <select id="sscope" value={scope} onChange={(e) => update({ scope: e.target.value })} className="field !min-h-[44px] rounded-full !py-2 text-sm">
              <optgroup label="Sections">
                {SCOPES.map((s) => <option key={s.id} value={s.id}>{s.id === "all" ? "Whole Bible" : `Only the ${s.label}`}</option>)}
              </optgroup>
              <optgroup label="Old Testament books">
                {BOOKS.filter((b) => b.t === "OT").map((b) => <option key={b.id} value={b.id}>Only {b.name}</option>)}
              </optgroup>
              <optgroup label="New Testament books">
                {BOOKS.filter((b) => b.t === "NT").map((b) => <option key={b.id} value={b.id}>Only {b.name}</option>)}
              </optgroup>
            </select>
          </div>
          <div>
            <label htmlFor="smatch" className="sr-only">Match</label>
            <select id="smatch" value={match} onChange={(e) => update({ match: e.target.value })} className="field !min-h-[44px] rounded-full !py-2 text-sm">
              {MATCHES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="sin" className="sr-only">Translation to search</label>
            <select id="sin" value={bible} onChange={(e) => update({ in: e.target.value })} className="field !min-h-[44px] rounded-full !py-2 text-sm">
              {SEARCHABLE.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
        </div>

        {ref && (
          <Link to={`/bible/read/${ref.book}/${ref.chapter}${ref.verse ? `?v=${ref.verse}` : ""}`} className="mt-8 inline-flex items-center gap-2 rounded-full border border-plum px-5 py-3 font-semibold text-plum hover:bg-plum hover:text-plum-ink">
            Go to {formatReference(ref)} <PiArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        )}

        <div className="mt-10 max-w-4xl" aria-live="polite" aria-busy={state.status === "loading"}>
          {state.status === "loading" && <p className="text-ink-2">Searching {scope === "all" ? "the whole Bible" : scopeLabel(scope)}…</p>}
          {state.status === "error" && <p role="alert" className="border-l-2 border-plum bg-paper-2 p-5">{state.error.message}</p>}
          {state.status === "ready" && state.results.length === 0 && (
            <div className="border-t hairline pt-8">
              <p className="font-display text-display-s">No verses found for &ldquo;{q}&rdquo;{scope !== "all" ? ` in ${scopeLabel(scope)}` : ""}.</p>
              <p className="mt-3 text-ink-2">Translations often use different words for the same idea. Try:</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {scope !== "all" && <button type="button" onClick={() => update({ scope: "all" })} className="btn-outline !min-h-[40px]">Search the whole Bible</button>}
                {match !== "or" && q.trim().includes(" ") && <button type="button" onClick={() => update({ match: "or" })} className="btn-outline !min-h-[40px]">Match any of the words</button>}
                {others.map((o) => <button key={o.id} type="button" onClick={() => update({ in: o.id })} className="btn-outline !min-h-[40px]">{o.label}</button>)}
              </div>
            </div>
          )}
          {state.status === "ready" && state.results.length > 0 && (
            <>
              <p className="mb-4 text-sm text-ink-2">
                {state.results.length}{state.capped ? "+" : ""} verse{state.results.length === 1 ? "" : "s"} in {scope === "all" ? "the whole Bible" : scopeLabel(scope)} · {SEARCHABLE.find((s) => s.id === bible)?.label}
                {state.capped && ". That's a lot, so try more specific words or narrow the search."}
              </p>
              {facets.length > 1 && (
                <div className="mb-6">
                  <p className="mb-2 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-ink-2" id="facet-label">Filter results by book</p>
                  <div role="group" aria-labelledby="facet-label" className="flex max-h-[9.5rem] flex-wrap gap-2 overflow-y-auto pb-1">
                    <button type="button" aria-pressed={!bookFilter} onClick={() => { setBookFilter(null); setShown(PAGE); }} className={chip(!bookFilter)}>All <span className="tabular-nums opacity-75">{state.results.length}</span></button>
                    {testamentCounts.OT > 0 && testamentCounts.NT > 0 && ["OT", "NT"].map((t) => (
                      <button key={t} type="button" aria-pressed={bookFilter === t} onClick={() => { setBookFilter(t); setShown(PAGE); }} className={chip(bookFilter === t)}>
                        {t === "OT" ? "Old Testament" : "New Testament"} <span className="tabular-nums opacity-75">{testamentCounts[t]}</span>
                      </button>
                    ))}
                    {facets.map((f) => (
                      <button key={f.id} type="button" aria-pressed={bookFilter === f.id} onClick={() => { setBookFilter(f.id); setShown(PAGE); }} className={chip(bookFilter === f.id)}>
                        {f.name} <span className="tabular-nums opacity-75">{f.n}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <ol className="border-t hairline">
                {visible.slice(0, shown).map((r) => (
                  <li key={`${r.book}.${r.chapter}.${r.verse}`} className="border-b hairline">
                    <Link to={`/bible/read/${r.book}/${r.chapter}?v=${r.verse}`} className="group block py-5">
                      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-plum">{formatReference(r)}</span>
                      <span className="mt-1.5 block font-display text-[1.2rem] leading-relaxed group-hover:text-plum"><Highlighted text={r.text} query={q} match={match} /></span>
                    </Link>
                  </li>
                ))}
              </ol>
              {visible.length > shown && (
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button type="button" onClick={() => setShown((n) => n + PAGE)} className="btn-outline">Show more</button>
                  <span className="text-sm text-ink-2">Showing {shown} of {visible.length}</span>
                </div>
              )}
            </>
          )}
        </div>

        {state.status === "idle" && !ref && (
          <>
            <div className="mt-6 grid max-w-5xl gap-10 md:grid-cols-2">
              <div>
                <h2 className="eyebrow mb-4">Popular passages</h2>
                <ul className="grid gap-1">
                  {POPULAR.map((p) => (
                    <li key={formatReference(p)}>
                      <Link to={`/bible/read/${p.book}/${p.chapter}${p.verse ? `?v=${p.verse}` : ""}`} className="group flex min-h-[44px] items-center gap-3 rounded-sm px-2 hover:bg-ink/5">
                        <PiBookOpenText aria-hidden className="h-4 w-4 shrink-0 text-plum" />
                        <span className="font-semibold group-hover:text-plum">{formatReference(p)}</span>
                        <span className="truncate text-sm text-ink-2">{p.note}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="eyebrow mb-4">Search by topic</h2>
                <ul className="flex flex-wrap gap-2">
                  {TOPICS.map((t) => (
                    <li key={t.label}>
                      <button type="button" onClick={() => update({ q: t.q })} className={chip(false)}>
                        <PiTag aria-hidden className="h-3.5 w-3.5" /> {t.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <section aria-labelledby="browse-h" className="mt-16 border-t hairline pt-12">
              <h2 id="browse-h" className="text-display-m">Browse the Bible</h2>
              <p className="mb-8 mt-2 text-ink-2">Choose a testament, then a book, chapter and verse.</p>
              <BibleBrowser />
            </section>
          </>
        )}

        <p className="mt-16 text-xs text-ink-2">
          Search by <a className="underline" href="https://www.biblesupersearch.com/" target="_blank" rel="noopener noreferrer">Bible SuperSearch<span className="sr-only"> (opens in a new tab)</span></a>, in public-domain translations.
        </p>
      </section>
    </>
  );
}
