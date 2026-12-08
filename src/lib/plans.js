// Reading plans and the daily verse. Pure functions; progress lives in study.js.
import { BOOKS } from "../data/bibleBooks.js";

const chaptersOf = (ids) => ids.flatMap((id) => {
  const b = BOOKS.find((x) => x.id === id);
  return Array.from({ length: b.chapters }, (_, i) => ({ book: id, chapter: i + 1 }));
});
const ALL = BOOKS.map((b) => b.id);
const NT = BOOKS.filter((b) => b.t === "NT").map((b) => b.id);

/** Spread `items` evenly over `days` days (no day empty, sizes differ by at most one). */
export function spread(items, days) {
  return Array.from({ length: days }, (_, d) => items.slice(Math.floor((d * items.length) / days), Math.floor(((d + 1) * items.length) / days)));
}

/** Psalms + Proverbs in 31 days: one Proverb a day plus about five Psalms. */
function psalmsProverbs() {
  const ps = spread(chaptersOf(["PSA"]), 31);
  return ps.map((p, i) => [...p, { book: "PRO", chapter: i + 1 }]);
}

export const PLANS = [
  {
    id: "gospels-30",
    title: "The Gospels in 30 days",
    summary: "Matthew, Mark, Luke and John: the life and words of Jesus, about three chapters a day.",
    days: () => spread(chaptersOf(["MAT", "MRK", "LUK", "JHN"]), 30),
  },
  {
    id: "nt-90",
    title: "The New Testament in 90 days",
    summary: "All 260 chapters from Matthew to Revelation, about three a day.",
    days: () => spread(chaptersOf(NT), 90),
  },
  {
    id: "psalms-proverbs-31",
    title: "Psalms and Proverbs in a month",
    summary: "Prayer, praise and practical wisdom: a Proverb and a handful of Psalms each day.",
    days: psalmsProverbs,
  },
  {
    id: "bible-365",
    title: "The whole Bible in a year",
    summary: "Genesis to Revelation in canonical order, three or four chapters a day.",
    days: () => spread(chaptersOf(ALL), 365),
  },
  {
    id: "hope-14",
    title: "Hope in hard seasons",
    summary: "Fourteen readings for days when life is heavy. Short, one passage at a time.",
    editorial: true, // passages selected for the website; for church leadership to review
    days: () => [
      [{ book: "PSA", chapter: 23 }], [{ book: "PSA", chapter: 46 }], [{ book: "ISA", chapter: 40 }], [{ book: "MAT", chapter: 11 }],
      [{ book: "PSA", chapter: 121 }], [{ book: "LAM", chapter: 3 }], [{ book: "JHN", chapter: 14 }], [{ book: "PSA", chapter: 34 }],
      [{ book: "ROM", chapter: 8 }], [{ book: "2CO", chapter: 4 }], [{ book: "PSA", chapter: 91 }], [{ book: "ISA", chapter: 43 }],
      [{ book: "PHP", chapter: 4 }], [{ book: "REV", chapter: 21 }],
    ],
  },
];
export const planById = (id) => PLANS.find((p) => p.id === id);

const DAY = 86400000;
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const todayYmd = () => ymd(new Date());
/** Which plan day (0-based) "today" is, given the plan's start date. */
export function dayNumber(start, today = new Date()) {
  const [y, m, d] = start.split("-").map(Number);
  return Math.floor((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(y, m - 1, d)) / DAY);
}

/** Progress summary for a started plan. */
export function planProgress(plan, progress, today = new Date()) {
  const days = plan.days();
  const total = days.length;
  const done = progress.done.length;
  const nextUnread = days.findIndex((_, i) => !progress.done.includes(i));
  // consecutive completed days ending at the latest completed day
  let streak = 0;
  for (let i = progress.done.length - 1; i >= 0; i--) {
    if (i === progress.done.length - 1 || progress.done[i] === progress.done[i + 1] - 1) streak++;
    else break;
  }
  const milestones = [0.25, 0.5, 0.75, 1].filter((m) => done / total >= m);
  return { total, done, percent: Math.round((done / total) * 100), nextUnread, today: Math.min(Math.max(dayNumber(progress.start, today), 0), total - 1), streak, milestones, complete: done === total };
}

/** A calendar file with a daily reminder for a plan (the visitor's calendar app does the reminding). */
export function planReminderIcs(plan, start, hhmm = "07:00") {
  const days = plan.days().length;
  const [y, m, d] = start.split("-").map(Number);
  const pad = (n) => String(n).padStart(2, "0");
  const dt = `${y}${pad(m)}${pad(d)}T${hhmm.replace(":", "")}00`;
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//New Birth Baptist Church Ikorodu//Bible//EN",
    "BEGIN:VEVENT", `UID:plan-${plan.id}-${start}@nbbcil.org`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
    `DTSTART:${dt}`, "DURATION:PT15M", `RRULE:FREQ=DAILY;COUNT=${days}`,
    `SUMMARY:Bible reading · ${plan.title}`, "DESCRIPTION:Today's reading is waiting for you at nbbcil.org/bible/plans",
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Time for today's Bible reading", "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

/* --------------------------------- daily verse --------------------------------- */
// References only; the text is fetched in the reader's chosen translation.
// A rotating selection of well-known verses, chosen by the website editors.
export const DAILY_VERSES = [
  ["JHN", 3, 16], ["PSA", 23, 1], ["PHP", 4, 6, 7], ["ISA", 40, 31], ["JER", 29, 11], ["ROM", 8, 28], ["MAT", 11, 28],
  ["PRO", 3, 5, 6], ["JOS", 1, 9], ["PSA", 46, 1], ["2CO", 5, 17], ["GAL", 5, 22, 23], ["JHN", 15, 16], ["LAM", 3, 22, 23],
  ["PSA", 121, 1, 2], ["ROM", 12, 2], ["EPH", 2, 8, 9], ["HEB", 11, 1], ["1JN", 4, 19], ["MIC", 6, 8], ["PSA", 119, 105],
  ["MAT", 6, 33], ["JHN", 14, 27], ["ISA", 41, 10], ["COL", 3, 23], ["1PE", 5, 7], ["PSA", 37, 4], ["ROM", 15, 13],
  ["JHN", 8, 12], ["2TI", 1, 7], ["PSA", 34, 18], ["MAT", 5, 16], ["1CO", 13, 4, 7], ["HEB", 13, 8], ["ISA", 43, 19],
  ["PSA", 115, 14, 15], ["COL", 2, 6, 7], ["LUK", 2, 10], ["JHN", 11, 25], ["DEU", 31, 8], ["PSA", 139, 14], ["ZEP", 3, 17],
];

/** The verse for a given date (same for everyone that day). */
export function dailyVerseFor(date = new Date()) {
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const doy = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - start) / DAY);
  const [book, chapter, verse, verseEnd] = DAILY_VERSES[(doy + date.getFullYear()) % DAILY_VERSES.length];
  return { book, chapter, verse, verseEnd };
}
