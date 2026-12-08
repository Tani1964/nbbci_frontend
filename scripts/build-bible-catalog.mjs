// Builds src/data/bibleCatalog.json: every translation on the Free Use Bible API that this site
// may display, in a compact form for the reader's "All translations" library.
// Run: node scripts/build-bible-catalog.mjs  (re-run occasionally to pick up new translations)
import { writeFileSync } from "node:fs";

// Sources whose terms don't permit showing the full text on another website.
const EXCLUDE = [
  /_wp/,           // Wordproject (e.g. ceb_wp, cmn_wppy): no redistribution without permission
  /^eng_leb$/,     // Lexham English Bible: restrictive licence
  /^eng_net$/,     // NET Bible: permission-based terms
];
// Already offered in the curated list (src/lib/bible.js).
const CURATED = new Set(["BSB", "ENGWEBP", "eng_msb", "eng_fbv", "eng_bbe", "eng_lsv", "eng_kjv", "eng_asv", "eng_gnv", "eng_ylt", "eng_dby", "yor_bib", "ibo_bib", "hau_bib"]);

const res = await fetch("https://bible.helloao.org/api/available_translations.json");
if (!res.ok) throw new Error(`Catalog fetch failed: ${res.status}`);
const { translations } = await res.json();

const generic = new Set(["BIB", "NT", "BIBLE", "ULB", "OPEN"]);
const out = translations
  .filter((t) => !EXCLUDE.some((re) => re.test(t.id)) && !CURATED.has(t.id) && t.numberOfBooks > 0)
  .map((t) => {
    const english = (t.englishName || "").trim();
    const name = (t.name || english).trim();
    const short = (t.shortName || "").trim();
    return {
      id: t.id,
      n: name,
      ...(english && english !== name ? { e: english } : {}),
      s: short && !generic.has(short.toUpperCase()) && short.length <= 8 ? short : null,
      l: t.languageEnglishName || t.language,
      ...(t.languageName && t.languageName !== t.languageEnglishName ? { ln: t.languageName } : {}),
      c: t.language,
      b: t.numberOfBooks,
      ...(t.textDirection === "rtl" ? { d: "rtl" } : {}),
      u: t.licenseUrl || t.website || null,
    };
  })
  .sort((a, b) => a.l.localeCompare(b.l) || b.b - a.b || a.n.localeCompare(b.n));

writeFileSync(new URL("../src/data/bibleCatalog.json", import.meta.url), JSON.stringify(out));
console.log(`${out.length} translations in ${new Set(out.map((t) => t.c)).size} languages`);
