import { church, weekly } from "../data/church.js";

// All service times are Lagos time (WAT, UTC+1, no daylight saving).
const LAGOS_OFFSET_MIN = 60;
const toMin = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

/** Current Lagos weekday (0 = Sun) and minutes after midnight, wherever the visitor is. */
function lagosNow(now = new Date()) {
  const t = new Date(now.getTime() + (now.getTimezoneOffset() + LAGOS_OFFSET_MIN) * 60000);
  return { dow: t.getDay(), min: t.getHours() * 60 + t.getMinutes() };
}

/** A streamed service happening right now, or null. */
export function liveService(now = new Date()) {
  const { dow, min } = lagosNow(now);
  return weekly.find((w) => w.streamed && w.dow === dow && min >= toMin(w.start) && min < toMin(w.end)) ?? null;
}

/**
 * The next public gathering (skips members-only rehearsals), with a friendly
 * "when": "happening now", "today", "tomorrow", or "in N days".
 */
export function nextGathering(now = new Date()) {
  const { dow, min } = lagosNow(now);
  let best = null;
  for (const w of weekly) {
    if (w.members) continue;
    const s = toMin(w.start), e = w.end ? toMin(w.end) : s;
    let days = (w.dow - dow + 7) % 7;
    if (days === 0 && min >= e) days = 7; // already finished today
    const now0 = days === 0 && min >= s && min < e;
    const score = days * 1440 + (now0 ? -1 : s);
    if (!best || score < best.score) best = { ...w, days, live: now0, score };
  }
  if (!best) return null;
  const when = best.live ? "happening now" : best.days === 0 ? "today" : best.days === 1 ? "tomorrow" : `in ${best.days} days`;
  return { ...best, when };
}

/** Downloadable calendar file for the weekly Sunday Worship Service (recurring, Lagos time). */
export function sundayServiceIcs() {
  const svc = weekly.find((w) => w.highlight);
  const pad = (n) => String(n).padStart(2, "0");
  // First upcoming Sunday as the series start
  const d = new Date();
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  const day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const hm = (t) => t.replace(":", "") + "00";
  const addr = `${church.address.line1}, ${church.address.line2}, ${church.address.city}, ${church.address.region}`;
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//New Birth Baptist Church Ikorodu//Website//EN", "CALSCALE:GREGORIAN",
    "BEGIN:VTIMEZONE", "TZID:Africa/Lagos", "BEGIN:STANDARD", "DTSTART:19700101T000000", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0100", "TZNAME:WAT", "END:STANDARD", "END:VTIMEZONE",
    "BEGIN:VEVENT",
    `UID:sunday-worship-${day}@nbbcil.org`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
    `DTSTART;TZID=Africa/Lagos:${day}T${hm(svc.start)}`,
    `DTEND;TZID=Africa/Lagos:${day}T${hm(svc.end)}`,
    "RRULE:FREQ=WEEKLY;BYDAY=SU",
    `SUMMARY:${svc.title} · ${church.name}`,
    `LOCATION:${addr.replace(/,/g, "\\,")}`,
    "DESCRIPTION:Pre-Worship Encounter 8:00 AM · Sunday School 8:30 AM · Worship Service 9:30 AM. All welcome.",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadSundayIcs() {
  const blob = new Blob([sundayServiceIcs()], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: "nbbc-sunday-worship.ics" });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
