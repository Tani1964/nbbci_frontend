# Emotional design: research, decisions and validation plan

New Birth Baptist Church Ikorodu website · December 2026

This document explains *why* the site is designed the way it is. It keeps three kinds of statement strictly apart:

| Label | Meaning |
|---|---|
| **[Research]** | An established, published finding. The source is cited, and each was checked to exist and say what is claimed. |
| **[Hypothesis]** | A design judgement grounded in research or experience, **not yet tested with this church's visitors**. |
| **[Validated]** | Confirmed by testing with real users. **Nothing on this site is in this category yet.** Section 7 is the plan to change that. |

No user interviews, surveys, five-second tests or A/B tests have been run for this website. Nothing below should be read as if they had.

---

## 1. What the research says

### First impressions are fast, and visual
- **[Research]** People judge a web page's visual appeal within about **50 milliseconds**. Judgements made in that time line up well with judgements made after longer viewing. Lindgaard, Fernandes, Dudek & Brown (2006), *Behaviour & Information Technology* 25(2), 115–126. Note that the finding concerns *visual appeal* specifically, not every aspect of a first impression.
- **[Research]** In the Stanford Web Credibility study, 2,684 people evaluated live sites. "Design look" was the factor they mentioned most when judging credibility, in **46.1%** of comments, followed by information structure and focus. Fogg et al., Stanford Persuasive Technology Lab / Consumer WebWatch (2002); published at DUX 2003.
- **[Research]** **Aesthetics colours perceived usability.** Users rated a more attractive interface as more usable before using it. After use, aesthetics still shaped ratings of both aesthetics and usability, while the system's actual usability did not. Tractinsky, Katz & Ikar (2000), "What is beautiful is usable", *Interacting with Computers* 13(2), 127–145; building on Kurosu & Kashimura (1995).

**What we did:** the hero is an authentic photograph of the congregation in worship, with one large, calm headline and generous space around it. The cinematic intro plays only on the first visit in a session and can be skipped. The design aims to earn trust in the first glance, then get out of the way.

### Visual complexity and colour preferences differ by audience and culture
- **[Research]** From about 2.4 million ratings by nearly 40,000 participants, preferred levels of colourfulness and visual complexity varied by age, gender, education and country. Reinecke & Gajos (2014), "Quantifying Visual Preferences Around the World", CHI '14. The precursor study is Reinecke et al. (2013), CHI '13.
- **[Research]** Colour meanings are culturally dependent. An eight-country study found both shared and divergent colour associations. Madden, Hewett & Roth (2000), *Journal of International Marketing* 8(4), 90–107.

**What we did:**
- **[Hypothesis]** We did not borrow a Western "church website" palette. The colours come from the church's own world:
  - plum from the NBBC crest
  - ochre and gold from the aso-ebi and choir robes in the photographs
  - a warm ivory page
- **[Hypothesis]** Seasonal themes use culturally grounded imagery: starlight and gold rather than snow for Christmas in Lagos.
- **[Hypothesis]** Because preferred complexity varies, layouts stay moderate in complexity: one idea per section and hairline rules instead of dense card grids. Whether this suits the congregation's age range and education mix is open, and is tested in §7.

### Reduce the effort of deciding
- **[Research]** Cognitive load theory: working memory is limited, and extraneous load from how information is presented gets in the way of the task in hand. Sweller (1988), "Cognitive load during problem solving", *Cognitive Science* 12(2), 257–285.
- **[Research, established principle]** The Gestalt principles of proximity, similarity and common region describe how people group what they see. Hick's law describes how decision time grows with the number of choices.

**What we did:**
- **"Start here" on the homepage** offers three plain starting points ("It's my first time", "I'm carrying something heavy", "I'm part of the family") rather than asking a newcomer to read a menu.
- **Service times appear in the first screen** of the homepage, in the hero strip, so the most common question needs no clicks.
- **Weekly gatherings are a real table** and ministries are a numbered index. Related items are grouped by proximity and hairline rules, not boxes.
- **Primary navigation has five items** plus Give.

### Belonging
- **[Research]** The need to belong, which is the need for frequent, positive interaction within ongoing relationships of mutual concern, is a fundamental human motivation. Baumeister & Leary (1995), *Psychological Bulletin* 117(3), 497–529.

**What we did:**
- **[Hypothesis]** Real faces from the congregation, not stock: the "One family, many faces" strip, the members' photographs, and the pastor and deacons by name and role.
- **[Hypothesis]** Language of invitation rather than performance. "You don't need to know anyone to come." "Whatever it is, you can bring it here."
- **[Hypothesis]** Practical inclusion. Times are labelled Lagos time for the diaspora, children are mentioned in the first-visit flow, and the virtual prayer line means "you can join from anywhere".

