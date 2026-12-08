// "All translations": every openly licensed Bible on the Free Use Bible API (~1,500 in ~1,160 languages).
// The catalog (src/data/bibleCatalog.json, ~70 KB gzipped) loads only when this dialog opens.
import { useEffect, useMemo, useRef, useState } from "react";
import { PiXBold, PiMagnifyingGlass, PiCheck } from "react-icons/pi";
import { TRANSLATIONS, fromCatalog } from "../../lib/bible";

const SHOW = 120;
const coverage = (b) => (b >= 66 ? "Complete Bible" : b === 27 ? "New Testament" : b === 39 ? "Old Testament" : `${b} book${b === 1 ? "" : "s"}`);
const fold = (s) => (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Curated translations also appear here, so searching "English" or "Yoruba" finds them too.
const CURATED = TRANSLATIONS.map((t) => ({ id: t.id, n: t.name, e: t.english, s: t.label, l: { yo: "Yoruba", ig: "Igbo", ha: "Hausa" }[t.lang] ?? "English", c: t.lang, b: 66, curated: true }));

export default function TranslationLibrary({ open, onClose, onPick, current, title = "All translations" }) {
  const dialog = useRef(null);
  const input = useRef(null);
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState(null);
  const [q, setQ] = useState("");
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); requestAnimationFrame(() => input.current?.focus()); }
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open || catalog) return;
    import("../../data/bibleCatalog.json")
      .then((m) => setCatalog([...CURATED, ...m.default]))
      .catch(() => setError("The list of translations couldn't load. Check your connection and try again."));
  }, [open, catalog]);

  const { shown, total, languages } = useMemo(() => {
    if (!catalog) return { shown: [], total: 0, languages: 0 };
    const terms = fold(q).split(/\s+/).filter(Boolean);
    const hits = catalog.filter((t) => {
      if (complete && t.b < 66) return false;
      if (!terms.length) return true;
      const hay = fold(`${t.n} ${t.e ?? ""} ${t.s ?? ""} ${t.l} ${t.ln ?? ""} ${t.c} ${t.id}`);
      return terms.every((w) => hay.includes(w));
    });
    // Curated first, then by language
    hits.sort((a, b) => (b.curated ? 1 : 0) - (a.curated ? 1 : 0) || a.l.localeCompare(b.l) || b.b - a.b);
    return { shown: hits.slice(0, SHOW), total: hits.length, languages: new Set(hits.map((t) => t.c)).size };
  }, [catalog, q, complete]);

  let lastLang = null;
  return (
    <dialog ref={dialog} onClose={onClose} onClick={(e) => { if (e.target === dialog.current) onClose(); }} aria-labelledby="lib-title"
      className="bible-dialog m-0 h-[100dvh] max-h-none w-full max-w-none bg-paper p-0 text-ink backdrop:bg-black/40 sm:m-auto sm:h-[85vh] sm:w-[min(46rem,92vw)] sm:rounded-md">
      <div className="flex h-full flex-col">
        <div className="border-b hairline px-5 pb-4 pt-3">
          <div className="flex items-center justify-between gap-4">
            <h2 id="lib-title" className="font-display text-display-s">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full hover:bg-ink/5"><PiXBold aria-hidden className="h-5 w-5" /></button>
          </div>
          <p className="mt-1 text-sm text-ink-2">Every openly licensed translation we can show, in over 1,100 languages.</p>
          <div className="relative mt-4">
            <label htmlFor="lib-q" className="sr-only">Search by language or name</label>
            <PiMagnifyingGlass aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-2" />
            <input ref={input} id="lib-q" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" spellCheck={false}
              placeholder="Language or name, e.g. French, Swahili, Reina-Valera" className="field rounded-full !pl-11" />
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={complete} onChange={(e) => setComplete(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--plum))]" />
            Complete Bibles only (both Testaments)
          </label>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          {error && <p role="alert" className="border-l-2 border-plum bg-paper-2 p-5">{error}</p>}
          {!catalog && !error && <p className="text-ink-2" aria-busy="true">Loading translations…</p>}
          {catalog && (
            <>
              <p className="mb-3 text-sm text-ink-2" aria-live="polite">
                {total.toLocaleString()} translation{total === 1 ? "" : "s"} in {languages.toLocaleString()} language{languages === 1 ? "" : "s"}
                {total > SHOW ? `. Showing the first ${SHOW}; type to narrow it down.` : "."}
              </p>
              {total === 0 && <p className="py-6 text-ink-2">Nothing matches &ldquo;{q}&rdquo;. Try the language&rsquo;s English name, such as &ldquo;Portuguese&rdquo;.</p>}
              <ul>
                {shown.map((t) => {
                  const header = t.curated ? "Featured" : t.l;
                  const showHeader = header !== lastLang;
                  lastLang = header;
                  const isCurrent = t.id === current;
                  return (
                    <li key={t.id}>
                      {showHeader && <p className="mb-1 mt-4 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-ink-2 first:mt-0">{header}{!t.curated && t.ln ? <span lang={t.c} className="normal-case tracking-normal"> · {t.ln}</span> : null}</p>}
                      <button type="button" onClick={() => onPick(t.curated ? TRANSLATIONS.find((x) => x.id === t.id) : fromCatalog(t))} aria-current={isCurrent || undefined}
                        className={`flex min-h-[52px] w-full items-center gap-3 rounded-sm px-3 py-2 text-left transition-colors hover:bg-ink/5 ${isCurrent ? "bg-plum/10" : ""}`}>
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium" lang={t.c} dir={t.d ?? "auto"}>{t.n}</span>
                          <span className="block text-sm text-ink-2">
                            {t.e && t.e !== t.n ? `${t.e} · ` : ""}{coverage(t.b)}{t.s ? ` · ${t.s}` : ""}
                          </span>
                        </span>
                        {isCurrent && <PiCheck aria-label="Current translation" className="h-5 w-5 shrink-0 text-plum" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-8 text-xs text-ink-2">
                Texts from the <a className="underline" href="https://bible.helloao.org/" target="_blank" rel="noopener noreferrer">Free Use Bible API<span className="sr-only"> (opens in a new tab)</span></a>, mostly via eBible.org. Each one is credited with its licence under the chapter. Copyrighted versions such as NIV and NKJV open on BibleGateway from the reader.
              </p>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
