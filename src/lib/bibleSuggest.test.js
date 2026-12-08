import { describe, expect, it } from "vitest";
import { CATEGORIES, matchBooks, parsePartial, suggest, verseItems, scopeRef } from "./bibleSuggest.js";
import { BOOKS } from "../data/bibleBooks.js";

describe("canon categories", () => {
  it("cover all 66 books exactly once, in canonical order", () => {
    const ids = CATEGORIES.flatMap((c) => c.books);
    expect(ids).toEqual(BOOKS.map((b) => b.id));
  });
});

describe("matchBooks", () => {
  it("offers every book starting with the text", () => {
    expect(matchBooks("jo").map((b) => b.id)).toEqual(expect.arrayContaining(["JOS", "JOB", "JOL", "JON", "JHN"]));
  });
  it("puts the exact book first, then numbered books of the same name", () => {
    expect(matchBooks("john").map((b) => b.id)).toEqual(["JHN", "1JN", "2JN", "3JN"]);
  });
  it("understands abbreviations and numbers", () => {
    expect(matchBooks("1 cor")[0].id).toBe("1CO");
    expect(matchBooks("1cor")[0].id).toBe("1CO");
    expect(matchBooks("ps")[0].id).toBe("PSA");
  });
  it("returns nothing for non-books", () => {
    expect(matchBooks("xyz")).toEqual([]);
  });
});

describe("parsePartial", () => {
  it("detects each stage", () => {
    expect(parsePartial("jo").stage).toBe("book");
    expect(parsePartial("John ")).toMatchObject({ stage: "chapter", book: "JHN", typed: "" });
    expect(parsePartial("john 3")).toMatchObject({ stage: "chapter", book: "JHN", typed: "3" });
    expect(parsePartial("John 3:")).toMatchObject({ stage: "verse", book: "JHN", chapter: 3, typed: "" });
    expect(parsePartial("jn 3:1")).toMatchObject({ stage: "verse", book: "JHN", chapter: 3, typed: "1" });
    expect(parsePartial("Song of Solomon 2:")).toMatchObject({ stage: "verse", book: "SNG", chapter: 2 });
  });
  it("stays at the chapter stage for a chapter that doesn't exist", () => {
    expect(parsePartial("Jude 5:").stage).toBe("chapter");
  });
});

describe("suggest", () => {
  it("shows popular passages and topics when empty, recent first", () => {
    const { items } = suggest("", { recent: ["grace", "Rom 8:28"] });
    expect(items[0]).toMatchObject({ group: "Recent", label: "grace", q: "grace" });
    expect(items[1]).toMatchObject({ group: "Recent", to: "/bible/read/ROM/8?v=28" });
    expect(items.some((i) => i.group === "Popular passages")).toBe(true);
    expect(items.some((i) => i.group === "Topics")).toBe(true);
  });
  it("offers a word search first for words that aren't books", () => {
    const { items } = suggest("love");
    expect(items[0]).toMatchObject({ kind: "search", q: "love" });
    expect(items.find((i) => i.kind === "topic")?.label).toBe("Love");
  });
  it("offers books for a prefix, filling the input to continue to chapters", () => {
    const { items } = suggest("gen");
    expect(items.find((i) => i.kind === "book")).toMatchObject({ label: "Genesis", fill: "Genesis " });
  });
  it("jumps single-chapter books straight to verses", () => {
    expect(suggest("jude").items.find((i) => i.kind === "book").fill).toBe("Jude 1:");
  });
  it("lists matching chapters, with a verse step for an exact chapter", () => {
    const { items } = suggest("Psalm 2");
    expect(items[0]).toMatchObject({ label: "Psalm 2", to: "/bible/read/PSA/2" });
    expect(items[1]).toMatchObject({ kind: "fill", fill: "Psalms 2:" });
    expect(items.filter((i) => i.kind === "chapter").map((i) => i.label)).toContain("Psalm 23");
  });
  it("explains when a chapter is out of range", () => {
    expect(suggest("Jude 9").items[0].label).toMatch(/1 chapter/);
  });
  it("asks the UI for verses at the verse stage", () => {
    const r = suggest("John 3:1");
    expect(r.needVerses).toEqual({ book: "JHN", chapter: 3, typed: "1", end: undefined });
    expect(r.items[0].to).toBe("/bible/read/JHN/3");
  });
});

describe("verseItems", () => {
  it("filters verses by the typed prefix and links to the verse", () => {
    const verses = Array.from({ length: 36 }, (_, i) => ({ n: i + 1, text: `v${i + 1}` }));
    const items = verseItems({ book: "JHN", chapter: 3, typed: "1" }, verses);
    expect(items.map((i) => i.label)).toEqual(["John 3:1", "John 3:10", "John 3:11", "John 3:12", "John 3:13", "John 3:14", "John 3:15", "John 3:16"]);
    expect(items[7].to).toBe("/bible/read/JHN/3?v=16");
  });
});

describe("scopeRef", () => {
  it("maps scopes and books to SuperSearch references", () => {
    expect(scopeRef("all")).toBeNull();
    expect(scopeRef("NT")).toBe("New Testament");
    expect(scopeRef("ROM")).toBe("Romans");
  });
});
