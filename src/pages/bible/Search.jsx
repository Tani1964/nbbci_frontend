import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PiMagnifyingGlass, PiArrowRight } from "react-icons/pi";
import { TRANSLATIONS, formatReference, parseReference, searchBible } from "../../lib/bible";
import { useStudy } from "../../lib/study";
import { usePageMeta } from "../../lib/hooks";
import { BibleNav } from "../../components/bible/common";

// Search runs against public-domain texts held by Bible SuperSearch.
const SEARCHABLE = [
  { id: "web", label: "World English Bible" },
  { id: "kjv", label: "King James Version" },
  { id: "asv", label: "American Standard Version" },
];

function Highlighted({ text, query }) {
  const words = query.toLowerCase().split(/\s+/).filter((w) => w.length > 1).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return text;
  const re = new RegExp(`(${words.join("|")})`, "gi");
  return text.split(re).map((part, i) => (i % 2 ? <mark key={i} className="rounded-sm bg-[rgb(242_199_107/0.45)] px-0.5 text-ink">{part}</mark> : part));
}

export default function Search() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { settings } = useStudy();
  const q = params.get("q") ?? "";
  const defaultBible = TRANSLATIONS.find((t) => t.id === settings.translation)?.search ?? "web";
  const bible = params.get("in") ?? defaultBible;
  const [draft, setDraft] = useState(q);
  const [state, setState] = useState({ status: "idle", results: [], total: 0, error: null });
  usePageMeta({ title: q ? `“${q}” · Bible search` : "Search the Bible", description: "Search the Bible by word, phrase or reference.", path: "/bible/search" });

  const ref = parseReference(q);

  useEffect(() => { setDraft(q); }, [q]);
  useEffect(() => {
    if (!q.trim() || q.trim().length < 2) { setState({ status: "idle", results: [], total: 0, error: null }); return; }
    const ac = new AbortController();
    setState((s) => ({ ...s, status: "loading", error: null }));
    searchBible(q.trim(), { translation: bible, signal: ac.signal, limit: 100 })
      .then(({ results, total }) => setState({ status: "ready", results, total, error: null }))
      .catch((e) => { if (e.name !== "AbortError") setState({ status: "error", results: [], total: 0, error: e }); });
    return () => ac.abort();
  }, [q, bible]);

  const submit = (e) => {
    e.preventDefault();
    const r = parseReference(draft);
    if (r && r.verse) { navigate(`/bible/read/${r.book}/${r.chapter}?v=${r.verse}`); return; }
    setParams({ q: draft.trim(), ...(params.get("in") ? { in: params.get("in") } : {}) });
  };
  const others = SEARCHABLE.filter((s) => s.id !== bible);

  return (
    <>
      <BibleNav />
      <section className="container-site pb-section pt-12 md:pt-16">
        <h1 className="text-display-l">Search the Bible</h1>
        <form onSubmit={submit} role="search" className="mt-8 flex max-w-3xl flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <label htmlFor="sq" className="sr-only">Words, a phrase, or a reference</label>
            <PiMagnifyingGlass aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-2" />
            <input id="sq" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Words, a phrase, or a reference" className="field !min-h-[52px] rounded-full !pl-11" autoFocus />
          </div>
          <label htmlFor="sin" className="sr-only">Translation to search</label>
          <select id="sin" value={bible} onChange={(e) => setParams({ ...(q ? { q } : {}), in: e.target.value })} className="field !min-h-[52px] rounded-full sm:w-auto">
            {SEARCHABLE.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          <button className="btn-primary !min-h-[52px]">Search</button>
        </form>

        {ref && (
          <Link to={`/bible/read/${ref.book}/${ref.chapter}${ref.verse ? `?v=${ref.verse}` : ""}`} className="mt-8 inline-flex items-center gap-2 rounded-full border border-plum px-5 py-3 font-semibold text-plum hover:bg-plum hover:text-plum-ink">
            Go to {formatReference(ref)} <PiArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        )}

        <div className="mt-10 max-w-3xl" aria-live="polite" aria-busy={state.status === "loading"}>
          {state.status === "loading" && <p className="text-ink-2">Searching…</p>}
          {state.status === "error" && <p role="alert" className="border-l-2 border-plum bg-paper-2 p-5">{state.error.message}</p>}
          {state.status === "ready" && state.results.length === 0 && (
            <div className="border-t hairline pt-8">
              <p className="font-display text-display-s">No verses found for &ldquo;{q}&rdquo;.</p>
              <p className="mt-3 text-ink-2">Translations often use different words for the same idea. Try searching another translation:</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {others.map((o) => <button key={o.id} type="button" onClick={() => setParams({ q, in: o.id })} className="btn-outline !min-h-[40px]">{o.label}</button>)}
              </div>
            </div>
          )}
          {state.status === "ready" && state.results.length > 0 && (
            <>
              <p className="mb-6 text-sm text-ink-2">{state.total > state.results.length ? `Showing the first ${state.results.length} of ${state.total} verses` : `${state.results.length} verse${state.results.length === 1 ? "" : "s"}`} in the {SEARCHABLE.find((s) => s.id === bible)?.label}.</p>
              <ol className="border-t hairline">
                {state.results.map((r) => (
                  <li key={`${r.book}.${r.chapter}.${r.verse}`} className="border-b hairline">
                    <Link to={`/bible/read/${r.book}/${r.chapter}?v=${r.verse}`} className="group block py-5">
                      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-plum">{formatReference(r)}</span>
                      <span className="mt-1.5 block font-display text-[1.2rem] leading-relaxed group-hover:text-plum"><Highlighted text={r.text} query={q} /></span>
                    </Link>
                  </li>
                ))}
              </ol>
            </>
          )}
          {state.status === "idle" && !ref && (
            <p className="text-ink-2">Search for a word (&ldquo;grace&rdquo;), a phrase (&ldquo;love one another&rdquo;), or type a reference (&ldquo;Rom 8:28&rdquo;).</p>
          )}
        </div>
        <p className="mt-16 text-xs text-ink-2">
          Search by <a className="underline" href="https://www.biblesupersearch.com/" target="_blank" rel="noopener noreferrer">Bible SuperSearch<span className="sr-only"> (opens in a new tab)</span></a>, in public-domain translations.
        </p>
      </section>
    </>
  );
}
