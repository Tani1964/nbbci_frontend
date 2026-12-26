# Digital ministry platform: architecture, decisions and roadmap

December 2026. Covers the Bible, plans, live services, events, search and offline support that are **built and working now**, and the plan for features that need infrastructure or decisions from the church.

---

## 1. The architecture we started from

| | |
|---|---|
| Frontend | React 18 single-page app, Vite, Tailwind; code-split by route |
| Hosting | Netlify (static files, SPA redirect, security and cache headers) |
| Server / database | **None** |
| Forms | Formspree: contact, prayer and counselling messages go to the church by email |
| Content | Data files in `src/data/` (programme, ministries, media, seasons), edited in code |

**Principle:** build everything that can be done *reliably and safely* in this architecture now. For the rest, design the infrastructure properly and list exactly what the church must decide or provide. No feature on the site pretends to work.

---

## 2. Built now (Phase 1)

| Feature | Where | How it works | Data / privacy |
|---|---|---|---|
| **Bible reader** | `/bible/read/:book/:chapter` | AO Lab Free Use Bible API (no key, CORS-open, CDN-cached). Headings, poetry, words of Jesus (optional red letter), footnotes. Book and chapter picker with OT/NT tabs; previous and next chapter (also ← →); deep links to a verse (`?v=16`) | Public text only |
| **Translations** | reader toolbar | BSB (default) and 13 more, grouped as Modern English (WEB, MSB, FBV, BBE, LSV), Classic English (KJV, ASV, Geneva 1599, YLT, Darby) and Nigerian languages (Yorùbá, Igbo, Hausa). All public domain or CC BY-SA 4.0, so they can be compared and cached offline; CC texts carry their required credit under each chapter. Yorùbá, Igbo and Hausa text uses Noto Serif, which positions stacked tone marks. **Library:** "All translations…" lists every other openly licensed text on the Free Use Bible API (~1,500, 1,100+ languages; Wordproject, LEB and NET excluded for their terms) from a generated catalog that loads only when opened; picks are remembered in settings, right-to-left scripts get `dir=rtl`, and each is credited with its licence link. **Copyrighted** versions (NIV, NKJV, GNT, AMP + 21 more) link out to BibleGateway | Copyrighted versions (NKJV, NIV…) deliberately *not* redistributed |
| **Side-by-side comparison** | Reading settings → Compare with | Verse-aligned two-column view | — |
| **Audio Bible** | reader toolbar (headphones), "Listen to this chapter" | **Recordings** for the BSB: three narrators, public domain (berean.bible terms), from the chapter's `thisChapterAudioLinks` on the Free Use Bible API; Wordproject recordings are excluded for their terms. `<audio preload="none">`, so nothing downloads until play (~4–7 MB a chapter); ±15 s, seek, speed 0.75–2×, lock-screen controls (Media Session). **Device voice** for every other translation: Web Speech API, one utterance per verse, current verse highlighted and scrolled into view; if no voice matches the language, the player says so and offers the BSB. **Keep going** continues into the next chapter: the reader remounts on each chapter (pages are keyed by path), so open/playing state is held in `src/lib/listenSession.js` and resumes only within 15 s of a chapter change. The player publishes its height as `--listen-h` so the verse action bar sits above it | Audio streams from the API's CDN; not cached for offline. No data sent beyond the file request. Device-voice quality and language coverage depend on the visitor's device |
| **Search** | `/bible/search`, toolbar jump box | References ("1 cor 13:4-7", "jn3:16", "II Kings 2") parsed locally and opened directly. Autocomplete for books, chapters, verses (with previews), topics and recent searches. Keywords and phrases via Bible SuperSearch (WEB, KJV, ASV, Geneva, Hausa), scoped to a testament, section or book, with all-words / exact-phrase / any-word matching and per-book result filters. Yorùbá and Igbo can't be searched yet; searches fall back to English with a note. Results highlight the terms; an empty result suggests another translation | Queries go to SuperSearch; no personal data |
| **Personal study** | verse action bar; `/bible/saved` | Highlights (4 colours), bookmarks, notes, collections, copy with reference, share (Web Share or copy link), reading history | **Stored only in the visitor's browser** (localStorage). Never sent to the church. Backup and restore as a JSON file |
| **Reading experience** | Reading settings | Text size, Paper / Sepia / Night page, focus mode (hides all site chrome), keyboard navigation | — |
| **Verse of the day** | `/bible`, homepage | Same verse for everyone each day, from 42 well-known references; fetched in the visitor's chosen translation; share and "Read the chapter" | — |
| **Reading plans** | `/bible/plans` | Gospels (30 days), New Testament (90), Psalms & Proverbs (31), whole Bible (365), "Hope in hard seasons" (14, editorial). Day ticking, % progress, streak, 25/50/75/100% milestones, "Up next" | Progress stored on device. Reminders are a calendar file (.ics); the visitor's calendar sends them |
| **Live services** | `/live`, header "Live now" | Lagos-time schedule logic: the YouTube live embed when streaming, otherwise a countdown in Lagos and local time; reminders for both weekly streams (.ics, 10-minute alert); recent recordings | — |
| **Events calendar** | `/events` | List and month grid; past items hide themselves; "Add to calendar" per item that states only what the bulletin states | — |
| **Site-wide search** | header search button, "/" or Ctrl/⌘+K | One box over pages, ministries and teams, gatherings, programme, recordings and leaders, plus Bible references and "Search the Bible for …" | Runs entirely in the browser |
| **Offline and installable** | site-wide, `/app` | **Get the app:** `/app` page, footer and menu links, and a dismissible prompt for returning phone visitors (second visit on; quiet for 60 days once closed; never in the Bible reader, staff or account pages, or once installed). One-tap install where the browser offers it (`beforeinstallprompt`: Chrome, Edge, Samsung Internet); step-by-step Share → Add to Home Screen for iPhone and iPad (`src/lib/install.js`, `src/components/InstallApp.jsx`). Web app manifest with `id`, maskable icon, install-dialog screenshots and shortcuts (Bible, live, events, prayer). Service worker: network-first pages with an offline shell; every page's code precached; Bible chapters stale-while-revalidate (stable cache, kept across updates); "Save this book for offline". Error boundary for anything not yet saved | Only public files are cached; forms always use the network |
| **Plan a visit** | `/visit` | Add Sundays to calendar (.ics, Africa/Lagos); time-zone note; dress code ("Come as you are") | — |

