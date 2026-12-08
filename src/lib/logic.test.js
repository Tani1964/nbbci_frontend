// Unit tests for the site's pure logic. Run: npm test
import { describe, expect, it } from "vitest";
import { BOOKS } from "../data/bibleBooks.js";
import { adjacentChapter, findBook, formatReference, normaliseChapter, parseReference } from "./bible.js";
import { DAILY_VERSES, PLANS, dailyVerseFor, planProgress, spread } from "./plans.js";
import { liveService, nextGathering, nextStream, untilText } from "./schedule.js";
import { eventIcs, parseClock } from "./ics.js";
import { easterSunday } from "../data/seasons.js";
import { getActiveSeason } from "./season.js";

describe("Bible books", () => {
  it("has the 66-book Protestant canon with 1,189 chapters", () => {
    expect(BOOKS).toHaveLength(66);
    expect(BOOKS.reduce((n, b) => n + b.chapters, 0)).toBe(1189);
    expect(BOOKS.filter((b) => b.t === "OT")).toHaveLength(39);
  });
});

describe("parseReference", () => {
  const cases = [
    ["John 3:16", { book: "JHN", chapter: 3, verse: 16 }],
    ["jn 3 16", { book: "JHN", chapter: 3, verse: 16 }],
    ["jn3:16", { book: "JHN", chapter: 3, verse: 16 }],
    ["1 cor 13", { book: "1CO", chapter: 13 }],
    ["1cor 13:4-7", { book: "1CO", chapter: 13, verse: 4, verseEnd: 7 }],
    ["Ps 23", { book: "PSA", chapter: 23 }],
    ["II Kings 2", { book: "2KI", chapter: 2 }],
    ["Song of Solomon 2", { book: "SNG", chapter: 2 }],
    ["genesis", { book: "GEN", chapter: 1 }],
    ["gene 1", { book: "GEN", chapter: 1 }],
  ];
  it.each(cases)("parses %s", (input, expected) => {
    expect(parseReference(input)).toMatchObject(expected);
  });
  it("rejects chapters that don't exist and unknown books", () => {
    expect(parseReference("Isaiah 99")).toBeNull();
    expect(parseReference("xyz 3")).toBeNull();
    expect(parseReference("John 3:16-10")).toBeNull();
    expect(parseReference("")).toBeNull();
  });
  it("does not guess when a prefix is ambiguous", () => {
    expect(findBook("j")).toBeNull(); // John, Jude, Job, Joel, Jonah…
  });
});

describe("formatReference and chapter navigation", () => {
  it("uses the singular for a single Psalm", () => {
    expect(formatReference({ book: "PSA", chapter: 23, verse: 1 })).toBe("Psalm 23:1");
    expect(formatReference({ book: "JHN", chapter: 3, verse: 16, verseEnd: 18 })).toBe("John 3:16–18");
  });
  it("crosses book boundaries and stops at the ends", () => {
    expect(adjacentChapter("MAL", 4, 1)).toEqual({ book: "MAT", chapter: 1 });
    expect(adjacentChapter("MAT", 1, -1)).toEqual({ book: "MAL", chapter: 4 });
    expect(adjacentChapter("GEN", 1, -1)).toBeNull();
    expect(adjacentChapter("REV", 22, 1)).toBeNull();
  });
});

describe("normaliseChapter", () => {
  it("keeps headings, poetry, words of Jesus and footnotes", () => {
    const json = {
      translation: { id: "BSB" }, book: { id: "PSA", name: "Psalms", commonName: "Psalms" }, numberOfVerses: 1,
      chapter: {
        number: 23,
        footnotes: [{ noteId: 1, caller: "+", text: "See Rev 7:17|REV 7:17" }],
        content: [
          { type: "heading", content: ["The LORD Is My Shepherd"] },
          { type: "verse", number: 1, content: [{ text: "The LORD is my shepherd;", poem: 1 }, { noteId: 1 }, { text: "Follow me", wordsOfJesus: true }] },
        ],
      },
    };
    const c = normaliseChapter(json);
    expect(c.blocks[0]).toEqual({ type: "heading", text: "The LORD Is My Shepherd" });
    expect(c.blocks[1].segs[0]).toMatchObject({ text: "The LORD is my shepherd;", poem: 1 });
    expect(c.blocks[1].segs[1]).toEqual({ note: "See Rev 7:17", caller: "+" });
    expect(c.hasJesus).toBe(true);
  });
});

