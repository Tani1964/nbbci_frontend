import { useMemo, useState } from "react";
import { PiFacebookLogo, PiCalendarPlus, PiListBullets, PiCalendarBlank } from "react-icons/pi";
import { eventIcs } from "../lib/ics";
import { downloadIcs } from "../lib/schedule";
import { supabaseConfigured } from "../lib/supabase";
import RegistrationForm from "../components/community/RegistrationForm";
import { church } from "../data/church";
import { useEvents, useProgramme } from "../lib/content";
import { usePageMeta, useReveal } from "../lib/hooks";
import { ButtonLink, PageHeader, SectionHeading } from "../components/ui";
import { SundayTimeline, WeeklyRhythm } from "../components/sections";

const toDate = (iso) => new Date(`${iso}T23:59:59`);
const fmt = (iso, opts) => new Date(`${iso}T12:00`).toLocaleDateString("en-GB", opts);

function DateBlock({ start, end }) {
  return (
    <div className="w-[4.75rem] shrink-0 text-center sm:w-24">
      <p className="text-eyebrow font-semibold uppercase text-plum">{fmt(start, { month: "short" })}</p>
      <p className="font-display text-[2.75rem] leading-none sm:text-[3.5rem]">{fmt(start, { day: "numeric" })}</p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink-2">
        {end ? `to ${fmt(end, { day: "numeric", month: "short" })}` : fmt(start, { weekday: "short" })}
      </p>
    </div>
  );
}

