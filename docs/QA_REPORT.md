# QA report: responsive, accessibility, performance

Tested 26 November 2026 against the **production build** (`vite build` + `vite preview`). Headless Chrome was driven over the DevTools protocol (scripts are kept out of the repo). The Claude Chrome extension was not connected, so every check below ran through headless Chrome. Nothing here is estimated: each line was run.

## 1. Responsive

**Method:** each route loaded at each width, scrolled top to bottom, then checked automatically for:
- horizontal overflow (`scrollWidth > clientWidth`, plus any element extending past the viewport and not inside a clipping container)
- broken images
- console errors and warnings
- the `<h1>` count

| Widths | Routes | Result |
|---|---|---|
| 1440 · 820 · 390 · 320 | `/`, `/about-us`, `/ministries`, `/events`, `/media`, `/visit`, `/give`, `/prayer`, `/link` | **36 of 36 clean.** No overflow, no broken images, no console errors, exactly one `h1` per page. |
| 1440 · 768 · 375 · 320 | same, light mode | clean after one fix (below) |
| 1440 · 390 | `/`, `/about-us`, `/give`, dark mode | clean |

**Issues found and fixed during QA**

| Issue | Fix |
|---|---|
| Give page overflowed at 320px; the 48px account numbers were too wide | Fluid number size (32 → 48px) and tighter card padding on small screens |
| Two button styles (`btn-outline`, `btn-outline-light`) were never generated, because a dynamic class name was invisible to Tailwind's scanner | Explicit variant map in `ButtonLink` |
| Email addresses broke mid-word (`break-all`) | `overflow-wrap: anywhere` |
| **Image reveal left images blank for real visitors.** A `clip-path` reveal made images count as invisible, so lazy loading and the scroll observer never fired. The screenshot harness masked it by forcing the revealed state. | Reveal rebuilt as a retracting cover layer; harness changed to scroll like a real visitor without forcing anything |
| React warning for `fetchPriority` (React 18 only forwards lowercase) | Lowercase attribute |
| Faces marquee: portraits outside the strip's visible window had not loaded when they scrolled in | Eager, low-priority loading (13 small files) |
| Visit page had no photograph on mobile | Image shown on mobile as a 16:10 crop; arch frame on desktop |

**Real-visitor scroll test.** Every route at 1440 and 390 was scrolled in 500px steps, then checked that every `[data-reveal]` element revealed and every `<img>` in `main` loaded. Nothing was forced.

Screenshots at desktop (1440), tablet (820) and mobile (390): [`docs/screenshots/`](screenshots/). The intro sequence is in `cinematic-intro-sequence.jpg`.

*Note on the screenshots:* they are full-page captures, which do not scroll the way a visitor does. In `media-desktop.jpg` one gallery tile appears as a plain placeholder for that reason. The real-visitor scroll test (below) confirmed that every gallery image loads and displays.

## 2. Interaction tests (scripted, headless Chrome)

| Test | Result |
|---|---|
| First Tab lands on "Skip to content" | pass |
| Mobile menu opens; `aria-expanded=true`; body scroll locked; focus moves to first link ("Home") | pass (focus fixed during QA) |
| Escape closes menu and returns focus to the menu button | pass |
| Navigating from the mobile menu closes it and updates the page title | pass |
| Theme toggle switches `html.dark` and persists in `localStorage` | pass |
| Media: 14 recordings, "Midweek" filter shows 2, search "health" shows 3, nonsense search shows empty state, "Clear filters" restores | pass |
| Media: playing a recording loads `youtube-nocookie` embed and writes `?v=` to URL; `/media?v=ID` deep link opens that recording; "Play newest uploads" loads channel uploads playlist | pass |
| Give: "Copy number" with a real mouse click puts `0023417883` on the clipboard | pass. A fallback message shows if the clipboard is refused. |
| Contact form: empty submit blocked by native validation; all labels bound to inputs | pass. **Forms were not submitted**, since that would email the church. |
| Events: past September items hidden; empty state shown; "Past programme" disclosure opens with 13 items | pass |
| `/resources` redirects to `/give`; `/about-us#pastor` scrolls the section into view below the fixed header | pass |
| Cinematic intro plays on first visit; second visit in the same session gets quiet mode | pass (filmstrip captured at 250/900/1500/2200 ms) |

## 3. Accessibility

