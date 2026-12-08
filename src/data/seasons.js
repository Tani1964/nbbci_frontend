// Seasonal themes switch on and off by date, every year, with no code changes.
//   from / to  – MM-DD, inclusive; a range may wrap the new year (e.g. 12-28 → 01-07)
//   range(y)   – for moveable feasts: returns [start, end] Dates for year y
// Preview any season on any date with ?season=<id>, or turn them off with ?season=none.
// "{year}" in text becomes the year being welcomed (next year while still in December).
// Programme items in src/data/church.js tagged with `season: "<id>"` (or an array)
// are listed in that season's homepage section.

/** Western Easter Sunday for year y (Anonymous Gregorian algorithm). */
export function easterSunday(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export const seasons = [
  {
    id: "christmas",
    from: "12-01",
    to: "12-27",
    eyebrow: "Christmas at New Birth",
    introTag: "Good tidings of great joy · Luke 2:10",
    title: ["Good tidings of ", "great joy", "."],
    verse: "Do not be afraid, for behold, I bring you good tidings of great joy which will be to all people.",
    verseRef: "Luke 2:10 (NKJV)",
    emblem: "star",
    decor: { hat: true, lights: true, starlight: true },
    confetti: ["#f2c76b", "#f2c76b", "#fff3d6", "#d8404b", "#3f9e6a", "#e7b452"],
  },
  {
    id: "newyear",
    from: "12-28",
    to: "01-07",
    eyebrow: "Happy New Year from New Birth",
    introTag: "Welcome to {year} · Isaiah 43:19",
    title: ["Crossing over into ", "{year}", "."],
    verse: "Behold, I will do a new thing, now it shall spring forth; shall you not know it?",
    verseRef: "Isaiah 43:19 (NKJV)",
    emblem: "burst",
    decor: { fireworks: true, starlight: true },
    confetti: ["#e8cf96", "#e8cf96", "#fff6e0", "#c9ced6", "#d9b25c", "#f5e3b5"],
  },
  {
    id: "easter",
    // Palm Sunday through Easter Monday
    range: (y) => { const e = easterSunday(y); return [addDays(e, -7), addDays(e, 1)]; },
    eyebrow: "Easter at New Birth",
    introTag: "He is risen · Matthew 28:6",
    title: ["He is ", "risen", "."],
    verse: "He is not here; for He is risen, as He said. Come, see the place where the Lord lay.",
    verseRef: "Matthew 28:6 (NKJV)",
    emblem: "cross",
    decor: { rays: true, petals: true },
    confetti: ["#ffffff", "#f4eefb", "#d9c6f0", "#f3d27a", "#ffffff", "#e9dcf7"],
  },
];