describe("reading plans", () => {
  it("spreads evenly with no empty days", () => {
    const days = spread(Array.from({ length: 10 }, (_, i) => i), 3);
    expect(days.map((d) => d.length)).toEqual([3, 3, 4]);
  });
  it.each(PLANS.map((p) => [p.id, p]))("%s covers every chapter exactly once", (_, plan) => {
    const all = plan.days().flat().map((c) => `${c.book}.${c.chapter}`);
    expect(new Set(all).size).toBe(all.length);
    expect(plan.days().every((d) => d.length > 0)).toBe(true);
  });
  it("the year plan reads the whole Bible", () => {
    expect(PLANS.find((p) => p.id === "bible-365").days().flat()).toHaveLength(1189);
  });
  it("tracks progress, streaks and milestones", () => {
    const plan = PLANS.find((p) => p.id === "hope-14");
    const pr = planProgress(plan, { start: "2026-12-01", done: [0, 1, 2, 3, 5, 6, 7] }, new Date(2026, 11, 8));
    expect(pr).toMatchObject({ total: 14, done: 7, percent: 50, nextUnread: 4, streak: 3, complete: false });
    expect(pr.milestones).toEqual([0.25, 0.5]);
  });
  it("every daily verse is a valid reference", () => {
    for (const [b, c, v] of DAILY_VERSES) expect(parseReference(`${b} ${c}:${v}`)).not.toBeNull();
    expect(dailyVerseFor(new Date(2026, 11, 8))).toEqual(dailyVerseFor(new Date(2026, 11, 8, 23, 59)));
  });
});

describe("service schedule (Lagos time)", () => {
  const at = (iso) => new Date(iso);
  it("knows when a streamed service is live", () => {
    expect(liveService(at("2026-12-13T09:00:00Z"))?.title).toBe("Worship Service"); // 10:00 Lagos, Sunday
    expect(liveService(at("2026-12-09T17:00:00Z"))?.title).toBe("Midweek Service"); // 18:00 Lagos, Wednesday
    expect(liveService(at("2026-12-13T11:00:00Z"))).toBeNull(); // 12:00 Lagos, after service
  });
  it("finds the next public gathering, skipping members-only rehearsals", () => {
    expect(nextGathering(at("2026-12-12T11:30:00Z"))).toMatchObject({ title: "Pre-Worship Encounter", when: "tomorrow" });
    expect(nextGathering(at("2026-12-13T09:00:00Z"))).toMatchObject({ title: "Worship Service", when: "happening now" });
  });
  it("counts down to the next stream", () => {
    const n = nextStream(at("2026-12-09T16:20:00Z"));
    expect(n.service.title).toBe("Midweek Service");
    expect(untilText(n.start - at("2026-12-09T16:20:00Z"))).toBe("10 minutes");
    expect(untilText(26 * 3600000)).toBe("1 day, 2 hours");
  });
});

describe("calendar files", () => {
  it("reads clock times from the bulletin's wording", () => {
    expect(parseClock("5:30 PM")).toBe("17:30");
    expect(parseClock("12:00 Noon")).toBe("12:00");
    expect(parseClock("As scheduled")).toBeNull();
  });
  it("only states what the bulletin states", () => {
    const daily = eventIcs({ start: "2026-12-01", end: "2026-12-03", title: "Let My Gate Be Opened", time: "5:30 PM daily" });
    expect(daily).toContain("DTSTART;TZID=Africa/Lagos:20261201T173000");
    expect(daily).toContain("RRULE:FREQ=DAILY");
    const span = eventIcs({ start: "2026-12-13", end: "2026-12-19", title: "Unveil 2027", time: "5:30 PM (Mon–Fri) · 12:00 Noon (Sat)" });
    expect(span).toContain("DTSTART;VALUE=DATE:20261213");
    expect(span).toContain("DTEND;VALUE=DATE:20261220");
    expect(eventIcs({ start: "2026-12-25", title: "A; B, C", time: "8:30 AM" })).toContain("SUMMARY:A\\; B\\, C");
  });
});