### Three levels of emotional design
- **[Research, established framework]** Norman, *Emotional Design: Why We Love (or Hate) Everyday Things* (2004): visceral (immediate look and feel), behavioural (use, effectiveness) and reflective (meaning, self-image, memory).

| Level | Where it shows up on this site |
|---|---|
| **Visceral** | The congregation photograph; the 3D crest intro; warm ivory and plum; editorial serif type; gentle, eased motion |
| **Behavioural** | Service times on the first screen; "Live now" when a service is streaming; the next gathering computed in Lagos time; copy-to-clipboard account numbers; add-to-calendar; no-name prayer form; keyboard and screen-reader support; reduced-motion support |
| **Reflective** | The church's own words carried through: "Raising fruitful disciples" (John 15:16), W.M.I.T.E., the pastor's mandate (Acts 26:18); seasonal themes that mark the Christian year |

### Accessibility as care
- **[Research / standard]** WCAG 2.2 AA is the benchmark. Every colour pair used for text was measured, and the lowest is 6.5:1. All motion is disabled under `prefers-reduced-motion`. Lighthouse accessibility scored 100 on every page tested (see `QA_REPORT.md`; that is an automated check, not a substitute for testing with disabled users).

---

## 2. Who visits: working personas

**[Hypothesis]** These are design personas assembled from the church's own programme, the content of the previous site, and common church-visitor needs. They are **not** drawn from interviews. Replace them with findings from §7 when available.

| Persona | Situation | What they need from the site | Emotional state on arrival |
|---|---|---|---|
| **Tolu, the newcomer** | Moved to Ikorodu recently and looking for a church | Where it is, when to come, what happens, whether they'll fit in | Hopeful, slightly anxious about walking in alone |
| **Mrs Adeyemi, the seeker in a hard season** | Going through illness or a family crisis; may not attend any church | Somewhere to ask for prayer without explaining herself to a stranger | Tired, guarded, needs gentleness more than information |
| **Bro. Kunle, the member** | Attends regularly; serves in a unit | This month's programme, last Sunday's service, the account number | Practical, in a hurry, often on a phone |
| **Sola, the diaspora member** | Grew up at NBBC; now lives abroad | When the stream starts in *their* time zone; the radio; news from home | Nostalgic, wants connection across distance |
| **A parent visiting for the first time** | Bringing young children | Whether there's anything for the children, and how long the morning is | Cautious about logistics |

---

## 3. Emotional journey maps

Format: stage → what they're thinking → design response → remaining friction.

### Tolu (first-time visitor)
1. **Lands on the homepage.** "Is this a real, living church?" The response is the real congregation photo, the church name and town, and Sunday times in the first screen. **[Hypothesis]**
2. **Scans for basics.** "When? Where?" The hero strip shows 8:00, 8:30 and 9:30. The hero line names the bus-stop, and "Find us off Haruna Bus-stop" has a map and Get directions.
3. **Worries about fitting in.** "Will I know what to do?" The hero says "You don't need to know anyone to come." "Your first Sunday, made simple" walks through the morning step by step.
4. **Decides.** Response: "Plan your first visit" and "Add Sundays to my calendar".
5. **Remaining friction:** no answers yet to dress, parking, language of service, or who greets newcomers. These are *content gaps the church must supply* (§6), not things to invent.

### Mrs Adeyemi (hard season)
1. **Arrives low on energy.** The homepage's second section offers "I'm carrying something heavy" in plain words.
2. **Opens Prayer & care.** "Whatever it is, you can bring it here." Matthew 11:28 (NKJV) sits beside the form.
3. **Hesitates over privacy.** "No name needed. This form asks only for your request." This is true: the prayer form has a single message field.
4. **After sending:** "We are praying with you." **[Hypothesis]** A stated response time would reduce uncertainty further, but the church has not committed to one, so none is shown (§6).

### Bro. Kunle (member)
- "Next: Midweek Service · Wednesday 5:30 PM (Lagos time) · tomorrow" appears under the hero buttons, and "Live now" appears in the header during services.
- The Events page carries the month's theme and dated programme; past items hide themselves.
- The Media page has a filterable archive and a deep link to any recording. Give has a one-tap copy of the account number.

### Sola (diaspora)
- "Live now", with a link straight to the YouTube live stream, during Sunday 9:30–11:30 and Wednesday 5:30–7:00 PM, Lagos time.
- "All times are Lagos time (WAT, UTC+1)". The calendar file converts the time automatically.
- NBBCI Radio and the virtual prayer line.

