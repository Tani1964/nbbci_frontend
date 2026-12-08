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

/**
 * The next streamed service as an absolute time, wherever the visitor is.
 * Returns { service, start: Date, live } — live = currently streaming.
 */
export function nextStream(now = new Date()) {
  const live = liveService(now);
  const { dow, min } = lagosNow(now);
  let best = null;
  for (const w of weekly.filter((x) => x.streamed)) {
    const s = toMin(w.start);
    let days = (w.dow - dow + 7) % 7;
    if (days === 0 && min >= s) days = 7;
    const mins = days * 1440 + s - min;
    if (!best || mins < best.mins) best = { service: w, mins };
  }
  const start = new Date(now.getTime() - now.getSeconds() * 1000 - now.getMilliseconds() + best.mins * 60000);
  return { service: live ?? best.service, start, live: !!live };
}

/** "2 days, 4 hours" / "3 hours, 12 minutes" / "12 minutes". */
export function untilText(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  const part = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  if (d) return h ? `${part(d, "day")}, ${part(h, "hour")}` : part(d, "day");
  if (h) return mm ? `${part(h, "hour")}, ${part(mm, "minute")}` : part(h, "hour");
  return m <= 0 ? "now" : part(mm, "minute");
}

/** Calendar file with both weekly streamed services, so online viewers get reminders. */
export function streamsIcs() {
  const pad = (n) => String(n).padStart(2, "0");
  const hm = (t) => t.replace(":", "") + "00";
  const byday = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const events = weekly.filter((w) => w.streamed).map((w) => {
    const d = new Date();
    d.setDate(d.getDate() + ((w.dow - d.getDay() + 7) % 7));
    const day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    return [
      "BEGIN:VEVENT", `UID:stream-${w.dow}-${day}@nbbcil.org`, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Africa/Lagos:${day}T${hm(w.start)}`, `DTEND;TZID=Africa/Lagos:${day}T${hm(w.end)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${byday[w.dow]}`, `SUMMARY:${w.title} (live) · ${church.shortName}`,
      `URL:${church.site}/live`, `DESCRIPTION:Watch live at ${church.site}/live`,
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Service starts in 10 minutes", "TRIGGER:-PT10M", "END:VALARM",
      "END:VEVENT",
    ];
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//New Birth Baptist Church Ikorodu//Website//EN",
    "BEGIN:VTIMEZONE", "TZID:Africa/Lagos", "BEGIN:STANDARD", "DTSTART:19700101T000000", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0100", "TZNAME:WAT", "END:STANDARD", "END:VTIMEZONE",
    ...events.flat(), "END:VCALENDAR"].join("\r\n");
}

export function downloadIcs(text, filename) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
