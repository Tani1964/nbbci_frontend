import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { PiShareNetwork, PiArrowRight } from "react-icons/pi";
import { fetchChapter, formatReference, translationById, verseText } from "../../lib/bible";
import { useStudy } from "../../lib/study";
import { dailyVerseFor } from "../../lib/plans";

export { toast } from "../Toast";
import { toast } from "../Toast";

/* ----------------------------- passage fetching ----------------------------- */
/** Fetch a chapter with loading / error / retry state. */
export function useChapter(translation, book, chapter) {
  const [state, setState] = useState({ status: "loading", data: null, error: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!translation || !book || !chapter) return;
    const ac = new AbortController();
    setState((s) => ({ status: "loading", data: s.data && s.data.book === book && s.data.chapter === chapter && s.data.translation === translation ? s.data : null, error: null }));
    fetchChapter(translation, book, chapter, { signal: ac.signal })
      .then((data) => setState({ status: "ready", data, error: null }))
      .catch((e) => { if (e.name !== "AbortError") setState({ status: "error", data: null, error: e }); });
    return () => ac.abort();
  }, [translation, book, chapter, attempt]);
  return { ...state, retry: () => setAttempt((a) => a + 1) };
}

/** Text of a verse range from a loaded chapter. */
export function passageText(data, verse, verseEnd) {
  if (!data) return "";
  const vs = data.blocks.filter((b) => b.type === "verse" && b.n >= verse && b.n <= (verseEnd ?? verse));
  return vs.map(verseText).join(" ");
}

export async function shareOrCopy({ title, text, url }) {
  try {
    if (navigator.share) { await navigator.share({ title, text, url }); return "shared"; }
  } catch (e) { if (e.name === "AbortError") return "cancelled"; }
  await navigator.clipboard.writeText(`${text}\n${url}`);
  return "copied";
}

/* ----------------------------- daily verse ----------------------------- */
export function DailyVerse({ tone = "default", className = "" }) {
  const { settings } = useStudy();
  const ref = dailyVerseFor();
  const { status, data } = useChapter(settings.translation, ref.book, ref.chapter);
  const text = passageText(data, ref.verse, ref.verseEnd);
  const t = translationById(settings.translation);
  const label = formatReference(ref);
  const light = tone === "light";
  const share = async () => {
    const r = await shareOrCopy({ title: `Verse of the day · ${label}`, text: `“${text}” — ${label} (${t.label})`, url: `${location.origin}/bible/read/${ref.book}/${ref.chapter}?v=${ref.verse}` });
    if (r === "copied") toast("Verse copied");
  };
  return (
    <figure className={className} aria-busy={status === "loading"}>
      <p className={`eyebrow mb-4 ${light ? "!text-ochre" : ""}`}>Verse of the day</p>
      {status === "error" ? (
        <p className={light ? "text-cream/80" : "text-ink-2"}>Today&rsquo;s verse is <Link className="underline" to={`/bible/read/${ref.book}/${ref.chapter}?v=${ref.verse}`}>{label}</Link>. It will appear here when you&rsquo;re back online.</p>
      ) : (
        <blockquote className={`min-h-[4.5em] font-display text-display-s italic ${light ? "text-cream" : "text-ink"} ${status === "loading" ? "animate-pulse opacity-40" : ""}`}>
          {status === "loading" ? "Loading today’s verse…" : <>&ldquo;{text}&rdquo;</>}
        </blockquote>
      )}
      <figcaption className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className={`text-eyebrow font-semibold uppercase ${light ? "text-ochre" : "text-plum"}`}>{label} · {t.label}</span>
        <Link to={`/bible/read/${ref.book}/${ref.chapter}?v=${ref.verse}`} className={`inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold underline underline-offset-4 ${light ? "text-cream decoration-cream/40" : "text-ink decoration-ink/30"}`}>
          Read the chapter <PiArrowRight aria-hidden className="h-4 w-4" />
        </Link>
        <button type="button" onClick={share} disabled={status !== "ready"} className={`inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold ${light ? "text-cream/85" : "text-ink-2"} hover:underline disabled:opacity-40`}>
          <PiShareNetwork aria-hidden className="h-4 w-4" /> Share
        </button>
      </figcaption>
    </figure>
  );
}

/* ----------------------------- section nav ----------------------------- */
const TABS = [
  { to: "/bible", label: "Today", end: true },
  { to: "/bible/read", label: "Read" },
  { to: "/bible/search", label: "Search" },
  { to: "/bible/plans", label: "Plans" },
  { to: "/bible/saved", label: "My Bible" },
];
export function BibleNav() {
  return (
    <nav aria-label="Bible" className="border-b hairline bg-paper/95 backdrop-blur">
      <ul className="container-site flex gap-1 overflow-x-auto [scrollbar-width:none]">
        {TABS.map((t) => (
          <li key={t.to}>
            <NavLink
              to={t.to}
              end={t.end}
              className={({ isActive }) => `relative inline-flex min-h-[48px] items-center whitespace-nowrap px-3 text-[0.9375rem] font-semibold transition-colors ${isActive ? "text-ink after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-plum" : "text-ink-2 hover:text-ink"}`}
            >
              {t.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Focus a heading on route change for screen-reader users. */
export function useFocusOnMount() {
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return ref;
}