---

## 4. Decision log

| Decision | Rationale | Type |
|---|---|---|
| Authentic congregation photography; no stock | Credibility is judged visually and fast (Lindgaard 2006; Fogg 2002/2003); belonging is built through real people (Baumeister & Leary 1995) | Research-based |
| Service times in the first screen | Removes the most common first-visit question with zero clicks (cognitive load, Sweller 1988) | Research-based |
| "Start here" with three intent paths | Fewer, clearer choices (Hick's law); meets visitors' emotional state where they are | Hypothesis |
| "Live now" and the next gathering in Lagos time | Members and diaspora need *current* information; time-zone clarity removes a real error | Hypothesis |
| "No name needed" on the prayer form | Lowers the cost of reaching out at a vulnerable moment; it is a true statement about the form | Hypothesis |
| W.M.I.T.E. told one line at a time on scroll | Sequential focus aids comprehension of a five-part acronym; it rewards reading (reflective level) | Hypothesis |
| Cinematic intro once per session, always skippable | Visceral delight without repeated cost; respects people who want to get on (behavioural level) | Hypothesis |
| Plum, ochre and ivory from the crest and robes, not a generic palette | Colour meaning is cultural (Madden et al. 2000); preferences vary by culture (Reinecke & Gajos 2014) | Research-informed hypothesis |
| All motion off under reduced motion; AA contrast | Inclusive design; WCAG 2.2 AA | Standard |
| NKJV for every quotation, with the required notice | Consistency with the church's own materials (2026 theme flyer; a deacon's stated favourite verse) | Content integrity |

---

## 5. Evaluation framework

Score each dimension 1–5 against the questions below. The "Expert review" column is **one designer's heuristic judgement**, recorded so that later user testing can confirm or overturn it. It is *not* user data.

| Dimension | Desired outcome | Questions to ask | Evidence to collect | Expert review (Dec 2026) |
|---|---|---|---|---|
| Trust | Credibility and confidence | Does this look like a real, established church? Is the contact information easy to find? | 5-second test recall; SUS; first-impression adjectives | 4 · real photos, full address and phones, named leadership. No registration or denomination affiliation shown yet (§6) |
| Belonging | Feeling welcomed and included | Would you feel comfortable attending? Did anything make you feel like an outsider? | Post-task interview; Likert "I would feel welcome" | 3.5 · warm copy and real faces. No testimonies or newcomer stories yet (§6) |
| Peace | Calm and comfort | How did the site make you feel? Was anything overwhelming? | Self-Assessment Manikin (valence, arousal); adjective pick-list | 4 · calm pacing and space. Confetti and seasonal motion need checking with older visitors |
| Inspiration | Hope and spiritual encouragement | Did any words or images stay with you? | Free recall after 24h; reflective interview | 3.5 · scripture and mission are present. Sermon excerpts would add depth |
| Clarity | Effortless understanding | Can you find Sunday times, the address and how to give? | Task success, time on task, wrong turns | 4.5 · core facts in the first screen and nav |
| Connection | Human and community engagement | Do you feel you know who leads this church? | Interview | 3.5 · pastor and deacons present. No ministry leaders' faces or stories |
| Accessibility | An inclusive experience | Can it be used by keyboard, screen reader, low vision, slow network? | Assistive-technology sessions; Lighthouse; manual WCAG audit | 4.5 · automated checks pass. Needs testing with assistive-technology users |
| Engagement | Meaningful next steps | Is it clear what you could do next? Does anything feel pushy? | CTA click-through (analytics); interview | 4 · clear invitations; no pressure tactics |

---

## 6. Content the church should supply

Do **not** invent these. Each would measurably strengthen trust, belonging or connection.

1. **Newcomer practicalities:**
   - ~~dress~~: answered by the church. There is no dress code: "Come as you are." Now shown on the Visit page.
   - parking
   - languages used in service (English or Yoruba?)
   - accessibility of the auditorium
   - who greets first-time guests, and where
2. **Children:** ages served by Children Church and when it runs during the morning.
3. **Testimonies:** two or three short, consented stories from members (newcomer, healing or help, serving), with photographs.
4. **Response expectations:** how soon prayer requests and messages are seen. Only state a time the church can keep.
5. **Affiliation:** denominational affiliation (for example, the Nigerian Baptist Convention) if the church wants it shown.
6. **History:** founding year and key milestones. The current text says "established decades ago".
7. **Sermons:** titles, speakers and series for recordings, so the Media page can show more than dates.
8. **Photography:**
   - higher-resolution originals of the Facebook photos
   - the building's exterior and entrance
   - Children Church in action, with consent
