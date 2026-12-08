import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PiCheckBold, PiBellSimple, PiArrowRight } from "react-icons/pi";
import { formatReference } from "../../lib/bible";
import { PLANS, planById, planProgress, planReminderIcs, todayYmd } from "../../lib/plans";
import { study, useStudy } from "../../lib/study";
import { usePageMeta } from "../../lib/hooks";
import { BibleNav, toast } from "../../components/bible/common";

const MILESTONE_COPY = { 0.25: "A quarter of the way", 0.5: "Halfway there", 0.75: "Three quarters read", 1: "Plan complete" };

function downloadIcs(text, name) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PlanList() {
  usePageMeta({ title: "Reading plans · Bible", description: "Bible reading plans: the Gospels in 30 days, the New Testament in 90 days, Psalms and Proverbs in a month, the whole Bible in a year.", path: "/bible/plans" });
  const st = useStudy();
  return (
    <>
      <BibleNav />
      <section className="container-site pb-section pt-12 md:pt-16">
        <p className="eyebrow mb-5">Reading plans</p>
        <h1 className="max-w-3xl text-display-l">Choose a pace that fits your days.</h1>
        <p className="mt-5 max-w-prose text-lede text-ink-2">Progress is saved on this device. Miss a day? Just pick up where you left off.</p>
        <ul className="mt-12 border-t-2 border-ink">
          {PLANS.map((p) => {
            const pr = st.plans[p.id] ? planProgress(p, st.plans[p.id]) : null;
            const days = p.days().length;
            return (
              <li key={p.id} className="border-b hairline">
                <Link to={`/bible/plans/${p.id}`} className="group grid gap-3 py-7 md:grid-cols-12 md:items-center md:gap-8">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-2 md:col-span-2">{days} days</span>
                  <span className="md:col-span-7">
                    <span className="block font-display text-display-s group-hover:text-plum">{p.title}</span>
                    <span className="mt-1 block text-ink-2">{p.summary}</span>
                  </span>
                  <span className="text-sm font-semibold md:col-span-3 md:text-right">
                    {pr ? <span className="text-plum">{pr.complete ? "Completed" : `${pr.percent}% read`}</span> : <span className="inline-flex items-center gap-1 text-ink-2 group-hover:text-plum">View plan <PiArrowRight aria-hidden className="h-4 w-4" /></span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 max-w-prose text-sm text-ink-2">&ldquo;Hope in hard seasons&rdquo; is a short selection of passages prepared for this website. The other plans follow the order of the Bible.</p>
      </section>
    </>
  );
}

export function PlanDetail() {
  const { id } = useParams();
  const plan = planById(id);
  const st = useStudy();
  const [time, setTime] = useState("07:00");
  usePageMeta({ title: plan ? `${plan.title} · Reading plan` : "Reading plan", description: plan?.summary, path: `/bible/plans/${id}` });
  if (!plan) return (<><BibleNav /><section className="container-site py-section"><h1 className="text-display-l">That plan doesn&rsquo;t exist.</h1><Link to="/bible/plans" className="btn-primary mt-8">See all plans</Link></section></>);

  const days = plan.days();
  const progress = st.plans[plan.id];
  const pr = progress ? planProgress(plan, progress) : null;

  const toggle = (i) => {
    const before = pr?.milestones.length ?? 0;
    study.togglePlanDay(plan.id, i);
    const after = planProgress(plan, study.get().plans[plan.id]);
    if (after.milestones.length > before) toast(MILESTONE_COPY[after.milestones[after.milestones.length - 1]]);
  };

  return (
    <>
      <BibleNav />
      <section className="container-site pb-section pt-12 md:pt-16">
        <Link to="/bible/plans" className="text-sm font-semibold text-ink-2 hover:text-ink">← All plans</Link>
        <div className="mt-6 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="text-display-l">{plan.title}</h1>
            <p className="mt-4 max-w-prose text-lede text-ink-2">{plan.summary}</p>
          </div>
          <div className="lg:col-span-5">
            {!pr ? (
              <div className="border-l-2 border-plum pl-6">
                <p className="font-display text-display-s">{days.length} days · {days.flat().length} chapters</p>
                <button type="button" onClick={() => { study.startPlan(plan.id, todayYmd()); toast("Plan started. Day 1 is ready"); }} className="btn-primary mt-6">Start today</button>
              </div>
            ) : (
              <div className="border-l-2 border-plum pl-6">
                <p className="font-display text-display-m">{pr.complete ? "Completed" : `${pr.percent}%`}</p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuenow={pr.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Plan progress">
                  <div className="h-full rounded-full bg-plum transition-[width] duration-700" style={{ width: `${pr.percent}%` }} />
                </div>
                <p className="mt-3 text-sm text-ink-2">{pr.done} of {pr.total} days read{pr.streak > 1 ? ` · ${pr.streak} days in a row` : ""}</p>
                {pr.milestones.length > 0 && <p className="mt-2 text-sm font-semibold text-plum">{MILESTONE_COPY[pr.milestones[pr.milestones.length - 1]]}</p>}
                <div className="mt-6 flex flex-wrap items-end gap-3">
                  <div>
                    <label htmlFor="rtime" className="mb-1 block text-xs font-semibold uppercase tracking-[0.14em] text-ink-2">Daily reminder</label>
                    <input id="rtime" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="field !min-h-[44px] !py-2" />
                  </div>
                  <button type="button" onClick={() => downloadIcs(planReminderIcs(plan, progress.start, time), `${plan.id}-reminders.ics`)} className="btn-outline !min-h-[44px]">
                    <PiBellSimple aria-hidden className="h-4 w-4" /> Add to my calendar
                  </button>
                </div>
                <p className="mt-2 text-xs text-ink-2">Your calendar app sends the reminders; nothing is stored by the church.</p>
                <button type="button" onClick={() => { if (confirm(`Leave “${plan.title}”? Your progress on this device will be cleared.`)) study.leavePlan(plan.id); }} className="mt-6 text-sm font-semibold text-ink-2 underline underline-offset-4 hover:text-ink">Leave this plan</button>
              </div>
            )}
          </div>
        </div>

        <ol className="mt-14 border-t-2 border-ink">
          {days.map((chs, i) => {
            const done = progress?.done.includes(i);
            const isToday = pr && !pr.complete && i === pr.nextUnread;
            return (
              <li key={i} className={`grid grid-cols-[4.5rem_1fr_auto] items-center gap-4 border-b hairline py-4 ${isToday ? "bg-plum/[0.06]" : ""}`}>
                <span className="pl-2 text-sm font-semibold tabular-nums text-ink-2">Day {i + 1}</span>
                <span className="flex flex-wrap gap-x-4 gap-y-1">
                  {chs.map((c) => (
                    <Link key={`${c.book}${c.chapter}`} to={`/bible/read/${c.book}/${c.chapter}`} className={`font-display text-lg underline decoration-ink/15 underline-offset-4 hover:text-plum hover:decoration-plum ${done ? "text-ink-2 line-through decoration-ink/30" : ""}`}>
                      {formatReference(c)}
                    </Link>
                  ))}
                  {isToday && <span className="self-center rounded-full bg-plum px-2.5 py-0.5 text-xs font-semibold text-plum-ink">Up next</span>}
                </span>
                {progress ? (
                  <button type="button" onClick={() => toggle(i)} aria-pressed={!!done} aria-label={`Mark day ${i + 1} as ${done ? "not read" : "read"}`}
                    className={`mr-2 grid h-11 w-11 place-items-center rounded-full border transition-colors ${done ? "border-plum bg-plum text-plum-ink" : "border-ink/25 hover:border-plum"}`}>
                    {done && <PiCheckBold aria-hidden className="h-5 w-5" />}
                  </button>
                ) : <span />}
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
