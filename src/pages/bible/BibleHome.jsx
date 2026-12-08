import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { PiArrowRight, PiMagnifyingGlass } from "react-icons/pi";
import { formatReference, parseReference, translationById } from "../../lib/bible";
import { useStudy } from "../../lib/study";
import { PLANS, planProgress } from "../../lib/plans";
import { usePageMeta, useReveal } from "../../lib/hooks";
import { BibleNav, DailyVerse } from "../../components/bible/common";

const STARTS = [
  { label: "The Lord is my shepherd", ref: "Psalm 23", to: "/bible/read/PSA/23" },
  { label: "The Sermon on the Mount", ref: "Matthew 5–7", to: "/bible/read/MAT/5" },
  { label: "In the beginning", ref: "Genesis 1", to: "/bible/read/GEN/1" },
  { label: "The vine and the branches", ref: "John 15", to: "/bible/read/JHN/15" },
  { label: "Love is patient", ref: "1 Corinthians 13", to: "/bible/read/1CO/13" },
  { label: "Nothing can separate us", ref: "Romans 8", to: "/bible/read/ROM/8" },
];

/** /bible/read with no passage: resume where you left off, or start at John 1. */
export function ReadRedirect() {
  const { history } = useStudy();
  const h = history[0];
  return <Navigate replace to={h ? `/bible/read/${h.b}/${h.c}` : "/bible/read/JHN/1"} />;
}

export default function BibleHome() {
  usePageMeta({ title: "The Bible", description: "Read the Bible online: verse of the day, reading plans, search, highlights and notes, in open translations including the Berean Standard Bible and King James Version.", path: "/bible" });
  useReveal("bible-home");
  const st = useStudy();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const last = st.history[0];
  const active = PLANS.filter((p) => st.plans[p.id]);

  const submit = (e) => {
    e.preventDefault();
    const r = parseReference(q);
    if (r) navigate(`/bible/read/${r.book}/${r.chapter}${r.verse ? `?v=${r.verse}` : ""}`);
    else if (q.trim()) navigate(`/bible/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <>
      <BibleNav />
      <section className="container-site grid gap-12 pb-section pt-14 lg:grid-cols-12 lg:gap-16 lg:pt-20">
        <div className="lg:col-span-7">
          <p className="eyebrow mb-6">The Bible</p>
          <h1 className="text-display-xl">Open the <em>Word</em>.</h1>
          <p className="mt-6 max-w-prose text-lede text-ink-2">
            Read, search and study the Scriptures in open translations. Highlights, notes and reading plans stay private on your own device.
          </p>
          <form onSubmit={submit} role="search" className="relative mt-10 max-w-xl">
            <label htmlFor="bible-q" className="sr-only">Go to a passage or search the Bible</label>
            <PiMagnifyingGlass aria-hidden className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-2" />
            <input id="bible-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try “John 3:16”, “Ps 23” or “peace”" className="field !min-h-[56px] rounded-full !pl-12 !pr-28 text-lg" />
            <button className="btn-primary absolute right-1.5 top-1/2 -translate-y-1/2 !min-h-[44px]">Go</button>
          </form>
          <div className="mt-8 flex flex-wrap gap-3">
            {last ? (
              <Link to={`/bible/read/${last.b}/${last.c}`} className="btn-outline">
                Continue: {formatReference({ book: last.b, chapter: last.c })} <PiArrowRight aria-hidden className="h-4 w-4" />
              </Link>
            ) : (
              <Link to="/bible/read/JHN/1" className="btn-outline">Start with the Gospel of John <PiArrowRight aria-hidden className="h-4 w-4" /></Link>
            )}
          </div>
        </div>
        <div className="lg:col-span-5 lg:pt-16">
          <div className="border-l-2 border-plum pl-6">
            <DailyVerse />
          </div>
        </div>
      </section>

      {active.length > 0 && (
        <section aria-labelledby="my-plans" className="border-t hairline bg-paper-2 py-16">
          <div className="container-site">
            <h2 id="my-plans" className="text-display-m">Your reading plans</h2>
            <ul className="mt-8 grid gap-6 md:grid-cols-2">
              {active.map((p) => {
                const pr = planProgress(p, st.plans[p.id]);
                return (
                  <li key={p.id} className="border-t hairline pt-5">
                    <Link to={`/bible/plans/${p.id}`} className="group block">
                      <p className="font-display text-display-s group-hover:text-plum">{p.title}</p>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuenow={pr.percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${p.title} progress`}>
                        <div className="h-full rounded-full bg-plum transition-[width] duration-700" style={{ width: `${pr.percent}%` }} />
                      </div>
                      <p className="mt-2 text-sm text-ink-2">{pr.complete ? "Completed" : `Day ${pr.nextUnread + 1} of ${pr.total} · ${pr.percent}% read`}</p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      <section aria-labelledby="starts" className="border-t hairline py-section">
        <div className="container-site">
          <p className="eyebrow mb-5" data-reveal>Not sure where to begin?</p>
          <h2 id="starts" className="max-w-2xl text-display-l" data-reveal>Six passages people return to again and again.</h2>
          <ul className="mt-12 grid border-t-2 border-ink sm:grid-cols-2 lg:grid-cols-3">
            {STARTS.map((s, i) => (
              <li key={s.to} className="border-b hairline sm:[&:nth-child(odd)]:border-r lg:[&:nth-child(odd)]:border-r-0 lg:[&:not(:nth-child(3n))]:border-r" data-reveal style={{ "--reveal-delay": `${(i % 3) * 80}ms` }}>
                <Link to={s.to} className="group flex h-full flex-col p-6 transition-colors hover:bg-ink/[0.03]">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-plum">{s.ref}</span>
                  <span className="mt-3 font-display text-display-s group-hover:text-plum">{s.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="plans-teaser" className="bg-aubergine py-section text-cream">
        <div className="container-site grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="eyebrow mb-5 !text-ochre">Reading plans</p>
            <h2 id="plans-teaser" className="text-display-l text-cream">A little each day goes a long way.</h2>
            <p className="mt-5 max-w-prose text-cream/80">From the Gospels in a month to the whole Bible in a year. Tick off each day as you go, and add a daily reminder to your phone&rsquo;s calendar if you like.</p>
          </div>
          <div className="lg:col-span-5 lg:text-right">
            <Link to="/bible/plans" className="btn-light">Choose a plan</Link>
          </div>
        </div>
      </section>

      <p className="container-site py-8 text-xs text-ink-2">
        Currently reading in the {translationById(st.settings.translation).name}. Change the translation, text size and page colour from the reader&rsquo;s toolbar.
      </p>
    </>
  );
}