9. ~~Bible translation~~: answered by the church. There is no preferred translation. Quotations use the NKJV for consistency; the Bible reader defaults to the open Berean Standard Bible.

---

## 7. Validation plan (not yet run)

No real-user testing has been done. This is a practical plan that a small team can run in about two weeks, with no budget.

### Participants (5–8 per round is enough to find most usability problems)
- 2 newcomers: people who have never attended, for example friends of members
- 2 long-standing members of different ages, including one over 60
- 1 diaspora member, remote
- 1 person who uses a screen reader or magnification, if possible
- 1–2 teens or young adults

### Methods
1. **Five-second test (first impression).** Show the homepage for 5 seconds on a phone, then ask:
   - "What is this website for?"
   - "What three words describe how it felt?"
   - "What would you do next?"

   Success: most participants name a church in Ikorodu and recall Sunday or the times.
2. **Task-based usability test (think-aloud, 20 minutes):**
   - "Find what time Sunday worship starts, in Lagos time."
   - "How would you get there from Haruna Bus-stop?"
   - "You'd like someone to pray for you without giving your name. Do it, but stop before sending."
   - "Find last Sunday's service recording."
   - "Find the account number to give an offering."
   - "Find out when the Christmas Carol service is."

   Measure task success, time and wrong turns.
3. **Emotional measures, right after the tasks:**
   - **Self-Assessment Manikin** (Bradley & Lang, 1994): pleasure, arousal, dominance.
   - Likert statements: "I would feel welcome visiting this church"; "This website feels trustworthy"; "Nothing felt pushy".
   - **System Usability Scale** (Brooke, 1996).
4. **Reflective interview, 24 hours later:** "What do you remember about the church?" This tests what stuck.
5. **Accessibility audit:**
   - keyboard-only walkthrough
   - VoiceOver or TalkBack on mobile
   - 200% zoom
   - throttled 3G
6. **A/B tests worth running** once there is traffic (privacy-respecting analytics, no personal data):
   - the hero line, "You don't need to know anyone to come" against the shorter "Join us this Sunday at 9:30 AM"
   - "Start here" placed above the 2026 theme against below it
   - the cinematic intro on first visit against a quick intro, measured by bounce rate and scroll depth

### Recording results
Record each finding in this document under a new **[Validated]** or **[Not supported]** heading, with the date and the number of participants. Update the scores in §5.

---

## Sources

- Lindgaard, G., Fernandes, G., Dudek, C., & Brown, J. (2006). Attention web designers: You have 50 milliseconds to make a good first impression! *Behaviour & Information Technology*, 25(2), 115–126. https://doi.org/10.1080/01449290500330448
- Fogg, B. J., et al. (2002). *How Do People Evaluate a Web Site's Credibility?* Stanford Persuasive Technology Lab / Consumer WebWatch. https://credibility.stanford.edu/research
- Tractinsky, N., Katz, A. S., & Ikar, D. (2000). What is beautiful is usable. *Interacting with Computers*, 13(2), 127–145. https://doi.org/10.1016/S0953-5438(00)00031-X
- Reinecke, K., & Gajos, K. Z. (2014). Quantifying visual preferences around the world. *Proc. CHI '14*, 11–20. https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf
- Madden, T. J., Hewett, K., & Roth, M. S. (2000). Managing images in different cultures: A cross-national study of color meanings and preferences. *Journal of International Marketing*, 8(4), 90–107.
- Sweller, J. (1988). Cognitive load during problem solving: Effects on learning. *Cognitive Science*, 12(2), 257–285. https://doi.org/10.1207/s15516709cog1202_4
- Baumeister, R. F., & Leary, M. R. (1995). The need to belong. *Psychological Bulletin*, 117(3), 497–529. https://pubmed.ncbi.nlm.nih.gov/7777651/
- Norman, D. A. (2004). *Emotional Design: Why We Love (or Hate) Everyday Things*. Basic Books.
- Bradley, M. M., & Lang, P. J. (1994). Measuring emotion: The Self-Assessment Manikin and the semantic differential. *J. Behavior Therapy & Experimental Psychiatry*, 25(1), 49–59.
- Brooke, J. (1996). SUS: A "quick and dirty" usability scale. In *Usability Evaluation in Industry*.
- W3C (2023). *Web Content Accessibility Guidelines (WCAG) 2.2*.

**Note on benchmarks:** Awwwards lists church sites (for example, Soul Church and Saddleback Church Berlin), but I could not verify any church site that has won Site of the Day. The comparative church research is in `RESEARCH.md`. Interaction standards here draw on general award-level practice rather than a claimed "award-winning church" benchmark.
