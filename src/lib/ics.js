// Calendar files for programme items. Only states what the bulletin states:
// a single clear time → timed event (no invented end time); "daily" across a range → daily
// recurrence; any other range or unclear time → all-day event(s).
import { church } from "../data/church.js";

const pad = (n) => String(n).padStart(2, "0");
const compact = (iso) => iso.replace(/-/g, "");
const stamp = () => new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

/** "5:30 PM", "8:30 AM", "12:00 Noon" at the start of a string → "17:30"; otherwise null. */
export function parseClock(text = "") {
  const m = text.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM|Noon)\b/i);
  if (!m) return null;
  let h = Number(m[1]);
  const ap = m[3].toLowerCase();
  if (ap === "pm" && h < 12) h += 12;
  if (ap === "am" && h === 12) h = 0;
  return `${pad(h)}:${m[2]}`;
}
const nextDay = (iso) => { const d = new Date(`${iso}T12:00`); d.setDate(d.getDate() + 1); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`; };

export function eventIcs(item) {
  const clock = parseClock(item.time);
  const simpleTime = clock && /^\d{1,2}:\d{2}\s*(AM|PM|Noon)(\s+daily)?$/i.test(item.time.trim());
  const lines = ["BEGIN:VEVENT", `UID:${compact(item.start)}-${item.title.replace(/\W+/g, "-").toLowerCase()}@nbbcil.org`, `DTSTAMP:${stamp()}`];
  if (simpleTime && (!item.end || /daily/i.test(item.time))) {
    lines.push(`DTSTART;TZID=Africa/Lagos:${compact(item.start)}T${clock.replace(":", "")}00`);
    if (item.end) lines.push(`RRULE:FREQ=DAILY;UNTIL=${compact(item.end)}T235959Z`);
  } else {
    lines.push(`DTSTART;VALUE=DATE:${compact(item.start)}`, `DTEND;VALUE=DATE:${nextDay(item.end ?? item.start)}`);
  }
  lines.push(`SUMMARY:${esc(item.title)} · ${church.shortName}`);
  const desc = [item.detail, `Time: ${item.time}`].filter(Boolean).join("\n");
  lines.push(`DESCRIPTION:${esc(desc)}`);
  lines.push(`LOCATION:${esc(item.place ?? `${church.name}, ${church.address.line1}, ${church.address.city}`)}`);
  lines.push("END:VEVENT");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//New Birth Baptist Church Ikorodu//Events//EN",
    "BEGIN:VTIMEZONE", "TZID:Africa/Lagos", "BEGIN:STANDARD", "DTSTART:19700101T000000", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0100", "TZNAME:WAT", "END:STANDARD", "END:VTIMEZONE",
    ...lines, "END:VCALENDAR"].join("\r\n");
}
