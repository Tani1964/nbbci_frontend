// Site-wide search: pages, ministries, gatherings, programme, recordings, leaders and the Bible.
// Lazy-loaded when opened. Purely client-side over the site's own data.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PiMagnifyingGlass, PiArrowRight, PiBookOpen } from "react-icons/pi";
import { about, deacons, pastor, weekly } from "../data/church";
import { useEvents } from "../lib/content";
import { ministries } from "../data/ministries";
import { recordings } from "../data/media";
import { formatReference, parseReference } from "../lib/bible";

const PAGES = [
  { title: "Plan your visit", to: "/visit", text: "service times directions first visit what to expect dress code children address map" },
  { title: "Live services", to: "/live", text: "watch live stream youtube sunday midweek countdown" },
  { title: "Watch & listen", to: "/media", text: "sermons recordings services archive radio facebook photos" },
  { title: "Events", to: "/events", text: "programme calendar this month weekly gatherings" },
  { title: "Ministries", to: "/ministries", text: "serve teams volunteer get involved" },
  { title: "About us", to: "/about-us", text: `story mission vision pillars leadership deacons pastor W.M.I.T.E. ${about.vision}` },
  { title: "Give", to: "/give", text: "tithe offering donate bank account transfer project" },
  { title: "Prayer & care", to: "/prayer", text: "prayer request counselling pastoral care help support anonymous" },
  { title: "The Bible", to: "/bible", text: "read scripture verse of the day" },
  { title: "Reading plans", to: "/bible/plans", text: "bible plan daily reading gospels new testament psalms proverbs year hope" },
  { title: "My Bible", to: "/bible/saved", text: "highlights bookmarks notes collections history" },
];
const fmt = (iso) => new Date(`${iso}T12:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

function buildIndex(events) {
  const docs = PAGES.map((p) => ({ type: "Page", ...p }));
  for (const m of ministries) {
    docs.push({ type: "Ministry", title: m.title, to: `/ministries#${m.slug}`, text: `${m.description} ${m.coordinator ?? ""}` });
    for (const u of m.units) docs.push({ type: "Team", title: u.title, sub: m.title, to: `/ministries#${m.slug}`, text: u.text });
  }
  for (const w of weekly) docs.push({ type: "Weekly", title: w.title, sub: `${w.day}s · ${w.time}`, to: "/events", text: `${w.subtitle ?? ""} ${w.place}` });
  for (const it of events) docs.push({ type: "Event", title: it.title, sub: `${fmt(it.start)} · ${it.time}`, to: "/events", text: it.detail ?? "" });
  for (const r of recordings) docs.push({ type: "Recording", title: r.title, sub: fmt(r.date), to: `/media?v=${r.id}`, text: r.kind });
  docs.push({ type: "Leader", title: pastor.name, sub: pastor.role, to: "/about-us#pastor", text: "pastor reverend" });
  for (const d of deacons) docs.push({ type: "Leader", title: d.name, sub: d.role, to: "/about-us", text: "deacon deaconess" });
  return docs.map((d) => ({ ...d, hayTitle: d.title.toLowerCase(), hay: `${d.title} ${d.sub ?? ""} ${d.text}`.toLowerCase() }));
}

function search(index, q) {
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const out = [];
  for (const d of index) {
    let score = 0;
    let all = true;
    for (const t of tokens) {
      if (d.hayTitle.startsWith(t)) score += 8;
      else if (d.hayTitle.includes(t)) score += 5;
      else if (d.hay.includes(t)) score += 1;
      else { all = false; break; }
    }
    if (all) out.push({ ...d, score: score + (d.type === "Page" ? 1 : 0) });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 12);
}

export default function SiteSearch({ onClose }) {
  const dialog = useRef(null);
  const input = useRef(null);
  const navigate = useNavigate();
  const events = useEvents();
  const index = useMemo(() => buildIndex(events), [events]);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => { dialog.current?.showModal(); input.current?.focus(); }, []);

  const ref = parseReference(q);
  const results = useMemo(() => {
    const items = [];
    if (ref) items.push({ type: "Bible", title: `Read ${formatReference(ref)}`, to: `/bible/read/${ref.book}/${ref.chapter}${ref.verse ? `?v=${ref.verse}` : ""}`, bible: true });
    items.push(...search(index, q));
    if (q.trim().length > 2 && !ref) items.push({ type: "Bible", title: `Search the Bible for “${q.trim()}”`, to: `/bible/search?q=${encodeURIComponent(q.trim())}`, bible: true });
    return items;
  }, [q, index, ref]);

  useEffect(() => setActive(0), [q]);
  const go = (r) => { onClose(); navigate(r.to); };
  const onKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    if (e.key === "Enter" && results[active]) { e.preventDefault(); go(results[active]); }
  };

  return (
    <dialog ref={dialog} onClose={onClose} onClick={(e) => { if (e.target === dialog.current) dialog.current.close(); }} aria-label="Search the site"
      className="bible-dialog mt-[10vh] w-[min(40rem,94vw)] rounded-md bg-paper p-0 text-ink backdrop:bg-black/40">
      <div className="relative border-b hairline">
        <PiMagnifyingGlass aria-hidden className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-2" />
        <label htmlFor="site-q" className="sr-only">Search</label>
        <input id="site-q" ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
          role="combobox" aria-expanded={results.length > 0} aria-controls="site-results" aria-activedescendant={results[active] ? `sr-${active}` : undefined} aria-autocomplete="list"
          placeholder="Search services, ministries, events or the Bible" className="h-16 w-full bg-transparent pl-14 pr-16 text-lg outline-none placeholder:text-ink-2/70" />
        <kbd className="absolute right-5 top-1/2 -translate-y-1/2 rounded border border-ink/15 px-1.5 text-xs text-ink-2">Esc</kbd>
      </div>
      <ul id="site-results" role="listbox" aria-label="Results" className="max-h-[60vh] overflow-y-auto p-2">
        {results.map((r, i) => (
          <li key={r.type + r.title + r.to} id={`sr-${i}`} role="option" aria-selected={i === active}>
            <button type="button" onClick={() => go(r)} onMouseEnter={() => setActive(i)}
              className={`flex w-full items-center gap-4 rounded-sm px-3 py-3 text-left ${i === active ? "bg-plum/10" : ""}`}>
              <span className="w-20 shrink-0 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-ink-2">{r.bible ? <PiBookOpen aria-hidden className="h-4 w-4 text-plum" /> : r.type}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{r.title}</span>
                {r.sub && <span className="block truncate text-sm text-ink-2">{r.sub}</span>}
              </span>
              <PiArrowRight aria-hidden className={`h-4 w-4 shrink-0 ${i === active ? "text-plum" : "text-transparent"}`} />
            </button>
          </li>
        ))}
        {q && results.length === 0 && <li className="px-3 py-6 text-ink-2">Nothing found for &ldquo;{q}&rdquo;. Try a different word.</li>}
        {!q && <li className="px-3 py-6 text-sm text-ink-2">Try &ldquo;Sunday&rdquo;, &ldquo;choir&rdquo;, &ldquo;Christmas&rdquo;, &ldquo;give&rdquo; or a Bible reference like &ldquo;Rom 8:28&rdquo;.</li>}
      </ul>
    </dialog>
  );
}
