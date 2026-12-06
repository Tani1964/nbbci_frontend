// Seasonal themes switch on and off by date, every year, with no code changes.
// `from` / `to` are MM-DD and inclusive. Preview any season on any date with
// ?season=<id> in the URL, or turn seasons off with ?season=none.

export const seasons = [
  {
    id: "christmas",
    label: "Christmas",
    from: "12-01",
    to: "12-27",
    eyebrow: "Christmas at New Birth",
    introTag: "Good tidings of great joy · Luke 2:10",
    verse: "Fear not: for, behold, I bring you good tidings of great joy, which shall be to all people.",
    verseRef: "Luke 2:10 (KJV)",
    // Programme items (src/data/church.js) flagged `season: "christmas"` are featured.
  },
];
