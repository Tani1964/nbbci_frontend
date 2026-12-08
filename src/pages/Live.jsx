import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PiBellSimple, PiYoutubeLogo, PiBroadcast, PiPlayFill } from "react-icons/pi";
import { church, embeds, weekly } from "../data/church";
import { recordings } from "../data/media";
import { downloadIcs, nextStream, streamsIcs, untilText } from "../lib/schedule";
import { usePageMeta, useReveal } from "../lib/hooks";
import { ButtonLink, PageHeader, Photo, SectionHeading } from "../components/ui";

const fmtDate = (iso) => new Date(`${iso}T12:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const upper = (s) => s.replace(/\b(am|pm)\b/g, (m) => m.toUpperCase());
const lagosTime = (d) => upper(d.toLocaleString("en-GB", { timeZone: "Africa/Lagos", weekday: "long", hour: "numeric", minute: "2-digit", hour12: true }));
const localTime = (d) => upper(d.toLocaleString("en-GB", { weekday: "long", hour: "numeric", minute: "2-digit", hour12: true }));

/** Ticks every second in the final hour, otherwise every 30 seconds. */
function useStream() {
  const [s, setS] = useState(() => nextStream());
  useEffect(() => {
    const ms = s.start - Date.now();
    const id = setTimeout(() => setS(nextStream()), s.live ? 30000 : ms < 3600000 ? 1000 : 30000);
    return () => clearTimeout(id);
  }, [s]);
  return s;
}

export default function Live() {
  usePageMeta({ title: "Live", description: `Watch ${church.name} services live: Sundays at 9:30 AM and Wednesdays at 5:30 PM, Lagos time.`, path: "/live" });
  useReveal("live");
  const s = useStream();
  const sameZone = Intl.DateTimeFormat().resolvedOptions().timeZone === "Africa/Lagos";
  const ms = s.start - Date.now();
  const streamed = weekly.filter((w) => w.streamed);

  return (
    <>
      <PageHeader
        eyebrow={s.live ? "Live now" : "Live"}
        title={s.live ? <>{s.service.title} is <em>live</em>.</> : <>Worship with us, <em>live</em>.</>}
        lede="Sunday and midweek services stream on our YouTube channel. Watch here, or join us in the auditorium."
      />

      <section aria-label="Live player" className="container-site">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {s.live ? (
              <div className="relative aspect-video overflow-hidden rounded-sm bg-black">
                <iframe
                  src={`https://www.youtube.com/embed/live_stream?channel=${embeds.youtubeChannelId}&autoplay=1`}
                  title={`${s.service.title}, live from ${church.name}`}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full border-0"
                />
              </div>
            ) : (
              <div className="relative grid place-items-center overflow-hidden rounded-sm bg-aubergine px-6 py-12 text-center text-cream sm:aspect-video sm:p-8">
                <div>
                  <PiBroadcast aria-hidden className="mx-auto h-10 w-10 text-ochre" />
                  <p className="mt-6 text-eyebrow font-semibold uppercase text-ochre">Next live service</p>
                  <p className="mt-3 font-display text-display-m text-cream">{s.service.title}</p>
                  <p className="mt-2 text-cream/80">{lagosTime(s.start)} (Lagos time)</p>
                  {!sameZone && <p className="text-sm text-cream/60">That&rsquo;s {localTime(s.start)} where you are</p>}
                  <p className="mt-6 font-display text-display-s italic text-cream" aria-live="polite">Starts in {untilText(ms)}</p>
                </div>
              </div>
            )}
          </div>
          <div className="flex flex-col justify-between gap-8 lg:col-span-4">
            <div>
              <h2 className="text-display-s">Every week</h2>
              <ul className="mt-4 border-t hairline">
                {streamed.map((w) => (
                  <li key={w.title} className="border-b hairline py-4">
                    <p className="font-display text-xl">{w.title}</p>
                    <p className="text-sm text-ink-2">{w.day}s · {w.time} · Lagos time</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3">
              <button type="button" onClick={() => downloadIcs(streamsIcs(), "nbbc-live-services.ics")} className="btn-primary justify-start">
                <PiBellSimple aria-hidden className="h-5 w-5" /> Remind me before each service
              </button>
              <ButtonLink href={`${church.youtube}/streams`} variant="outline" className="justify-start">
                <PiYoutubeLogo aria-hidden className="h-5 w-5" /> All livestreams on YouTube
              </ButtonLink>
              <p className="text-xs text-ink-2">The reminder file adds both weekly services to your calendar, with an alert 10 minutes before.</p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="recent-title" className="py-section">
        <div className="container-site">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading eyebrow="Missed a service?" title={<span id="recent-title">Recent recordings</span>} />
            <Link to="/media" className="link-arrow">Full service archive</Link>
          </div>
          <ul className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {recordings.slice(0, 4).map((r) => (
              <li key={r.id} data-reveal>
                <Link to={`/media?v=${r.id}`} className="group block">
                  <div className="relative aspect-video overflow-hidden rounded-sm bg-paper-2">
                    <Photo src={r.thumb} className="h-full w-full object-cover transition-transform duration-[1.2s] ease-soft group-hover:scale-[1.04]" />
                    <span className="absolute inset-0 grid place-items-center"><span className="grid h-12 w-12 place-items-center rounded-full bg-cream/90 text-[rgb(30_20_25)]"><PiPlayFill aria-hidden className="ml-0.5 h-5 w-5" /></span></span>
                  </div>
                  <p className="mt-3 text-sm text-ink-2">{fmtDate(r.date)}</p>
                  <p className="font-display text-xl leading-snug group-hover:text-plum">{r.title}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
