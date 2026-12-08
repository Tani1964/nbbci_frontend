# Switching on the community features (Supabase)

The prayer wall, event registration, member accounts and the staff dashboard are built and tested. They stay hidden until the church connects its own Supabase project. Until then the site works exactly as before: the prayer form emails the church, and there is no wall, no RSVP and no sign-in.

**About 30 minutes.** Do it with whoever will look after the website.

---

## 1. Create the project (the church should own it)
1. Create an account at **supabase.com**, using a church email address rather than a personal one. Create an **organisation** named for the church.
2. **New project:**
   - Name: `nbbc-website`
   - Region: the one closest to Lagos that Supabase offers
   - Database password: long and random. **Store it in a password manager.** You won't need to share it with anyone.
3. **Plan:** free projects pause after a week without activity. For a live church site, choose the paid plan, after checking current pricing on supabase.com/pricing.

## 2. Create the tables and security rules
**Either** with the command line, from the project folder:
```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>   # from the project's URL
npx supabase db push                                  # applies supabase/migrations/*
```
**Or** in the Supabase dashboard → **SQL Editor**: paste and run, in this order:
1. `supabase/migrations/20261208120000_platform.sql`
2. `supabase/migrations/20261208120100_retention_schedule.sql`

## 3. Sign-in emails
Dashboard → **Authentication**:
- **URL Configuration:**
  - **Site URL:** `https://nbbcil.org`
  - **Redirect URLs:** `https://nbbcil.org/account` and `https://www.nbbcil.org/account`
- **Email provider:** enabled. Sign-in is by emailed link only, so no passwords.
- **SMTP:** Supabase's built-in email is only for testing and is heavily rate-limited. Before launch, connect an email service under **Authentication → Emails → SMTP settings**, sending from an address such as `noreply@nbbcil.org`.
- Optionally edit the **Magic Link** email template so it reads as coming from the church.

## 4. Connect the website
Netlify → the site → **Site configuration → Environment variables**. Add:

| Key | Value |
|---|---|
| `VITE_SUPABASE_URL` | Supabase → Project Settings → API → **Project URL** |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → **anon / public** key |

The anon key is designed to be public. The database's Row-Level Security decides what anyone can see or change. **Never** put the `service_role` key in Netlify, in the website, or in chat.

Then **Deploys → Trigger deploy**. The prayer wall, RSVP buttons, "Let us know you're coming" on Plan a visit, and "Member sign-in" in the footer will appear.

## 5. Appoint the first admin
1. The pastor or administrator signs in once at `https://nbbcil.org/account`.
2. In Supabase → **SQL Editor**, run (with their email):
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'their.email@example.com');
   ```
3. They now open **/staff**. From the **Team** tab they can make others moderators or admins once those people have signed in once. Every role change is recorded in the audit log.

| Role | Can |
|---|---|
| Moderator | Review prayer-wall posts, see private requests and follow-up contacts, manage registrations |
| Admin | Everything a moderator can, plus manage roles and read the audit log |

## 6. Before announcing the prayer wall
- [ ] **Moderators named,** and they agree to check the queue at least every day or two.
- [ ] **Privacy notice published:**
  - what is collected (prayer text, optional name and contact; registration details; email for accounts)
  - why it is collected
  - who sees it (moderators and admins)
  - how long it is kept (prayer requests 90 days, registrations 180 days, both deleted automatically)
  - how to ask for removal

  Prayer requests are sensitive personal data under Nigeria's Data Protection Act 2023.
- [ ] **A named person** responsible for data protection.
- [ ] **Consent wording** on the prayer form reviewed by church leadership.
- [ ] **Follow-up process agreed:** who contacts people who ask, and how quickly.

## How it's protected
- **Row-Level Security on every table:**
  - Visitors can submit, but can never read anything back.
  - The public sees only approved, consented wall posts, through a view with no contact details.
  - Members see only their own data.
- **Server-enforced values:** status, counters, ownership and deletion dates are forced by database triggers, so a browser can't fake them.
- **Audited:** moderation and role changes are written to an audit log that only admins can read.
- **Retention:** expired prayer requests and registrations are deleted nightly (pg_cron, 04:15 Lagos).
- **Members' rights:** members can delete their account and data themselves at `/account`.
- **Tested:** 42 automated database tests (`npx supabase test db`), plus a browser end-to-end run of every flow against a local Supabase.

## Local development
```bash
npx supabase start          # local Supabase in Docker (first run downloads images)
npx supabase test db        # run the 42 security tests
# .env.local (git-ignored):
#   VITE_SUPABASE_URL=http://127.0.0.1:54321
#   VITE_SUPABASE_ANON_KEY=<anon key from `npx supabase status`>
npm run dev                 # sign-in emails appear at http://127.0.0.1:54324
```
**Careful:** `.env.local` is also read by `npm run build` on your machine. Never upload a locally built `dist/` by hand; let Netlify build from git.