describe("seasons", () => {
  it("computes Western Easter correctly", () => {
    expect(easterSunday(2026).toDateString()).toBe(new Date(2026, 3, 5).toDateString());
    expect(easterSunday(2027).toDateString()).toBe(new Date(2027, 2, 28).toDateString());
    expect(easterSunday(2028).toDateString()).toBe(new Date(2028, 3, 16).toDateString());
  });
  it("switches seasons on the right days", () => {
    const s = (iso) => getActiveSeason(new Date(`${iso}T12:00`))?.id ?? null;
    expect(s("2026-11-30")).toBeNull();
    expect(s("2026-12-01")).toBe("christmas");
    expect(s("2026-12-28")).toBe("newyear");
    expect(s("2027-01-07")).toBe("newyear");
    expect(s("2027-01-08")).toBeNull();
    expect(s("2027-03-21")).toBe("easter");
    expect(s("2027-03-30")).toBeNull();
  });
  it("names the year being welcomed", () => {
    expect(getActiveSeason(new Date("2026-12-31T12:00")).title.join("")).toBe("Crossing over into 2027.");
    expect(getActiveSeason(new Date("2027-01-02T12:00")).title.join("")).toBe("Crossing over into 2027.");
  });
});

import { mergeStudy } from "./syncMerge.js";
describe("study sync merge", () => {
  const local = {
    highlights: { "JHN.3.16": "gold", "PSA.23.1": "rose" },
    notes: { "JHN.3.16": { text: "newer local", at: "2026-12-08T10:00:00Z" }, "ROM.8.28": { text: "local only", at: "2026-12-01T00:00:00Z" } },
    bookmarks: [{ key: "PSA.23.4", at: "2026-12-05T00:00:00Z" }],
    collections: [{ id: "a", name: "Comfort", keys: ["PSA.23.1"] }],
    history: [{ t: "BSB", b: "JHN", c: 3, at: "2026-12-08T09:00:00Z" }],
    plans: { "nt-90": { start: "2026-12-05", done: [0, 1] } },
    settings: { theme: "night" },
  };
  const remote = {
    highlights: { "JHN.3.16": "sky", "GEN.1.1": "sage" },
    notes: { "JHN.3.16": { text: "older remote", at: "2026-11-01T00:00:00Z" }, "PHP.4.6": { text: "remote only", at: "2026-11-02T00:00:00Z" } },
    bookmarks: [{ key: "PSA.23.4", at: "2026-11-30T00:00:00Z" }, { key: "MAT.11.28", at: "2026-11-29T00:00:00Z" }],
    collections: [{ id: "b", name: "comfort ", keys: ["ISA.40.31"] }],
    history: [{ t: "BSB", b: "JHN", c: 3, at: "2026-12-01T00:00:00Z" }, { t: "BSB", b: "GEN", c: 1, at: "2026-11-20T00:00:00Z" }],
    plans: { "nt-90": { start: "2026-12-01", done: [1, 2] }, "hope-14": { start: "2026-11-01", done: [0] } },
    settings: { theme: "paper" },
  };
  const m = mergeStudy(local, remote);
  it("never drops data from either side", () => {
    expect(Object.keys(m.highlights).sort()).toEqual(["GEN.1.1", "JHN.3.16", "PSA.23.1"]);
    expect(Object.keys(m.notes).sort()).toEqual(["JHN.3.16", "PHP.4.6", "ROM.8.28"]);
    expect(m.bookmarks.map((b) => b.key).sort()).toEqual(["MAT.11.28", "PSA.23.4"]);
    expect(Object.keys(m.plans).sort()).toEqual(["hope-14", "nt-90"]);
  });
  it("resolves conflicts predictably", () => {
    expect(m.highlights["JHN.3.16"]).toBe("gold"); // this device wins
    expect(m.notes["JHN.3.16"].text).toBe("newer local"); // newest note wins
    expect(m.bookmarks.find((b) => b.key === "PSA.23.4").at).toBe("2026-11-30T00:00:00Z"); // earliest kept
    expect(m.plans["nt-90"]).toEqual({ start: "2026-12-01", done: [0, 1, 2] });
    expect(m.settings.theme).toBe("night");
  });
  it("joins same-named collections and de-duplicates history", () => {
    expect(m.collections).toHaveLength(1);
    expect(m.collections[0].keys.sort()).toEqual(["ISA.40.31", "PSA.23.1"]);
    expect(m.history.map((h) => h.b + h.c)).toEqual(["JHN3", "GEN1"]);
    expect(m.history[0].at).toBe("2026-12-08T09:00:00Z");
  });
  it("handles a first sync with nothing remote", () => {
    expect(mergeStudy(local, null)).toBe(local);
  });
});
