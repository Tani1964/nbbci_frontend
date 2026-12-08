// Prayer requests stored in the church's database, with an optional moderated wall.
// Shown only when Supabase is configured; otherwise the Prayer page uses the email form.
import { useEffect, useState } from "react";
import { PiHandsPraying, PiCheckCircle } from "react-icons/pi";
import { deviceId, friendlyError, getSupabase } from "../../lib/supabase";
import { toast } from "../Toast";

const fmt = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export function PrayerRequestForm() {
  const [form, setForm] = useState({ body: "", visibility: "private", consent: false, name: "", followup: false, contact: "" });
  const [state, setState] = useState({ status: "idle", error: null });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const wall = form.visibility === "wall";

  const submit = async (e) => {
    e.preventDefault();
    if (wall && !form.consent) { setState({ status: "idle", error: "Please tick the box to agree to your request appearing on the prayer wall, or choose “Only the prayer team”." }); return; }
    setState({ status: "sending", error: null });
    const sb = await getSupabase();
    const { error } = await sb.from("prayer_requests").insert({
      body: form.body.trim(),
      visibility: form.visibility,
      consent_publish: wall && form.consent,
      display_name: wall && form.name.trim() ? form.name.trim() : null,
      wants_followup: form.followup,
      contact: form.followup ? form.contact.trim() : null,
    });
    setState(error ? { status: "idle", error: friendlyError(error) } : { status: "sent", error: null });
  };

  if (state.status === "sent") {
    return (
      <div role="status" className="flex gap-4 border-l-2 border-plum bg-paper-2 p-6">
        <PiCheckCircle aria-hidden className="mt-1 h-6 w-6 shrink-0 text-plum" />
        <div>
          <p className="font-display text-display-s">We are praying with you.</p>
          <p className="mt-1 text-ink-2">
            Your request has reached our prayer team.
            {wall ? " A moderator will review it before it appears on the prayer wall." : ""}
            {form.followup ? " Someone from our pastoral team will be in touch." : ""}
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-6">
      <div>
        <label htmlFor="pr-body" className="field-label">Your prayer request</label>
        <textarea id="pr-body" required minLength={3} maxLength={2000} rows={6} value={form.body} onChange={set("body")} className="field resize-y" placeholder="Share as much or as little as you like." />
      </div>

      <fieldset>
        <legend className="field-label">Who should see it?</legend>
        <div className="grid gap-2">
          <label className="flex min-h-[44px] items-start gap-3 rounded-md border border-ink/15 p-3 has-[:checked]:border-plum has-[:checked]:bg-plum/[0.05]">
            <input type="radio" name="vis" value="private" checked={!wall} onChange={set("visibility")} className="mt-1 h-4 w-4 accent-[rgb(var(--plum))]" />
            <span><span className="font-semibold">Only the prayer team</span><span className="block text-sm text-ink-2">Private. Never shown on the website.</span></span>
          </label>
          <label className="flex min-h-[44px] items-start gap-3 rounded-md border border-ink/15 p-3 has-[:checked]:border-plum has-[:checked]:bg-plum/[0.05]">
            <input type="radio" name="vis" value="wall" checked={wall} onChange={set("visibility")} className="mt-1 h-4 w-4 accent-[rgb(var(--plum))]" />
            <span><span className="font-semibold">Also share on the prayer wall</span><span className="block text-sm text-ink-2">After a moderator reviews it, others can see it and pray with you.</span></span>
          </label>
        </div>
      </fieldset>

      {wall && (
        <div className="grid gap-4 border-l-2 border-plum pl-5">
          <div>
            <label htmlFor="pr-name" className="field-label">Name to show (optional)</label>
            <input id="pr-name" maxLength={40} value={form.name} onChange={set("name")} className="field" placeholder="First name only, or leave blank" />
          </div>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={form.consent} onChange={set("consent")} className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--plum))]" />
            <span>I agree to my request (and the name above, if any) being shown publicly on the prayer wall after review. I can ask for it to be removed at any time.</span>
          </label>
        </div>
      )}

      <div className="grid gap-3">
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={form.followup} onChange={set("followup")} className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--plum))]" />
          <span>I&rsquo;d like someone from the pastoral team to contact me.</span>
        </label>
        {form.followup && (
          <div>
            <label htmlFor="pr-contact" className="field-label">Phone or email</label>
            <input id="pr-contact" required maxLength={200} value={form.contact} onChange={set("contact")} className="field" autoComplete="email" />
            <p className="mt-1 text-xs text-ink-2">Seen only by the pastoral team. Never shown publicly.</p>
          </div>
        )}
      </div>

      {state.error && <p role="alert" className="text-sm font-semibold text-[#b42318] dark:text-[#ff9b8f]">{state.error}</p>}
      <div>
        <button type="submit" disabled={state.status === "sending"} className="btn-primary">{state.status === "sending" ? "Sending…" : "Send prayer request"}</button>
        <p className="mt-3 text-xs text-ink-2">Requests are deleted automatically after 90 days.</p>
      </div>
    </form>
  );
}

export function PrayerWall() {
  const [state, setState] = useState({ status: "loading", items: [], error: null });
  const [prayed, setPrayed] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem("nbbc-prayed") ?? "[]")); } catch { return new Set(); }
  });
  useEffect(() => {
    let alive = true;
    (async () => {
      const sb = await getSupabase();
      const { data, error } = await sb.from("prayer_wall").select("id, created_at, body, display_name, praying_count").order("created_at", { ascending: false }).limit(30);
      if (alive) setState(error ? { status: "error", items: [], error: friendlyError(error) } : { status: "ready", items: data, error: null });
    })();
    return () => { alive = false; };
  }, []);

  const pray = async (id) => {
    const sb = await getSupabase();
    const { data, error } = await sb.rpc("pray_for", { request: id, client: deviceId() });
    if (error) { toast(friendlyError(error)); return; }
    setState((s) => ({ ...s, items: s.items.map((it) => (it.id === id ? { ...it, praying_count: data } : it)) }));
    const next = new Set(prayed).add(id);
    setPrayed(next);
    try { localStorage.setItem("nbbc-prayed", JSON.stringify([...next].slice(-500))); } catch { /* ignore */ }
    toast("Thank you for praying");
  };

  if (state.status === "loading") return <p className="text-ink-2" aria-busy="true">Loading the prayer wall…</p>;
  if (state.status === "error") return <p role="alert" className="border-l-2 border-plum bg-paper-2 p-5">{state.error}</p>;
  if (!state.items.length) return <p className="border-t hairline pt-8 text-ink-2">No requests on the wall right now. Requests appear here after a moderator has reviewed them.</p>;
  return (
    <ul className="grid gap-x-10 border-t hairline md:grid-cols-2">
      {state.items.map((it) => (
        <li key={it.id} className="flex flex-col border-b hairline py-7">
          <p className="flex-1 whitespace-pre-wrap font-display text-[1.25rem] leading-relaxed">{it.body}</p>
          <div className="mt-4 flex items-center justify-between gap-4">
            <span className="text-sm text-ink-2">{it.display_name || "Someone"} · {fmt(it.created_at)}</span>
            <button type="button" onClick={() => pray(it.id)} disabled={prayed.has(it.id)} aria-pressed={prayed.has(it.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${prayed.has(it.id) ? "border-plum bg-plum/10 text-plum" : "border-ink/20 hover:border-plum hover:text-plum"}`}>
              <PiHandsPraying aria-hidden className="h-5 w-5" />
              {prayed.has(it.id) ? "You prayed" : "I'm praying"}
              {it.praying_count > 0 && <span className="tabular-nums text-ink-2">· {it.praying_count}</span>}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
