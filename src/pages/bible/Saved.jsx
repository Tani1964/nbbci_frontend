import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PiDownloadSimple, PiUploadSimple, PiTrash } from "react-icons/pi";
import { formatReference } from "../../lib/bible";
import { HIGHLIGHTS, parseKey, study, useStudy } from "../../lib/study";
import { usePageMeta } from "../../lib/hooks";
import { BibleNav, toast } from "../../components/bible/common";

const TABS = [
  { id: "highlights", label: "Highlights" },
  { id: "bookmarks", label: "Bookmarks" },
  { id: "notes", label: "Notes" },
  { id: "collections", label: "Collections" },
  { id: "history", label: "History" },
];
const refLink = (key) => { const r = parseKey(key); return { to: `/bible/read/${r.book}/${r.chapter}?v=${r.verse}`, label: formatReference(r) }; };
const byCanon = (a, b) => a.localeCompare(b, undefined, { numeric: true });

function Empty({ children }) {
  return <p className="border-t hairline pt-8 text-ink-2">{children} <Link to="/bible/read" className="font-semibold text-plum underline underline-offset-4">Open the reader</Link>.</p>;
}

export default function Saved() {
  usePageMeta({ title: "My Bible", description: "Your highlights, bookmarks, notes and reading history, saved privately on this device.", path: "/bible/saved" });
  const st = useStudy();
  const [tab, setTab] = useState("highlights");
  const file = useRef(null);
  const counts = { highlights: Object.keys(st.highlights).length, bookmarks: st.bookmarks.length, notes: Object.keys(st.notes).length, collections: st.collections.length, history: st.history.length };

  const exportFile = () => {
    const url = URL.createObjectURL(study.exportData());
    const a = Object.assign(document.createElement("a"), { href: url, download: `my-bible-backup-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const importFile = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    try { await study.importData(f); toast("Backup restored"); } catch (err) { toast(err.message); }
    e.target.value = "";
  };

  return (
    <>
      <BibleNav />
      <section className="container-site pb-section pt-12 md:pt-16">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="eyebrow mb-5">My Bible</p>
            <h1 className="text-display-l">What you&rsquo;ve saved.</h1>
            <p className="mt-4 max-w-prose text-ink-2">Everything here is stored privately in this browser. No account, and nothing is sent to the church. Keep a backup file if you change phones or clear your browser.</p>
          </div>
          <div className="flex flex-wrap gap-2 lg:col-span-4 lg:justify-end">
            <button type="button" onClick={exportFile} className="btn-outline !min-h-[44px]"><PiDownloadSimple aria-hidden className="h-4 w-4" /> Back up</button>
            <button type="button" onClick={() => file.current?.click()} className="btn-outline !min-h-[44px]"><PiUploadSimple aria-hidden className="h-4 w-4" /> Restore</button>
            <input ref={file} type="file" accept="application/json,.json" onChange={importFile} className="sr-only" aria-label="Choose a backup file to restore" tabIndex={-1} />
          </div>
        </div>

        <div role="tablist" aria-label="Saved items" className="mt-12 flex gap-1 overflow-x-auto border-b hairline [scrollbar-width:none]">
          {TABS.map((t) => (
            <button key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`panel-${t.id}`} type="button" onClick={() => setTab(t.id)}
              className={`relative inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap px-3 font-semibold ${tab === t.id ? "text-ink after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-plum" : "text-ink-2 hover:text-ink"}`}>
              {t.label} <span className="text-xs tabular-nums text-ink-2">{counts[t.id]}</span>
            </button>
          ))}
        </div>

        <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-8 max-w-3xl">
          {tab === "highlights" && (counts.highlights ? (
            <ul className="divide-y divide-line/10 border-y hairline">
              {Object.entries(st.highlights).sort(([a], [b]) => byCanon(a, b)).map(([k, c]) => (
                <li key={k} className="flex items-center justify-between gap-4 py-3">
                  <Link to={refLink(k).to} className="inline-flex items-center gap-3 font-display text-lg hover:text-plum">
                    <span className="h-4 w-4 rounded-full" style={{ background: HIGHLIGHTS.find((h) => h.id === c)?.css.replace(/\/ [\d.]+\)/, "/ 0.9)") }} aria-hidden />
                    {refLink(k).label}
                  </Link>
                  <button type="button" onClick={() => study.highlight([k], null)} aria-label={`Remove highlight from ${refLink(k).label}`} className="grid h-11 w-11 place-items-center rounded-full text-ink-2 hover:bg-ink/5 hover:text-ink"><PiTrash aria-hidden className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          ) : <Empty>No highlights yet. Tap a verse in the reader and choose a colour.</Empty>)}

          {tab === "bookmarks" && (counts.bookmarks ? (
            <ul className="divide-y divide-line/10 border-y hairline">
              {st.bookmarks.map((b) => (
                <li key={b.key} className="flex items-center justify-between gap-4 py-3">
                  <Link to={refLink(b.key).to} className="font-display text-lg hover:text-plum">{refLink(b.key).label}</Link>
                  <button type="button" onClick={() => study.toggleBookmark(b.key)} aria-label={`Remove bookmark ${refLink(b.key).label}`} className="grid h-11 w-11 place-items-center rounded-full text-ink-2 hover:bg-ink/5 hover:text-ink"><PiTrash aria-hidden className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          ) : <Empty>No bookmarks yet.</Empty>)}

          {tab === "notes" && (counts.notes ? (
            <ul className="space-y-6">
              {Object.entries(st.notes).sort(([a], [b]) => byCanon(a, b)).map(([k, n]) => (
                <li key={k} className="border-l-2 border-plum pl-5">
                  <Link to={refLink(k).to} className="text-xs font-semibold uppercase tracking-[0.14em] text-plum hover:underline">{refLink(k).label}</Link>
                  <p className="mt-2 whitespace-pre-wrap">{n.text}</p>
                  <div className="mt-2 flex items-center gap-4 text-xs text-ink-2">
                    <span>{new Date(n.at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
                    <button type="button" onClick={() => { if (confirm("Delete this note?")) study.setNote(k, ""); }} className="font-semibold underline underline-offset-4 hover:text-ink">Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          ) : <Empty>No notes yet. Tap a verse, then the pencil.</Empty>)}

          {tab === "collections" && (counts.collections ? (
            <div className="space-y-10">
              {st.collections.map((c) => (
                <section key={c.id} aria-labelledby={`c-${c.id}`}>
                  <div className="flex items-baseline justify-between gap-4 border-b-2 border-ink pb-2">
                    <h2 id={`c-${c.id}`} className="font-display text-display-s">{c.name}</h2>
                    <button type="button" onClick={() => { if (confirm(`Delete the collection “${c.name}”?`)) study.deleteCollection(c.id); }} className="text-sm font-semibold text-ink-2 underline underline-offset-4 hover:text-ink">Delete</button>
                  </div>
                  {c.keys.length ? (
                    <ul className="divide-y divide-line/10">
                      {[...c.keys].sort(byCanon).map((k) => (
                        <li key={k} className="flex items-center justify-between py-2">
                          <Link to={refLink(k).to} className="font-display text-lg hover:text-plum">{refLink(k).label}</Link>
                          <button type="button" onClick={() => study.removeFromCollection(c.id, k)} aria-label={`Remove ${refLink(k).label} from ${c.name}`} className="grid h-11 w-11 place-items-center rounded-full text-ink-2 hover:bg-ink/5"><PiTrash aria-hidden className="h-4 w-4" /></button>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="py-3 text-sm text-ink-2">Empty for now.</p>}
                </section>
              ))}
            </div>
          ) : <Empty>No collections yet. Select verses in the reader and choose &ldquo;Add to a collection&rdquo;.</Empty>)}

          {tab === "history" && (counts.history ? (
            <>
              <ul className="divide-y divide-line/10 border-y hairline">
                {st.history.map((h) => (
                  <li key={`${h.b}${h.c}`} className="flex items-center justify-between py-3">
                    <Link to={`/bible/read/${h.b}/${h.c}`} className="font-display text-lg hover:text-plum">{formatReference({ book: h.b, chapter: h.c })}</Link>
                    <span className="text-sm text-ink-2">{new Date(h.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => study.clearHistory()} className="mt-4 text-sm font-semibold text-ink-2 underline underline-offset-4 hover:text-ink">Clear history</button>
            </>
          ) : <Empty>Chapters you read will appear here.</Empty>)}
        </div>
      </section>
    </>
  );
}