- **Lighthouse accessibility:** 100 on every page tested (Home, About, Ministries, Events, Media, Visit, Give, Prayer; mobile and desktop).
- **Issues fixed to get there:** invalid `<dl>` children; the wordmark's `aria-label` not matching its visible text; a low-contrast animated loading label.
- **Colour contrast:** every token pair measured. The lowest is 6.5:1 (ochre on aubergine). See `DESIGN_SYSTEM.md`.
- **Structure:** semantic landmarks (`header`, `nav` ×n with labels, `main`, `footer`); one `h1` per page; sections labelled by their headings; the weekly schedule is a real `<table>` with caption and headers.
- **Keyboard and screen readers:**
  - visible focus ring everywhere (`:focus-visible`)
  - skip link
  - focus-trapped mobile dialog
  - `aria-pressed` filter chips
  - `aria-live` for the copy status, player title and result count
  - external links announce "opens in a new tab"
- **Touch targets:** buttons ≥ 44–48px. Footer and contact links padded to ≥ 24px (WCAG 2.2 AA target size). Inline links within sentences are exempt.
- **Motion:** all animation is gated on `prefers-reduced-motion: no-preference`. Content is visible without JavaScript-driven motion.

## 4. Performance (Lighthouse 12, simulated throttling)

| Page | Mobile perf | Desktop perf | A11y | Best practices | SEO | CLS |
|---|---|---|---|---|---|---|
| Home (with 3D crest intro) | 93 | 100 | 100 | 100 | 100 | 0.011 |
| About | 94 | 99 | 100 | 100 | 100 | 0 |
| Ministries | 94 | 100 | 100 | 100 | 100 | 0.003 |
| Events | 93 | 100 | 100 | 100 | 100 | ≤0.03 |
| Media | 94 | 100 | 100 | 100 | 100 | 0 |
| Visit | 93 | 99 | 100 | 100 | 100 | 0 |
| Give | 94 | 99 | 100 | 100 | 100 | 0 |
| Prayer | 92 | 100 | 100 | 100 | 100 | ≤0.03 |

Home, Media and Ministries were re-measured after the AVIF compression and the 3D crest intro were added. Events and Prayer figures are from the run before it.

**What moved the numbers**
- Removed Chakra UI, Emotion, framer-motion, react-slick and react-intersection-observer.
- Interior pages are code-split; the Formspree code (8 KB gzipped) loads only on Visit and Prayer.
- Images went from 22 MB of PNG/JPEG to about 2 MB of responsive WebP; the hero is preloaded with `srcset`.
- Fonts are self-hosted at stable URLs and preloaded, which took CLS from 0.2 to 0.
- The radio and Facebook widgets load on request. The radio page set ad cookies, which had cost 22 Best Practices points.

**Remaining limit:** mobile LCP is about 3–3.5s under Lighthouse's slow-4G simulation, because the page is rendered client-side, so text paints after the 76 KB (gzip) JS bundle runs. The next step would be build-time prerendering (for example `vite-plugin-ssr`/`vike` or `react-snap`). That is a larger architectural change and was left for the church to decide.

### Page weight (first homepage visit, cache disabled, measured over DevTools protocol)

| | Before compression | After |
|---|---|---|
| Mobile (390px @3x): total | 751 KB | **342 KB** |
| Mobile: images | 507 KB | **98 KB** |
| Desktop (1440px @2x): total | 1,254 KB | **410 KB** |
| Desktop: images | 1,017 KB | **171 KB** |

What changed:
- AVIF with WebP fallback, re-encoded from the originals.
- Right-sized widths.
- The faces strip only downloads when the visitor is within 800px of it.
- The below-fold photo dropped from a 314 KB 1152px file to an 88 KB 800px AVIF.
- Palette PNG icons.
- No italic-font preload.

Fonts (150 KB) are now the largest item.

## 5. SEO

- Per-route `<title>`, meta description, Open Graph tags and canonical URL.
- `og:image` (1200×630) from the church's own photograph.
- `schema.org/Church` JSON-LD with address, phone, socials and the weekly Sunday service schedule.
- `robots.txt` and `sitemap.xml`.
- A `<noscript>` fallback with service time and phone number.
- The canonical domain is set to `https://www.nbbcil.org` (printed on church flyers). **Confirm this before deploy.**


---

## 6. Digital ministry release (December 2026)

**Unit tests:** `npm test` runs 33 Vitest tests, all passing. They cover the canon (66 books, 1,189 chapters), reference parsing (abbreviations, ranges, Roman numerals, rejecting impossible or ambiguous input), chapter navigation across books, chapter normalisation, reading plans (every chapter exactly once, progress, streaks, milestones), the daily verse, Lagos-time live and next-gathering logic, countdowns, calendar files (escaping; only what the bulletin states), Easter dates and season switching.

**End-to-end tests (headless Chrome, scripted):**

