# New Birth Baptist Church, Ikorodu: website

React 18 + Vite + Tailwind CSS. Deployed on Netlify (`netlify.toml`).

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run lint
npm test         # unit tests (Vitest)
npx supabase test db   # database security tests (needs `npx supabase start`)
```

## Where things live

| Path | What |
|---|---|
| `src/data/church.js` | **All church facts**: address, phones, weekly schedule, the monthly programme, leadership, bank accounts, form IDs. Edit here, not in components. |
| `src/data/ministries.js` | Ministry families and teams |
| `src/data/media.js` | Service recordings list (YouTube IDs) and photo gallery |
| `src/pages/` | One file per route |
| `src/components/` | Header, footer, shared UI, page sections, forms |
| `public/assets/church/` | Optimised WebP photography. Sources and permissions: `public/assets/IMAGE_SOURCES.md` |
| `public/fonts/` | Self-hosted Newsreader and Instrument Sans (preloaded in `index.html`) |
| `docs/` | Research report, design system, QA report, screenshots |

## Routes

`/` · `/about-us` · `/ministries` · `/events` · `/media` · `/live` · `/visit` · `/give` · `/prayer` · `/link`

Tech training centre: `/training` (`?course=graphic-design` preselects a course); registrations appear in Staff → Registrations.

**Editing content:** staff (moderators and admins) edit events, the month's programme theme, training courses and the centre's details at `/staff` → **Events** and **Training centre**. These live in Supabase (`events`, `courses`, `site_content`); every change is audited. Public pages read them with one plain request each (no Supabase library for visitors), cache the last copy on the device, and fall back to the built-in copies in `src/data/church.js` (`programme`) and `src/data/training.js` if the database is unreachable or not configured (`src/lib/content.js`).

Bible: `/bible` (today) · `/bible/read/:book/:chapter` (reader; `?v=16` jumps to a verse, `?t=eng_kjv` or `?t=yor_bib` overrides the translation) · `/bible/search?q=` · `/bible/plans` · `/bible/plans/:id` · `/bible/saved`

Redirects: `/home` shows the homepage; `/resources` (old giving page) goes to `/give`; `/about` goes to `/about-us`; `/contact` goes to `/visit#contact`.

## Monthly upkeep

1. **Programme:** replace `programme.label` and `programme.items` in `src/data/church.js`. Past dates hide themselves.
2. **Recordings (optional):** add new YouTube IDs to `src/data/media.js`, and save a thumbnail as `public/assets/church/media/yt-{id}-640.webp`. The "Play newest uploads" button always shows the latest without any change.

## Integrations kept from the previous site

- Formspree forms (contact `xpwzpljq`, counselling `xvgokqba`, prayer `myzyepdq`)
- NBBCI Radio embed, SociableKit Facebook widgets, YouTube, social links

## Seasonal themes

The site dresses itself for church seasons automatically, every year (`src/data/seasons.js`):

| Season | Dates | Look |
|---|---|---|
| Christmas | 1–27 December | Santa hat on the crest, Christmas lights, starlight, Star of Bethlehem, red/green/gold confetti |
| New Year | 28 December – 7 January | Gold fireworks, starburst, champagne confetti, "Crossing over into {next year}" |
| Easter | Palm Sunday – Easter Monday (computed each year) | Dawn light rays, sunrise cross, lily-petal confetti, "He is risen" |

- **Preview any season** on any date: add `?season=christmas`, `?season=newyear` or `?season=easter` to a URL; `?season=none` turns seasons off.
- **Feature a service** in a season's homepage section: add `season: "christmas"` (or an array such as `["christmas", "newyear"]`) to the item in `programme` in `src/data/church.js`.
- **Change dates, wording or scripture** in `src/data/seasons.js`.
- Decorations are SVG/CSS only (no extra downloads); motion is off for visitors who prefer reduced motion.

## Digital ministry features

- **Bible:** reader, search, side-by-side comparison, highlights, notes, bookmarks, collections, history, reading plans, verse of the day. Text comes from the [AO Lab Free Use Bible API](https://bible.helloao.org/) and search from [Bible SuperSearch](https://api.biblesupersearch.com/), both open and key-free. Only openly licensed translations are offered: 11 English (BSB, WEB, MSB, FBV, BBE, LSV, KJV, ASV, Geneva 1599, YLT, Darby) plus Yorùbá, Igbo and Hausa (Biblica open Bibles, CC BY-SA 4.0, credited in the reader). The list lives in `src/lib/bible.js`. **All translations…** in the reader opens a library of ~1,500 more openly licensed translations in 1,100+ languages (`src/data/bibleCatalog.json`, regenerated with `node scripts/build-bible-catalog.mjs`). Copyrighted versions (NIV, NKJV, GNT, AMP, ESV, NLT and 19 more) link to the same passage on BibleGateway.
  - **Audio Bible** (headphones button in the reader, `src/components/bible/ListenBar.jsx`): the BSB has recorded narration (three narrators, public domain per [berean.bible/terms.htm](https://berean.bible/terms.htm)), streamed from the Free Use Bible API only when play is pressed (about 5 MB a chapter; not cached offline). Every other translation is read verse by verse by the device's own voice (Web Speech API) with the current verse highlighted; if the device has no voice for that language, the player offers the BSB instead. Speed, narrator and "Keep going" (carry on into the next chapter) are saved in study settings; lock-screen controls use the Media Session API.
- **Personal data stays on the device:** study data lives in the visitor's browser (localStorage), with backup and restore. Nothing is sent to the church.
- **Live:** `/live` uses Lagos-time service logic (`src/lib/schedule.js`), the YouTube live embed during services, a countdown otherwise, and calendar reminders.
- **Offline and installable:** `public/sw.js` and `public/manifest.webmanifest`. The build writes `dist/precache.json` (see `vite.config.js`) so every page works offline after the first visit.
- **Search:** header search button, "/" or Ctrl/⌘+K.
- **What's next and what the church must decide:** `docs/PLATFORM_ARCHITECTURE.md`. Honest quality assessment: `docs/SCORECARD.md`.

## Community features (database)

The prayer wall, event registration and RSVPs, member accounts (Bible study sync) and the staff dashboard (`/staff`) use **Supabase**. They switch on only when these environment variables are set in Netlify:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...   # the public anon key; never the service_role key
```

Without them, the site behaves exactly as before. Schema, security rules and tests are in `supabase/`. **Setup steps for the church: `docs/SUPABASE_SETUP.md`.**
