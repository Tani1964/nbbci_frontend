// Tech training centre registration. Saved to the church's database (registrations, kind
// "training"); staff see it under Staff → Registrations, filtered by course.
import { useState } from "react";
import { PiCheckCircle } from "react-icons/pi";
import { friendlyError, getSupabase } from "../../lib/supabase";
import { useCourses, useTrainingSettings } from "../../lib/content";

const err = "text-sm font-semibold text-[#b42318] dark:text-[#ff9b8f]";

function Choice({ name, options, value, onChange, legend, hint }) {
  return (
    <fieldset>
      <legend className="field-label">{legend}</legend>
      {hint && <p className="-mt-1 mb-2 text-xs text-ink-2">{hint}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o} className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border px-4 text-sm transition-colors ${value === o ? "border-plum bg-plum/10 font-semibold text-ink" : "border-ink/15 hover:border-ink/40"}`}>
            <input type="radio" name={name} value={o} checked={value === o} onChange={() => onChange(o)} className="h-4 w-4 accent-[rgb(var(--plum))]" />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function TrainingForm({ initialCourse }) {
  const courses = useCourses().filter((c) => c.open);
  const { classTimes, experience, laptop } = useTrainingSettings();
  const [f, setF] = useState({
    course: initialCourse ?? "",
    name: "", phone: "", email: "", time: "", experience: "", laptop: "", notes: "", consent: false,
  });
  const [state, setState] = useState({ status: "idle", error: null });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? (v.target.type === "checkbox" ? v.target.checked : v.target.value) : v }));
  const course = courses.find((c) => c.id === f.course);

  const submit = async (e) => {
    e.preventDefault();
    const missing = !course ? "Please choose a course." : classTimes.length && !f.time ? "Please choose a class time that suits you."
      : experience.length && !f.experience ? "Please tell us how comfortable you are with computers." : laptop.length && !f.laptop ? "Please tell us whether you have a laptop."
      : !f.consent ? "Please tick the box so we can use your details for your registration." : null;
    if (missing) { setState({ status: "idle", error: missing }); return; }
    setState({ status: "sending", error: null });
    const sb = await getSupabase();
    const { error } = await sb.from("registrations").insert({
      kind: "training",
      event_key: `training:${course.id}`,
      event_title: course.name,
      full_name: f.name.trim(),
      phone: f.phone.trim(),
      email: f.email.trim() || null,
      details: Object.fromEntries(Object.entries({ time: f.time, experience: f.experience, laptop: f.laptop }).filter(([, v]) => v)),
      notes: f.notes.trim() || null,
      consent: true,
    });
    setState(error ? { status: "idle", error: friendlyError(error) } : { status: "sent", error: null });
  };

  if (state.status === "sent") {
    return (
      <div role="status" className="flex gap-4 border-l-2 border-plum bg-paper-2 p-6">
        <PiCheckCircle aria-hidden className="mt-1 h-6 w-6 shrink-0 text-plum" />
        <div>
          <p className="font-display text-display-s">You&rsquo;re registered, {f.name.trim().split(/\s+/)[0]}.</p>
          <p className="mt-1 text-ink-2">We&rsquo;ve received your registration for <strong className="text-ink">{course.name}</strong>. Someone from the training centre will contact you on {f.phone.trim()} with the class details.</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-6" noValidate={false}>
      <fieldset>
        <legend className="field-label">Which course?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {courses.map((c) => (
            <label key={c.id} className={`flex cursor-pointer gap-3 rounded-sm border p-4 transition-colors ${f.course === c.id ? "border-plum bg-plum/10" : "border-ink/15 hover:border-ink/40"}`}>
              <input type="radio" name="course" value={c.id} checked={f.course === c.id} onChange={() => set("course")(c.id)} className="mt-1 h-4 w-4 shrink-0 accent-[rgb(var(--plum))]" />
              <span>
                <span className="block font-semibold">{c.name}</span>
                <span className="block text-sm text-ink-2">{c.summary}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="t-name" className="field-label">Full name</label>
        <input id="t-name" required minLength={2} maxLength={120} autoComplete="name" value={f.name} onChange={set("name")} className="field" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="t-phone" className="field-label">Phone or WhatsApp</label>
          <input id="t-phone" type="tel" required minLength={7} maxLength={40} autoComplete="tel" value={f.phone} onChange={set("phone")} className="field" />
        </div>
        <div>
          <label htmlFor="t-email" className="field-label">Email <span className="font-normal text-ink-2">(optional)</span></label>
          <input id="t-email" type="email" maxLength={200} autoComplete="email" value={f.email} onChange={set("email")} className="field" />
        </div>
      </div>

      {classTimes.length > 0 && <Choice name="time" legend="When can you attend?" hint="Your preference; we'll confirm the class times with you." options={classTimes} value={f.time} onChange={set("time")} />}
      {experience.length > 0 && <Choice name="experience" legend="How comfortable are you with computers?" hint="Everyone is welcome. This helps us pitch the class." options={experience} value={f.experience} onChange={set("experience")} />}
      {laptop.length > 0 && <Choice name="laptop" legend="Do you have a laptop to bring?" options={laptop} value={f.laptop} onChange={set("laptop")} />}

      <div>
        <label htmlFor="t-notes" className="field-label">Anything else we should know? <span className="font-normal text-ink-2">(optional)</span></label>
        <textarea id="t-notes" rows={3} maxLength={1000} value={f.notes} onChange={set("notes")} className="field resize-y" />
      </div>

      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" checked={f.consent} onChange={set("consent")} className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--plum))]" />
        <span>New Birth may use these details to arrange my training and contact me about it. They&rsquo;re deleted after 180 days.</span>
      </label>
      {state.error && <p role="alert" className={err}>{state.error}</p>}
      <div><button type="submit" disabled={state.status === "sending"} className="btn-primary">{state.status === "sending" ? "Sending…" : course ? `Register for ${course.name}` : "Register"}</button></div>
    </form>
  );
}
