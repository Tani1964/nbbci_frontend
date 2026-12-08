// "Let us know you're coming": event RSVPs and first-visit registrations, stored in the church's database.
import { useState } from "react";
import { PiCheckCircle } from "react-icons/pi";
import { friendlyError, getSupabase } from "../../lib/supabase";

export default function RegistrationForm({ kind = "event", event, onDone }) {
  const [f, setF] = useState({ name: "", email: "", phone: "", size: 1, notes: "", consent: false });
  const [state, setState] = useState({ status: "idle", error: null });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const id = (s) => `${kind}-${s}`;

  const submit = async (e) => {
    e.preventDefault();
    if (!f.email.trim() && !f.phone.trim()) { setState({ status: "idle", error: "Please give an email address or a phone number so we can reach you." }); return; }
    if (!f.consent) { setState({ status: "idle", error: "Please tick the box so we can use your details for this." }); return; }
    setState({ status: "sending", error: null });
    const sb = await getSupabase();
    const { error } = await sb.from("registrations").insert({
      kind,
      event_key: event ? `${event.start}-${event.title.toLowerCase().replace(/\W+/g, "-")}` : null,
      event_title: event?.title ?? null,
      event_date: event?.start ?? null,
      full_name: f.name.trim(),
      email: f.email.trim() || null,
      phone: f.phone.trim() || null,
      party_size: Number(f.size) || 1,
      notes: f.notes.trim() || null,
      consent: true,
    });
    setState(error ? { status: "idle", error: friendlyError(error) } : { status: "sent", error: null });
    if (!error) onDone?.();
  };

  if (state.status === "sent") {
    return (
      <div role="status" className="flex gap-4 border-l-2 border-plum bg-paper-2 p-5">
        <PiCheckCircle aria-hidden className="mt-1 h-6 w-6 shrink-0 text-plum" />
        <div>
          <p className="font-display text-display-s">Thank you, {f.name.split(" ")[0]}.</p>
          <p className="mt-1 text-ink-2">{kind === "first_visit" ? "We're looking forward to welcoming you." : `We've noted that you're coming to ${event?.title}.`}</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <div>
        <label htmlFor={id("name")} className="field-label">Full name</label>
        <input id={id("name")} required minLength={2} maxLength={120} autoComplete="name" value={f.name} onChange={set("name")} className="field" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={id("email")} className="field-label">Email</label>
          <input id={id("email")} type="email" maxLength={200} autoComplete="email" value={f.email} onChange={set("email")} className="field" />
        </div>
        <div>
          <label htmlFor={id("phone")} className="field-label">Phone</label>
          <input id={id("phone")} type="tel" maxLength={40} autoComplete="tel" value={f.phone} onChange={set("phone")} className="field" />
        </div>
      </div>
      <p className="-mt-2 text-xs text-ink-2">An email or a phone number is enough.</p>
      <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
        <div>
          <label htmlFor={id("size")} className="field-label">How many?</label>
          <input id={id("size")} type="number" min={1} max={20} value={f.size} onChange={set("size")} className="field" />
        </div>
        <div>
          <label htmlFor={id("notes")} className="field-label">Anything we should know? <span className="font-normal text-ink-2">(optional)</span></label>
          <input id={id("notes")} maxLength={1000} value={f.notes} onChange={set("notes")} className="field" placeholder={kind === "first_visit" ? "e.g. coming with two children" : ""} />
        </div>
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" checked={f.consent} onChange={set("consent")} className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--plum))]" />
        <span>New Birth may use these details to prepare for my visit and contact me about it. They&rsquo;re deleted after 180 days.</span>
      </label>
      {state.error && <p role="alert" className="text-sm font-semibold text-[#b42318] dark:text-[#ff9b8f]">{state.error}</p>}
      <div><button type="submit" disabled={state.status === "sending"} className="btn-primary">{state.status === "sending" ? "Sending…" : kind === "first_visit" ? "Let us know you're coming" : "Register"}</button></div>
    </form>
  );
}