/** Month grid for the programme's month(s). Weeks start on Sunday, as the church's week does. */
function MonthGrid({ items }) {
  const months = [...new Set(items.map((i) => i.start.slice(0, 7)))];
  const [idx, setIdx] = useState(0);
  const ym = months[idx];
  if (!ym) return null;
  const [y, m] = ym.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const daysIn = new Date(y, m, 0).getDate();
  const cells = Array.from({ length: Math.ceil((first.getDay() + daysIn) / 7) * 7 }, (_, i) => i - first.getDay() + 1);
  const iso = (d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const on = (d) => items.filter((it) => iso(d) >= it.start && iso(d) <= (it.end ?? it.start));
  const today = new Date();
  const isToday = (d) => today.getFullYear() === y && today.getMonth() === m - 1 && today.getDate() === d;
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="font-display text-display-s">{first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</p>
        {months.length > 1 && (
          <div className="flex gap-2">
            <button type="button" disabled={idx === 0} onClick={() => setIdx(idx - 1)} className="btn-outline !min-h-[40px] !px-4 disabled:opacity-30">Previous</button>
            <button type="button" disabled={idx === months.length - 1} onClick={() => setIdx(idx + 1)} className="btn-outline !min-h-[40px] !px-4 disabled:opacity-30">Next</button>
          </div>
        )}
      </div>
      <table className="w-full table-fixed border-collapse text-left">
        <caption className="sr-only">{first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })} programme</caption>
        <thead><tr>{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <th key={d} scope="col" className="pb-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-2">{d}</th>)}</tr></thead>
        <tbody>
          {Array.from({ length: cells.length / 7 }, (_, r) => (
            <tr key={r}>
              {cells.slice(r * 7, r * 7 + 7).map((d, c) => (
                <td key={c} className={`h-28 border hairline align-top ${d < 1 || d > daysIn ? "bg-ink/[0.02]" : ""}`}>
                  {d >= 1 && d <= daysIn && (
                    <div className="flex h-full flex-col gap-1 p-1.5">
                      <span className={`self-start text-sm tabular-nums ${isToday(d) ? "grid h-6 w-6 place-items-center rounded-full bg-plum font-semibold text-plum-ink" : "text-ink-2"}`}>{d}</span>
                      {on(d).slice(0, 3).map((it) => (
                        <span key={it.title + it.start} className={`truncate rounded-sm px-1.5 py-0.5 text-[0.72rem] font-semibold leading-tight ${it.season ? "bg-ochre/25 text-ink" : "bg-plum/10 text-plum"}`} title={`${it.title} · ${it.time}`}>{it.title}</span>
                      ))}
                      {on(d).length > 3 && <span className="text-[0.7rem] text-ink-2">+{on(d).length - 3} more</span>}
                    </div>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EventRow({ item, muted }) {
  const [rsvp, setRsvp] = useState(false);
  return (
    <li className={`flex gap-5 border-b hairline py-7 sm:gap-10 ${muted ? "opacity-75" : ""}`} data-reveal={muted ? undefined : true}>
      <DateBlock start={item.start} end={item.end} />
      <div className="min-w-0 flex-1 md:grid md:grid-cols-12 md:gap-8">
        <div className="md:col-span-7">
          <h3 className="text-display-s">
            {item.season && (
              <svg viewBox="0 0 24 24" className="mr-2 inline-block h-[0.8em] w-[0.8em] -translate-y-[0.05em] text-ochre" aria-hidden>
                <path fill="currentColor" d="M12 0l2.2 9.8L24 12l-9.8 2.2L12 24l-2.2-9.8L0 12l9.8-2.2z" />
              </svg>
            )}
            {item.title}
          </h3>
          {item.detail && <p className="mt-2 text-ink-2">{item.detail}</p>}
        </div>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[0.9375rem] md:col-span-5 md:mt-1">
          <dt className="text-ink-2">Time</dt><dd>{item.time}</dd>
          {item.place && (<><dt className="text-ink-2">Where</dt><dd>{item.place}</dd></>)}
          {!muted && (
            <dd className="col-span-2 mt-2">
              <button type="button" onClick={() => downloadIcs(eventIcs(item), `${item.title.replace(/\W+/g, "-").toLowerCase()}.ics`)}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-plum underline decoration-plum/30 underline-offset-4 hover:decoration-plum">
                <PiCalendarPlus aria-hidden className="h-4 w-4" /> Add to calendar<span className="sr-only">: {item.title}</span>
              </button>
              {supabaseConfigured && item.rsvp && (
                <button type="button" onClick={() => setRsvp((v) => !v)} aria-expanded={rsvp} className="ml-5 inline-flex min-h-[40px] items-center text-sm font-semibold text-plum underline decoration-plum/30 underline-offset-4 hover:decoration-plum">
                  Let us know you&rsquo;re coming<span className="sr-only">: {item.title}</span>
                </button>
              )}
            </dd>
          )}
        </dl>
        {rsvp && (
          <div className="mt-6 border-l-2 border-plum pl-5 md:col-span-12">
            <p className="mb-4 text-sm text-ink-2">Optional, but it helps us prepare. You don&rsquo;t need a ticket.</p>
            <RegistrationForm kind="event" event={item} />
          </div>
        )}
      </div>
    </li>
  );
}

export default function Events() {
  usePageMeta({ title: "Events", description: `Weekly gatherings and the monthly programme at ${church.name}, ${church.town}.`, path: "/events" });
  useReveal("events");

  const [view, setView] = useState("list");
  const events = useEvents();
  const programme = useProgramme();
  const { upcoming, past } = useMemo(() => {
    const now = new Date(), up = [], gone = [];
    for (const it of events) (toDate(it.end ?? it.start) >= now ? up : gone).push(it);
    return { upcoming: up, past: gone.reverse() };
  }, [events]);

  return (
    <>
      <PageHeader eyebrow="Events" title={<>What&rsquo;s on at <em>New Birth</em>.</>} lede="Our week has a steady rhythm of worship and prayer, with special programmes announced each month." />

      <section aria-labelledby="weekly-title" className="pb-section">
        <div className="container-site grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <SectionHeading eyebrow="Every week" title={<span id="weekly-title">Weekly gatherings</span>} />
          </div>
          <div className="lg:col-span-8"><WeeklyRhythm /></div>
        </div>
      </section>

      <section aria-labelledby="prog-title" className="border-t hairline bg-paper-2 py-section">
        <div className="container-site">
          <div className="mb-12 grid gap-8 lg:grid-cols-12 lg:items-end">
            <SectionHeading eyebrow={`${programme.label} programme`} title={<span id="prog-title">Coming up</span>} className="lg:col-span-5" />
            {programme.theme && (
              <figure className="border-l-2 border-plum pl-6 lg:col-span-6 lg:col-start-7" data-reveal>
                <p className="text-eyebrow font-semibold uppercase text-plum">Theme for the month · {programme.themeRef}</p>
                <blockquote className="mt-3 font-display text-display-m italic">{programme.theme}</blockquote>
                {programme.themeNote && <p className="mt-4 max-w-prose text-ink-2">{programme.themeNote}</p>}
              </figure>
            )}
          </div>

          {upcoming.length ? (
            <>
              <div role="group" aria-label="View" className="mb-6 hidden gap-2 md:flex">
                <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")} className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-4 text-sm font-semibold ${view === "list" ? "border-ink bg-ink text-paper" : "border-ink/20"}`}><PiListBullets aria-hidden className="h-4 w-4" /> List</button>
                <button type="button" aria-pressed={view === "month"} onClick={() => setView("month")} className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-4 text-sm font-semibold ${view === "month" ? "border-ink bg-ink text-paper" : "border-ink/20"}`}><PiCalendarBlank aria-hidden className="h-4 w-4" /> Month</button>
              </div>
              {view === "month" ? (
                <div className="hidden md:block"><MonthGrid items={events} /></div>
              ) : null}
              <ul className={`border-t-2 border-ink ${view === "month" ? "md:hidden" : ""}`}>{upcoming.map((it) => <EventRow key={it.id ?? it.start + it.title} item={it} />)}</ul>
            </>
          ) : (
            <div className="grid gap-8 border-t-2 border-ink pt-10 md:grid-cols-12" data-reveal>
              <div className="md:col-span-7">
                <p className="font-display text-display-m">The next programme will be posted soon.</p>
                <p className="mt-4 max-w-prose text-ink-2">
                  Our weekly gatherings continue as usual. Special services and monthly events are announced in church and on our Facebook page first.
                </p>
              </div>
              <div className="flex flex-wrap items-start gap-3 md:col-span-5 md:justify-end">
                <ButtonLink href="https://facebook.com/nbbcil"><PiFacebookLogo aria-hidden className="h-5 w-5" /> Follow on Facebook</ButtonLink>
                <ButtonLink to="/visit#contact" variant="outline">Ask us</ButtonLink>
              </div>
            </div>
          )}

          {past.length > 0 && (
            <details className="group mt-14">
              <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between border-y hairline py-3 font-semibold marker:hidden">
                Recent past events
                <span aria-hidden className="text-2xl font-normal text-plum transition-transform duration-300 group-open:rotate-45">+</span>
              </summary>
              <ul>{past.map((it) => <EventRow key={it.id ?? it.start + it.title} item={it} muted />)}</ul>
            </details>
          )}
        </div>
      </section>

      <section aria-labelledby="sunday-title" className="py-section">
        <div className="container-site grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow="Sunday mornings" title={<span id="sunday-title">Joining us on Sunday?</span>} lede="Here is how the morning flows in the Church Auditorium." />
            <div className="mt-8" data-reveal><ButtonLink to="/visit">Plan your visit</ButtonLink></div>
          </div>
          <div className="lg:col-span-7"><SundayTimeline /></div>
        </div>
      </section>
    </>
  );
}