| Flow | Result |
|---|---|
| Psalm 23: headings and poetry typeset with hanging verse numbers; footnotes attached to lines | pass (after fixing numbers and markers on their own lines) |
| Select a verse, then highlight, bookmark, note and collection; persists across reload; shown in My Bible | pass |
| Sepia theme; KJV side-by-side comparison; ArrowRight goes to the next chapter; `?v=16` scrolls to and flashes the verse; words of Jesus marked | pass |
| Search "love one another" (20 results, terms highlighted); "heavy laden" in the WEB shows the empty state suggesting other translations; "1 cor 13" offers a jump | pass (after treating SuperSearch's HTTP 400 "no results" as empty, not an error) |
| Plan: start, tick day 1; progress and "Up next" update | pass |
| Live: frozen clock at Sunday 10:00 Lagos shows "Worship Service is live." with the live embed; otherwise a countdown ("Starts in 1 day, 4 hours") with Lagos and local time | pass |
| Site search: Ctrl/⌘+K opens with focus; "choir" finds the rehearsal; "rom 8:28" + Enter opens Romans 8 at verse 28 | pass |
| **True offline** (page *and* service worker network cut): pages never visited open; a previously read chapter opens; an unread chapter shows a clear offline message | pass (after adding the precache manifest and an error boundary; the first test was invalid because only the page was offline) |

**Responsive sweep:** 17 routes (including all Bible and Live pages) at 1440, 768, 390 and 320px. **68 of 68 clean:** no overflow, one `h1` each, no console errors. One issue was found visually and fixed: on phones, the Live page's countdown was clipped by the 16:9 panel.

**Lighthouse (simulated):**

| Page | Mobile perf | Desktop perf | A11y | Best practices | SEO |
|---|---|---|---|---|---|
| Bible home | 84 | 97 | 100 | 100 | 100 |
| Reader (John 3) | 84 | 97 | 100* | 100 | 100 |
| Live | – | – | 100* | 100 | – |

\* After fixes. The reader first scored 97: each verse's screen-reader label didn't match its visible text, and the footnote markers were under 24px. Both were fixed, and the result re-measured at 100 for the reader, Psalm 23 and Live (desktop preset).

**Known limits:** Bible pages on mobile score 84 (LCP about 4.2s in simulation) because chapter text is fetched after the app code loads. The fix is prerendering, or starting the chapter request in parallel; see `SCORECARD.md`.


---

## 7. Community features (Supabase), December 2026

**Database security tests:** 42 pgTAP tests, all passing (`npx supabase test db`), against a local Supabase (Postgres 17). They act as real `anon` and `authenticated` roles with JWT subjects for a visitor, two members, a moderator and an admin, and cover:
- **Prayer requests:**
  - forced defaults: pending status, zero count, 90-day retention, ownership
  - wall posts rejected without consent
  - visitors can't read anything back; members can't see others' requests or moderate
  - moderators can approve but can't edit someone's words
  - the public view exposes no contact column
  - "I'm praying" counts once per device, and private requests can't be reached through it
- **Audit log:** approvals are audited with the actor; only admins can read the log.
- **Registrations:**
  - consent and contact are required, and status is forced to `new`
  - visitors can't read them; members see only their own; staff see all
  - staff can change status only, not personal details
- **Study sync:** a member's study data is isolated from everyone else's.
- **Roles:** members can't promote themselves; only admins can change roles; the last admin can't demote themselves.
- **Account deletion:** removes the member's data.

**Browser end-to-end** (two separate browsers: a visitor and a staff member):

| Step | Result |
|---|---|
| Visitor: wall request without consent shows a clear message; nothing is saved | pass |
| Visitor: wall request with consent and private request with follow-up; confirmation copy matches the choice | pass |
| Public wall is empty before moderation | pass |
| Visitor: RSVP for Christmas Carol (party of 3) | pass |
| Staff: sign-in by emailed link (read from the local test inbox), redirected to /account, signed in | pass |
| Dashboard counts (1 wall, 1 private, 1 follow-up, 1 registration); Publish; "Prayed for"; follow-up contact visible to staff | pass |
| Registrations "1 registrations · 3 people expected"; Team list; audit log entries for approve and answer | pass |
| Visitor sees the approved post; "I'm praying" changes to "You prayed" and the count increments | pass (verified in a fresh browser; the first scripted attempt was a test bug) |
| Private request never appears publicly | pass |
| Member highlight syncs to `study_data` | pass |
| Console errors | none |

**Unit tests:** 37, including 4 for the study-merge logic (no data lost from either side; predictable conflict rules).

**Layout:** /prayer, /account, /staff, /visit and /events at 1440, 390 and 320px: no overflow, one `h1`, no console errors.

**Inert without keys:** a production build without Supabase variables shows the email prayer form, no wall, no RSVP and no sign-in link, makes no Supabase requests, and embeds no local URLs.
