// Staff → Events: the month's programme heading and theme, and every dated event.
// Saved to Supabase (events, site_content.programme); the public pages update on next load.
import { useCallback, useEffect, useState } from "react";
import { PiPlus, PiPencilSimple, PiTrash, PiCopy } from "react-icons/pi";
import { friendlyError } from "../../lib/supabase";
import { refreshContent, SEASON_NAMES } from "../../lib/content";
import { programme as builtInProgramme } from "../../data/church";
import { toast } from "../Toast";
import { Field, Panel, SaveBar, Badge } from "./common";
import { useConfirm } from "./useConfirm";

const today = () => new Date().toISOString().slice(0, 10);
const fmt = (iso) => new Date(`${iso}T12:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const blank = () => ({ start_date: today(), end_date: "", title: "", time_text: "", place: "", detail: "", seasons: [], rsvp: false, published: true });

function ProgrammeSettings({ sb }) {
  const [v, setV] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    sb.from("site_content").select("value").eq("key", "programme").maybeSingle().then(({ data }) => {
      const { items: _items, ...head } = builtInProgramme; // eslint-disable-line no-unused-vars
      setV({ ...head, ...data?.value });
    });
  }, [sb]);
  if (!v) return null;
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault(); setSaving(true);
    const { error } = await sb.from("site_content").upsert({ key: "programme", value: v });
    setSaving(false);
    if (error) toast(friendlyError(error)); else { toast("Programme heading saved"); refreshContent("settings"); }
  };
  return (
    <Panel title="This month's programme" hint="Shown above the events on the Events page.">
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <Field label="Month" hint="e.g. January 2027"><input className="field" required maxLength={40} value={v.label ?? ""} onChange={set("label")} /></Field>
        <Field label="Bible reference for the theme" optional><input className="field" maxLength={40} value={v.themeRef ?? ""} onChange={set("themeRef")} placeholder="e.g. Luke 2:10" /></Field>
        <Field label="Theme for the month" optional className="sm:col-span-2"><input className="field" maxLength={120} value={v.theme ?? ""} onChange={set("theme")} /></Field>
        <Field label="Note under the theme" optional className="sm:col-span-2"><textarea className="field resize-y" rows={3} maxLength={600} value={v.themeNote ?? ""} onChange={set("themeNote")} /></Field>
        <SaveBar saving={saving} className="sm:col-span-2" />
      </form>
    </Panel>
  );
}

function EventForm({ initial, onSave, onCancel, saving }) {
  const [f, setF] = useState(initial);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const toggleSeason = (id) => setF((x) => ({ ...x, seasons: x.seasons.includes(id) ? x.seasons.filter((s) => s !== id) : [...x.seasons, id] }));
  const submit = (e) => {
    e.preventDefault();
    if (f.end_date && f.end_date < f.start_date) { toast("The end date is before the start date."); return; }
    onSave({ ...f, title: f.title.trim(), end_date: f.end_date || null, time_text: f.time_text.trim() || null, place: f.place.trim() || null, detail: f.detail.trim() || null });
  };
  return (
    <form onSubmit={submit} className="grid gap-4 border-l-2 border-plum bg-paper-2 p-5 sm:grid-cols-2">
      <Field label="Title" className="sm:col-span-2"><input className="field" required minLength={2} maxLength={120} value={f.title} onChange={set("title")} autoFocus /></Field>
      <Field label="Date"><input type="date" className="field" required value={f.start_date} onChange={set("start_date")} /></Field>
      <Field label="Ends on" optional hint="For events over several days"><input type="date" className="field" min={f.start_date} value={f.end_date ?? ""} onChange={set("end_date")} /></Field>
      <Field label="Time" optional hint="e.g. 5:30 PM, or 5:30 PM daily"><input className="field" maxLength={80} value={f.time_text ?? ""} onChange={set("time_text")} /></Field>
      <Field label="Place" optional><input className="field" maxLength={120} value={f.place ?? ""} onChange={set("place")} placeholder="e.g. Church Auditorium" /></Field>
      <Field label="Details" optional className="sm:col-span-2"><textarea className="field resize-y" rows={3} maxLength={600} value={f.detail ?? ""} onChange={set("detail")} /></Field>
      <fieldset className="sm:col-span-2">
        <legend className="field-label">Feature on the homepage during</legend>
        <div className="flex flex-wrap gap-4">
          {Object.entries(SEASON_NAMES).map(([id, name]) => (
            <label key={id} className="flex min-h-[40px] items-center gap-2 text-sm"><input type="checkbox" checked={f.seasons.includes(id)} onChange={() => toggleSeason(id)} className="h-4 w-4 accent-[rgb(var(--plum))]" />{name}</label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={f.rsvp} onChange={set("rsvp")} className="mt-0.5 h-4 w-4 accent-[rgb(var(--plum))]" /><span><strong>Let people register</strong><span className="block text-ink-2">Adds a &ldquo;Let us know you&rsquo;re coming&rdquo; form</span></span></label>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={f.published} onChange={set("published")} className="mt-0.5 h-4 w-4 accent-[rgb(var(--plum))]" /><span><strong>Show on the website</strong><span className="block text-ink-2">Untick to keep it as a draft</span></span></label>
      <SaveBar saving={saving} onCancel={onCancel} label={initial.id ? "Save changes" : "Add event"} className="sm:col-span-2" />
    </form>
  );
}

export default function EventsEditor({ sb }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // event row, or a blank one for "new"
  const [saving, setSaving] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const [confirm, dialog] = useConfirm();

  const load = useCallback(async () => {
    const { data, error } = await sb.from("events").select("*").order("start_date", { ascending: true });
    setError(error ? friendlyError(error) : null); setRows(data ?? []);
  }, [sb]);
  useEffect(() => { load(); }, [load]);

  const save = async (f) => {
    setSaving(true);
    const { id, updated_at: _u, updated_by: _b, ...fields } = f; // eslint-disable-line no-unused-vars
    const { error } = id ? await sb.from("events").update(fields).eq("id", id) : await sb.from("events").insert(fields);
    setSaving(false);
    if (error) { toast(friendlyError(error)); return; }
    toast(id ? "Event updated" : "Event added"); setEditing(null); load(); refreshContent("events");
  };
  const remove = async (r) => {
    if (!(await confirm(`Delete "${r.title}"? This can't be undone. To hide it instead, edit it and untick "Show on the website".`))) return;
    const { error } = await sb.from("events").delete().eq("id", r.id);
    if (error) toast(friendlyError(error)); else { toast("Event deleted"); load(); refreshContent("events"); }
  };

  const now = today();
  const visible = (rows ?? []).filter((r) => showPast || (r.end_date ?? r.start_date) >= now);
  const pastCount = (rows ?? []).length - (rows ?? []).filter((r) => (r.end_date ?? r.start_date) >= now).length;

  return (
    <div className="grid gap-10">
      <ProgrammeSettings sb={sb} />
      <Panel title="Events" hint="Upcoming events show on the Events page, in site search and (for the season) on the homepage. Past events drop off after 60 days.">
        {dialog}
        {error && <p role="alert" className="mb-4 border-l-2 border-plum bg-paper-2 p-4">{error}</p>}
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setEditing(blank())} className="btn-primary !min-h-[44px]"><PiPlus aria-hidden className="h-4 w-4" /> Add event</button>
          {pastCount > 0 && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--plum))]" />Show past events ({pastCount})</label>}
        </div>
        {editing && !editing.id && <div className="mb-6"><EventForm initial={editing} onSave={save} onCancel={() => setEditing(null)} saving={saving} /></div>}
        {rows === null ? <p className="text-ink-2" aria-busy="true">Loading…</p> : !visible.length ? <p className="border-t hairline py-8 text-ink-2">No upcoming events. Add the next one above.</p> : (
          <ul className="border-t hairline">
            {visible.map((r) => (
              <li key={r.id} className="border-b hairline py-4">
                {editing?.id === r.id ? <EventForm initial={{ ...r, end_date: r.end_date ?? "", time_text: r.time_text ?? "", place: r.place ?? "", detail: r.detail ?? "" }} onSave={save} onCancel={() => setEditing(null)} saving={saving} /> : (
                  <div className={`flex flex-wrap items-start gap-x-6 gap-y-2 ${(r.end_date ?? r.start_date) < now ? "opacity-60" : ""}`}>
                    <p className="w-44 shrink-0 text-sm font-semibold text-plum">{fmt(r.start_date)}{r.end_date ? <span className="block font-normal text-ink-2">to {fmt(r.end_date)}</span> : null}</p>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{r.title} {!r.published && <Badge>Draft</Badge>} {r.rsvp && <Badge>Registration on</Badge>} {r.seasons.map((s) => <Badge key={s}>{SEASON_NAMES[s] ?? s}</Badge>)}</p>
                      <p className="text-sm text-ink-2">{[r.time_text, r.place].filter(Boolean).join(" · ")}</p>
                      {r.detail && <p className="mt-1 text-sm text-ink-2">{r.detail}</p>}
                    </div>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => setEditing(r)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5" aria-label={`Edit ${r.title}`} title="Edit"><PiPencilSimple aria-hidden className="h-5 w-5" /></button>
                      <button type="button" onClick={() => { setEditing({ ...r, id: undefined, end_date: r.end_date ?? "", time_text: r.time_text ?? "", place: r.place ?? "", detail: r.detail ?? "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5" aria-label={`Copy ${r.title} to a new event`} title="Copy to a new event"><PiCopy aria-hidden className="h-5 w-5" /></button>
                      <button type="button" onClick={() => remove(r)} className="grid h-10 w-10 place-items-center rounded-full text-[#b42318] hover:bg-ink/5 dark:text-[#ff9b8f]" aria-label={`Delete ${r.title}`} title="Delete"><PiTrash aria-hidden className="h-5 w-5" /></button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
