import { useState } from "react";
import { useForm, ValidationError } from "@formspree/react";
import { PiCheckCircle } from "react-icons/pi";
import { church, forms } from "../data/church";

/* ---------------- Forms (Formspree – IDs unchanged) ----------------
   What the church receives: Formspree emails every field, labelled by its name, so names are
   written to read well in an inbox ("Name", "Phone or WhatsApp"). Special fields:
   _subject sets the subject line; a field called "email" becomes the Reply-To, so staff can
   answer by pressing Reply; _gotcha is a hidden spam trap that people never fill in. */

// Hidden fields shared by every form.
function Meta({ subject }) {
  return (
    <>
      <input type="hidden" name="_subject" value={subject} />
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
    </>
  );
}
// Leave out optional fields nobody filled in, so the email has no blank "Name:" lines.
const withoutBlanks = (handleSubmit) => (e) => {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  for (const [k, v] of [...data.entries()]) if (k !== "_gotcha" && typeof v === "string" && !v.trim()) data.delete(k);
  return handleSubmit(data);
};
const first = (name) => name.trim().split(/\s+/)[0] ?? "";
const optional = <span className="font-normal text-ink-2"> (optional)</span>;

function Success({ title, children }) {
  return (
    <div role="status" className="flex gap-4 border-l-2 border-plum bg-paper-2 p-6">
      <PiCheckCircle aria-hidden className="mt-1 h-6 w-6 shrink-0 text-plum" />
      <div>
        <p className="font-display text-display-s">{title}</p>
        <p className="mt-1 text-ink-2">{children}</p>
      </div>
    </div>
  );
}

function FormError({ state }) {
  if (!state.errors || state.succeeded) return null;
  const list = typeof state.errors.getFormErrors === "function" ? state.errors.getFormErrors() : [];
  if (!list.length && !state.errors.getAllFieldErrors?.().length) return null;
  return (
    <p role="alert" className="text-sm font-semibold text-[#b42318] dark:text-[#ff9b8f]">
      Sorry, your message could not be sent. Please check the fields and try again, or call {church.phones[0].display}.
    </p>
  );
}

export function ContactForm() {
  const [state, handleSubmit] = useForm(forms.contact);
  const [name, setName] = useState("");
  if (state.succeeded) return <Success title="Thank you for reaching out.">We have received your message and will get back to you soon.</Success>;
  return (
    <form onSubmit={withoutBlanks(handleSubmit)} className="grid gap-5">
      <Meta subject={`Website message from ${name.trim() || "a visitor"}`} />
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="c-name" className="field-label">Full name</label>
          <input id="c-name" name="Name" autoComplete="name" required className="field" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor="c-email" className="field-label">Email</label>
          <input id="c-email" type="email" name="email" autoComplete="email" required className="field" />
          <ValidationError prefix="Email" field="email" errors={state.errors} className="mt-1 text-sm text-[#b42318] dark:text-[#ff9b8f]" />
        </div>
      </div>
      <div>
        <label htmlFor="c-phone" className="field-label">Phone or WhatsApp{optional}</label>
        <input id="c-phone" type="tel" name="Phone or WhatsApp" autoComplete="tel" className="field" />
      </div>
      <div>
        <label htmlFor="c-msg" className="field-label">How can we help?</label>
        <textarea id="c-msg" name="Message" rows={5} required className="field resize-y" />
      </div>
      <FormError state={state} />
      <div>
        <button type="submit" className="btn-primary" disabled={state.submitting}>
          {state.submitting ? "Sending…" : "Send message"}
        </button>
      </div>
    </form>
  );
}

export function PrayerForm() {
  const [state, handleSubmit] = useForm(forms.prayer);
  const [name, setName] = useState("");
  if (state.succeeded) return <Success title="We are praying with you.">Thank you for sharing. Your request has reached our prayer team.</Success>;
  return (
    <form onSubmit={withoutBlanks(handleSubmit)} className="grid gap-5">
      <Meta subject={name.trim() ? `Prayer request from ${first(name)}` : "Prayer request (no name given)"} />
      <div>
        <label htmlFor="p-msg" className="field-label">Your prayer request</label>
        <textarea id="p-msg" name="Prayer request" rows={7} required className="field resize-y" placeholder="Share as much or as little as you like." />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="p-name" className="field-label">Your name{optional}</label>
          <input id="p-name" name="Name" autoComplete="given-name" className="field" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor="p-email" className="field-label">Email, if you&rsquo;d like a reply{optional}</label>
          <input id="p-email" type="email" name="email" autoComplete="email" className="field" />
          <ValidationError prefix="Email" field="email" errors={state.errors} className="mt-1 text-sm text-[#b42318] dark:text-[#ff9b8f]" />
        </div>
      </div>
      <FormError state={state} />
      <div>
        <button type="submit" className="btn-primary" disabled={state.submitting}>
          {state.submitting ? "Sending…" : "Send prayer request"}
        </button>
      </div>
    </form>
  );
}

export function CounsellingForm() {
  const [state, handleSubmit] = useForm(forms.counselling);
  const [name, setName] = useState("");
  if (state.succeeded) return <Success title="Your message is with us.">A member of our pastoral counselling team will reach out to you.</Success>;
  return (
    <form onSubmit={withoutBlanks(handleSubmit)} className="grid gap-5">
      <Meta subject={`Counselling request from ${first(name) || "someone"}`} />
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="h-name" className="field-label">Your name</label>
          <input id="h-name" name="Name" autoComplete="name" required className="field" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor="h-email" className="field-label">Email</label>
          <input id="h-email" type="email" name="email" autoComplete="email" required className="field" />
          <ValidationError prefix="Email" field="email" errors={state.errors} className="mt-1 text-sm text-[#b42318] dark:text-[#ff9b8f]" />
        </div>
      </div>
      <div>
        <label htmlFor="h-phone" className="field-label">Phone or WhatsApp{optional}</label>
        <input id="h-phone" type="tel" name="Phone or WhatsApp" autoComplete="tel" className="field" />
      </div>
      <div>
        <label htmlFor="h-msg" className="field-label">What would you like to talk about?</label>
        <textarea id="h-msg" name="What they'd like to talk about" rows={6} required className="field resize-y" />
      </div>
      <FormError state={state} />
      <div>
        <button type="submit" className="btn-primary" disabled={state.submitting}>
          {state.submitting ? "Sending…" : "Request a conversation"}
        </button>
      </div>
    </form>
  );
}