**Testing:**
- 33 unit tests (`npm test`) cover reference parsing, the canon, plans, schedule and live logic, calendar files and seasons.
- Headless-browser end-to-end tests cover each Bible flow, search, live states (with a frozen clock), and true offline (page *and* service worker network cut).
- A responsive and console sweep runs across every route at 1440, 768, 390 and 320px.

Results are in `QA_REPORT.md`.

---

## 3. Major decisions

Each decision is set out against the five questions in the brief: problem, target behaviour, evidence or principle, why it beats the conventional alternative, and how to evaluate it.

### 3.1 AO Lab for reading, Bible SuperSearch for search; not API.Bible
1. **Problem:** a Bible reader that is free to run, reliable, and legal to display, compare and cache.
2. **Target:** daily reading without friction, including offline and on costly mobile data.
3. **Evidence:** both APIs were probed directly (Dec 2026):
   - **AO Lab:** `access-control-allow-origin: *`, `cache-control: max-age=86400`, CloudFront CDN; 66-book open translations; structured headings, poetry, words of Jesus and footnotes.
   - **SuperSearch:** CORS-open; 60 requests a minute; returns about 1 KB per result rather than a 7 MB download.
   - **API.Bible:** requires a secret key (so a server proxy) and carries per-translation display restrictions.
4. **Why better:** no secret to protect, no server to run, and no licensing exposure. A client-side full-text index would cost visitors 6–7 MB of data per translation.
5. **Evaluate:** error-rate logging (Phase 2 analytics), uptime checks on both endpoints, and user task "find a verse by keyword".

