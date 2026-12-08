# Internal quality scorecard

December 2026, after the digital-ministry release. **Assessor:** the build team (self-assessment). Scores are out of 10, each backed by evidence that can be checked. Where something can only be judged by real users, the score is capped and marked. No user testing has been done yet (see `EMOTIONAL_DESIGN.md` §7).

**Scale:**
- **9–10:** competitive for top international awards (for example Awwwards Site of the Day).
- **7–8:** strong professional work with clear strengths; honourable-mention territory.
- **5–6:** competent; noticeable gaps.
- **Below 5:** below a professional standard.

| Criterion | Score | Evidence | What holds it back | What would raise it |
|---|---|---|---|---|
| **Visual design** | 7.5 | One coherent editorial system (Newsreader and Instrument Sans; plum, ochre and ivory from the crest and robes; arch motif); every page individually composed; measured AA/AAA contrast | Photography is mostly 414px Facebook exports; no original commissioned imagery; no video | A half-day professional shoot (worship, people, building, Ikorodu context); short ambient video for the hero |
| **Usability** | 8 | Service times on the first screen; "Start here" paths; Lagos-time "next gathering" and "Live now"; one-box search with reference parsing; keyboard support throughout; scripted end-to-end task tests pass | No usability testing with real visitors; older-visitor needs untested | Run the §7 test plan; fix what it finds |
| **Creativity / originality** | 6.5 | 3D crest intro; window-blind image reveals; W.M.I.T.E. told on scroll; seasonal themes tied to the Christian year; Bible typeset like a printed psalter | Overall structure is still a well-executed editorial site, not a new interaction paradigm; few "only this church could have this" moments beyond the crest and the church's own words | Commissioned photo essay of a Sunday at New Birth; an audio layer (choir, testimony) used sparingly; storytelling pages built from real members' stories |
| **Content and storytelling** | 6.5 | Church's own voice and language preserved; copy rewritten to be concrete and true; NKJV quotations verified; nothing fabricated | No testimonies; sermon metadata missing (only service name and date); no devotionals; history is "decades ago" | The content list in `EMOTIONAL_DESIGN.md` §6 and `PLATFORM_ARCHITECTURE.md` §5 |
| **Innovation and features** | 7.5 | A Bible reader that works offline after one read, with private on-device study, backup and restore, side-by-side comparison, plans with milestones and calendar reminders; Lagos-time live awareness for diaspora; automatic Easter dating; installable app | No accounts, prayer wall or online giving yet; these need church decisions and infrastructure, and are designed but not built | Phase 2 per `PLATFORM_ARCHITECTURE.md` §4 |
| **Technical implementation** | 8 | Route-level code splitting; Bible code kept out of the main bundle; service worker with precache, network-first pages and stale-while-revalidate chapters; error boundary; 33 unit tests; headless end-to-end tests including true offline; no secrets in frontend | Client-side rendering only, so no build-time prerendering; no CI pipeline running the tests | Prerender public pages; GitHub Action running `npm test`, lint and a Lighthouse budget on every push |
| **Performance** | 7.5 | Lighthouse desktop 97–100. Mobile 90–95 on editorial pages, **84 on Bible pages** (chapter text is fetched from the Bible API after the app loads; repeat visits come from the service worker cache). CLS 0. Images AVIF with WebP fallback: first-visit images 98 KB mobile / 171 KB desktop. Fonts self-hosted and preloaded | Mobile LCP about 3s on editorial pages and about 4.2s on Bible pages under slow-4G simulation; 150 KB of fonts | Prerendering; subsetting fonts; preloading the current chapter request in parallel with the app code |
| **Accessibility** | 8 (capped) | Lighthouse a11y 100 on every page tested; semantic landmarks; real tables; native `<dialog>`s; aria-pressed / -live / -expanded; skip link; visible focus; 44px targets; reduced motion respected everywhere | Automated checks only; **not yet tested with screen-reader or magnifier users** (cap) | Assistive-technology sessions; manual WCAG 2.2 audit |
| **Motion and interaction** | 7.5 | Purposeful, eased motion: crest intro (once per session, skippable), image reveals, hover states, toasts, dialogs rising in; all gated on reduced motion | Some seasonal effects (confetti) are untested for taste with older members | Test with the congregation; dial back if needed |
| **Coherence** | 8 | Same tokens, type and patterns across 20+ routes, including the Bible section and seasonal themes | The Bible section's tool UI is necessarily denser than the editorial pages | — |

**Overall: 7.5 / 10.** This is strong, professional, coherent work with genuine usefulness: the Bible, live awareness and offline reading. It is **not yet** at international-award level. The honest blockers aren't code:
1. **Original photography and video.** The biggest single visual lift.
2. **Real stories and sermon content.** These drive emotional impact and depth.
3. **Evidence from real users.** Required before claiming "emotionally unforgettable".

## How each score can be checked
- Lighthouse JSON reports: regenerate with `npx lighthouse` against `npm run preview`. Figures are in `QA_REPORT.md`.
- Unit tests: `npm test` (33 tests).
- Contrast table: `DESIGN_SYSTEM.md`.
- Feature inventory and decisions: `PLATFORM_ARCHITECTURE.md`.
- Copy and voice rules: `BRAND_VOICE.md`.