### 3.2 Personal study on the device, not member accounts (for now)
1. **Problem:** people want highlights, notes, plans and history to persist.
2. **Target:** start studying in seconds, with no sign-up wall.
3. **Evidence:** each extra field and step in a sign-up adds friction (cognitive load, Sweller 1988). Accounts create a store of personal and religious data that is *sensitive personal data* under Nigeria's Data Protection Act 2023 (religious beliefs; health often appears in prayer). That brings obligations around explicit consent and safeguards.
4. **Why better:** most of the value with none of the risk. Data is portable through backup and restore, and the church holds no sensitive data it doesn't need.
5. **Evaluate:** usage of saved features; requests for sync across devices. If sync demand is real, add Phase 2 accounts with sync.

### 3.3 No public prayer wall yet
1. **Problem:** a community prayer wall can foster belonging, but it publishes people's most vulnerable moments.
2. **Target:** people feel safe asking for prayer.
3. **Evidence:**
   - NDPA 2023 classes religious beliefs (and health) as sensitive. Processing generally requires explicit, specific consent, or another listed ground with safeguards.
   - A wall needs moderation before anything is published.
   - Moderation and retention need named people and a policy.
4. **Why better:** the current private prayer form (no name required) meets the core need now. A wall built without moderation, consent and retention policies could harm the people it is meant to serve.
5. **Evaluate:** see Phase 2 design (§4.2). Pilot with a small moderated group before going public.

### 3.4 Giving: Paystack Payment Pages first, custom integration later
1. **Problem:** online giving that is secure and fits Nigeria (cards, bank transfer, USSD).
2. **Target:** giving that is trusted and easy, with no card data touching the church's site.
3. **Evidence:** Paystack Payment Pages support one-time and recurring payments, and customer-entered amounts suit gifts. A third-party guide cites Nigerian fee caps (confirm on paystack.com/pricing).
4. **Why better than a custom checkout now:** zero code, PCI scope stays with Paystack, and the church controls everything from its dashboard. A custom inline checkout needs server-side webhook verification (§4.3) and adds little until volumes justify it.
5. **Evaluate:** gift completion rate, support questions, and reconciliation effort.

### 3.5 Reminders through calendar files, not push notifications
Push notifications need a server, notification keys, consent handling and an unsubscribe system. A calendar file uses the visitor's own calendar, works on every phone, needs no data from them, and can be removed by them at any time. This is reconsidered in Phase 3 if accounts exist.

### 3.6 No chronological plan or devotionals were invented
- **Chronological plan:** needs a scholarly ordering dataset, which is a licensing and accuracy question.
- **Devotionals:** need real writing by the church's leadership.

Both are content gaps the church should fill (§6), not things to fabricate.

---

## 4. Phase 2: built (December 2026), waiting for the church's Supabase project

**Built:**
- the prayer wall (consented, moderated, "I'm praying" counted once per device)
- private requests with optional pastoral follow-up
- event RSVPs and first-visit registration
- member accounts by emailed link, with Bible-study sync across devices
- the staff dashboard (`/staff`): moderation, follow-up, registrations with CSV export, team roles, audit log

**Verified:** 42 database security tests (pgTAP) and a full browser end-to-end run against a local Supabase.

**Still needed:** the church's own project and keys. Setup steps are in `SUPABASE_SETUP.md`. Online giving (§4.3) is still pending a Paystack account.

The original design notes follow.

## 4a. Original Phase 2 and 3 design

### 4.1 Recommended stack
| Need | Recommendation | Why |
|---|---|---|
| Content management (sermons, events, programme, ministries, devotionals, plans) | **Decap CMS** (open source, git-based), with the GitHub backend or Netlify Identity | Content stays as files in the repo, matching today's `src/data/` model; no database for public content; full history and rollback. Netlify reversed its Identity deprecation in Feb 2026, so it is a supported option again |
| Accounts, prayer wall, registrations | **Supabase** (Postgres + Auth + Row-Level Security) or Netlify Functions + a managed Postgres | Row-level security enforces "only you see your data" and "only moderators see the queue" in the database itself |
| Giving | **Paystack Payment Pages**, later Paystack inline checkout with a verifying webhook (Netlify Function) | No card data on church servers |
| Analytics | Privacy-respecting, cookieless analytics (e.g. Plausible or Netlify Analytics) | Engagement figures without tracking individuals |

### 4.2 Prayer wall (sketch)
```sql
-- Supabase / Postgres
create table prayer_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  body text not null check (char_length(body) <= 2000),
  display_name text,                   -- optional; first name only advised
  visibility text not null check (visibility in ('private','wall')) default 'private',
  consent_publish boolean not null default false,  -- explicit, separate tick-box
  wants_followup boolean not null default false,
  contact text,                        -- only if wants_followup
  status text not null default 'pending' check (status in ('pending','approved','rejected','archived')),
  praying_count int not null default 0,
  delete_after timestamptz not null default now() + interval '90 days'  -- retention policy
);
alter table prayer_requests enable row level security;
-- Public sees only approved wall posts, and never contact details:
create view public_wall as
  select id, created_at, body, display_name, praying_count from prayer_requests
  where visibility = 'wall' and consent_publish and status = 'approved';
-- Moderators (role claim) can read and update; nobody else can read private rows.
create table audit_log (id bigserial primary key, at timestamptz default now(), actor uuid, action text, target uuid);
```

**Rules:**
- **Consent:** publishing requires an explicit, separate consent tick.
- **Private by default:** private requests are never shown on any public surface.
- **Moderation:** a request is only published after moderator approval.
- **Retention:** requests are deleted automatically after the retention period.
- **Audit:** every moderation action is written to `audit_log`.
- **"I'm praying":** this counter is rate-limited per device.

### 4.3 Giving confirmation (sketch)
Paystack inline checkout, then a Netlify Function verifies the transaction with Paystack's API using a **server-side secret key**, then the site shows the confirmation. The function also receives webhooks, verifying the signature header, for recurring gifts. No card data and no secret keys ever reach the browser.

### 4.4 Roles
| Role | Can |
|---|---|
| Editor | Publish sermons, events, programme, devotionals, ministry pages (Decap CMS) |
| Moderator | Approve or reject prayer-wall posts; see follow-up requests |
| Admin | Manage roles; view analytics; export registrations |

All moderation and admin actions are logged.

---

## 5. What the church needs to decide or provide

| Feature | Decision or credential needed |
|---|---|
| Content management | Who edits; a GitHub account (or Netlify Identity) for each editor |
| Online giving | A Paystack business account in the church's name (CAC documents); which giving categories (tithe, offering, projects); whether recurring giving is wanted |
| Prayer wall | Whether to have one at all; named moderators; retention period; wording of consent; how follow-up requests are handled |
| Event registration | Which events need registration; what information is truly needed; who receives it |
| Member accounts | Whether cross-device sync is wanted enough to justify holding personal data |
| Sermon library depth | Sermon titles, speakers, series and scripture for recordings (today the YouTube titles give only service name and date) |
| Devotionals | Who writes them, how often |
| Data protection | A named person responsible for data protection; a privacy notice (needed before any account or wall launches) |

---

## 6. Content gaps that limit the platform today
- **Sermon metadata** (preacher, topic, scripture, series) for the media library's filters.
- **Devotionals or reflections** to accompany the verse of the day and plans.
- **Review of the editorial "Hope in hard seasons" plan** by church leadership.
- **A chronological reading plan** if wanted, sourced from a licensed dataset.

## Sources
- AO Lab Free Use Bible API: https://bible.helloao.org/ (probed directly)
- Bible SuperSearch API: https://api.biblesupersearch.com/ (probed directly)
- API.Bible documentation: https://docs.api.bible/
- Netlify Identity status (Feb 2026 reversal): https://answers.netlify.com/t/netlify-identity-is-staying-feb-2026-reversal-what-changed-whos-affected-and-how-to-proceed/162733
- Decap CMS backends: https://decapcms.org/docs/backends-overview/
- Paystack Payment Pages: https://support.paystack.com/hc/en-us/articles/360009881560
- Supabase pricing: https://supabase.com/docs/pricing
- Nigeria Data Protection Act 2023 overview (FPF): https://fpf.org/blog/nigerias-new-data-protection-act-explained/
