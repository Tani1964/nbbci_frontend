// Staff → Training centre: the centre's details, the registration form's choices, and its courses.
// Saved to Supabase (courses, site_content.training); /training updates on next load.
import { useCallback, useEffect, useState } from "react";
import { PiPlus, PiPencilSimple, PiTrash, PiArrowUp, PiArrowDown } from "react-icons/pi";
import { friendlyError } from "../../lib/supabase";
import { refreshContent } from "../../lib/content";
import * as builtIn from "../../data/training";
import { toast } from "../Toast";
import { Field, Panel, SaveBar, Badge } from "./common";
import { useConfirm } from "./useConfirm";

const lines = (text) => text.split("\n").map((s) => s.trim()).filter(Boolean);
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

function CentreSettings({ sb }) {
  const [v, setV] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    sb.from("site_content").select("value").eq("key", "training").maybeSingle().then(({ data }) => {
      const merged = { ...builtIn.centre, open: true, classTimes: builtIn.classTimes, experience: builtIn.experience, laptop: builtIn.laptop, ...data?.value };
      setV({ ...merged, classTimes: merged.classTimes.join("\n"), experience: merged.experience.join("\n"), laptop: merged.laptop.join("\n") });
    });
  }, [sb]);
  if (!v) return null;
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const save = async (e) => {
    e.preventDefault(); setSaving(true);
    const value = { name: v.name.trim(), venue: v.venue?.trim() || null, enquiries: v.enquiries?.trim() || null, open: v.open, classTimes: lines(v.classTimes), experience: lines(v.experience), laptop: lines(v.laptop) };
    const { error } = await sb.from("site_content").upsert({ key: "training", value });
    setSaving(false);
    if (error) toast(friendlyError(error)); else { toast("Training centre details saved"); refreshContent("settings"); }
  };
  return (
    <Panel title="Training centre" hint="Shown on the /training page.">
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <label className="flex items-start gap-3 border-l-2 border-plum bg-paper-2 p-4 text-sm sm:col-span-2">
          <input type="checkbox" checked={v.open} onChange={set("open")} className="mt-0.5 h-5 w-5 accent-[rgb(var(--plum))]" />
          <span><strong className="text-base">Taking registrations</strong><span className="block text-ink-2">Untick to close registration for every course. Each course can also be closed on its own below.</span></span>
        </label>
        <Field label="Centre name"><input className="field" required maxLength={80} value={v.name ?? ""} onChange={set("name")} /></Field>
        <Field label="Phone or WhatsApp for enquiries" optional hint="Leave empty to use the church's main number"><input className="field" type="tel" maxLength={40} value={v.enquiries ?? ""} onChange={set("enquiries")} /></Field>
        <Field label="Where classes hold" optional className="sm:col-span-2"><input className="field" maxLength={160} value={v.venue ?? ""} onChange={set("venue")} placeholder="e.g. Church annex, 5 Olateru Street" /></Field>
        <p className="text-sm font-semibold sm:col-span-2">Choices on the registration form <span className="font-normal text-ink-2">(one per line; leave a box empty to drop that question)</span></p>
        <Field label="When can you attend?"><textarea className="field resize-y" rows={4} value={v.classTimes} onChange={set("classTimes")} /></Field>
        <Field label="How comfortable are you with computers?"><textarea className="field resize-y" rows={4} value={v.experience} onChange={set("experience")} /></Field>
        <Field label="Do you have a laptop to bring?"><textarea className="field resize-y" rows={4} value={v.laptop} onChange={set("laptop")} /></Field>
        <SaveBar saving={saving} className="sm:col-span-2" />
      </form>
    </Panel>
  );
}

function CourseForm({ initial, isNew, takenIds, onSave, onCancel, saving }) {
  const [f, setF] = useState({ ...initial, covers: (initial.covers ?? []).join("\n") });
  const [idTouched, setIdTouched] = useState(false);
  const set = (k) => (e) => setF((x) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    const next = { ...x, [k]: val };
    if (k === "name" && isNew && !idTouched) next.id = slug(val);
    return next;
  });
  const submit = (e) => {
    e.preventDefault();
    if (isNew && takenIds.includes(f.id)) { toast("Another course already uses that web address. Change it slightly."); return; }
    onSave({ ...f, name: f.name.trim(), summary: f.summary?.trim() || null, duration: f.duration?.trim() || null, fee: f.fee?.trim() || null, covers: lines(f.covers) });
  };
  return (
    <form onSubmit={submit} className="grid gap-4 border-l-2 border-plum bg-paper-2 p-5 sm:grid-cols-2">
      <Field label="Course name"><input className="field" required minLength={2} maxLength={80} value={f.name} onChange={set("name")} autoFocus /></Field>
      <Field label="Web address" hint={isNew ? `nbbcil.org/training?course=${f.id || "…"}` : "Can't be changed once people may have registered"}>
        <input className="field font-mono text-sm" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={60} value={f.id} disabled={!isNew}
          onChange={(e) => { setIdTouched(true); setF((x) => ({ ...x, id: slug(e.target.value) })); }} />
      </Field>
      <Field label="Short description" className="sm:col-span-2"><textarea className="field resize-y" rows={2} maxLength={300} value={f.summary ?? ""} onChange={set("summary")} /></Field>
      <Field label="Duration" optional><input className="field" maxLength={60} value={f.duration ?? ""} onChange={set("duration")} placeholder="e.g. 8 weeks" /></Field>
      <Field label="Fee" optional><input className="field" maxLength={60} value={f.fee ?? ""} onChange={set("fee")} placeholder="e.g. ₦25,000" /></Field>
      <Field label="What it covers" optional hint="One topic per line" className="sm:col-span-2"><textarea className="field resize-y" rows={4} value={f.covers} onChange={set("covers")} /></Field>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={f.open} onChange={set("open")} className="mt-0.5 h-4 w-4 accent-[rgb(var(--plum))]" /><span><strong>Taking registrations</strong><span className="block text-ink-2">Untick to show it as closed</span></span></label>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={f.published} onChange={set("published")} className="mt-0.5 h-4 w-4 accent-[rgb(var(--plum))]" /><span><strong>Show on the website</strong><span className="block text-ink-2">Untick to hide it completely</span></span></label>
      <SaveBar saving={saving} onCancel={onCancel} label={isNew ? "Add course" : "Save changes"} className="sm:col-span-2" />
    </form>
  );
}

export default function TrainingEditor({ sb }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // course id, or "new"
  const [saving, setSaving] = useState(false);
  const [confirm, dialog] = useConfirm();

  const load = useCallback(async () => {
    const { data, error } = await sb.from("courses").select("*").order("sort").order("name");
    setError(error ? friendlyError(error) : null); setRows(data ?? []);
  }, [sb]);
  useEffect(() => { load(); }, [load]);
  const changed = (msg) => { toast(msg); load(); refreshContent("courses"); };

  const save = async (f) => {
    setSaving(true);
    const { updated_at: _u, updated_by: _b, ...fields } = f; // eslint-disable-line no-unused-vars
    const { error } = editing === "new"
      ? await sb.from("courses").insert({ ...fields, sort: Math.max(0, ...(rows ?? []).map((r) => r.sort)) + 1 })
      : await sb.from("courses").update(fields).eq("id", f.id);
    setSaving(false);
    if (error) { toast(friendlyError(error)); return; }
    setEditing(null); changed(editing === "new" ? "Course added" : "Course updated");
  };
  const move = async (i, dir) => {
    const a = rows[i], b = rows[i + dir];
    // give every course a distinct position, then swap the two
    const order = rows.map((r, n) => ({ id: r.id, sort: n + 1 }));
    order[i].sort = i + dir + 1; order[i + dir].sort = i + 1;
    const results = await Promise.all(order.filter((o, n) => o.sort !== rows[n].sort).map((o) => sb.from("courses").update({ sort: o.sort }).eq("id", o.id)));
    const err = results.find((r) => r.error)?.error;
    if (err) toast(friendlyError(err)); else changed(`Moved ${a.name} ${dir < 0 ? "above" : "below"} ${b.name}`);
  };
  const remove = async (r) => {
    if (!(await confirm(`Delete the ${r.name} course? This can't be undone. Existing registrations keep the course name. To hide it instead, edit it and untick "Show on the website".`))) return;
    const { error } = await sb.from("courses").delete().eq("id", r.id);
    if (error) toast(friendlyError(error)); else changed("Course deleted");
  };

  const iconBtn = "grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5 disabled:opacity-30";
  return (
    <div className="grid gap-10">
      <CentreSettings sb={sb} />
      <Panel title="Courses" hint="Shown on /training in this order, and offered in the registration form while taking registrations.">
        {dialog}
        {error && <p role="alert" className="mb-4 border-l-2 border-plum bg-paper-2 p-4">{error}</p>}
        <button type="button" onClick={() => setEditing("new")} className="btn-primary mb-5 !min-h-[44px]"><PiPlus aria-hidden className="h-4 w-4" /> Add course</button>
        {editing === "new" && <div className="mb-6"><CourseForm isNew initial={{ id: "", name: "", summary: "", duration: "", fee: "", covers: [], open: true, published: true }} takenIds={(rows ?? []).map((r) => r.id)} onSave={save} onCancel={() => setEditing(null)} saving={saving} /></div>}
        {rows === null ? <p className="text-ink-2" aria-busy="true">Loading…</p> : !rows.length ? <p className="border-t hairline py-8 text-ink-2">No courses yet.</p> : (
          <ul className="border-t hairline">
            {rows.map((r, i) => (
              <li key={r.id} className="border-b hairline py-4">
                {editing === r.id ? <CourseForm initial={r} takenIds={[]} onSave={save} onCancel={() => setEditing(null)} saving={saving} /> : (
                  <div className="flex flex-wrap items-start gap-x-6 gap-y-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{r.name} {!r.published && <Badge>Hidden</Badge>} {!r.open && <Badge>Closed</Badge>}</p>
                      {r.summary && <p className="text-sm text-ink-2">{r.summary}</p>}
                      <p className="mt-1 text-sm text-ink-2">{[r.duration, r.fee, r.covers.length ? `${r.covers.length} topic${r.covers.length === 1 ? "" : "s"}` : null].filter(Boolean).join(" · ") || <em>No duration or fee yet</em>}</p>
                    </div>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className={iconBtn} aria-label={`Move ${r.name} up`} title="Move up"><PiArrowUp aria-hidden className="h-5 w-5" /></button>
                      <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} className={iconBtn} aria-label={`Move ${r.name} down`} title="Move down"><PiArrowDown aria-hidden className="h-5 w-5" /></button>
                      <button type="button" onClick={() => setEditing(r.id)} className={iconBtn} aria-label={`Edit ${r.name}`} title="Edit"><PiPencilSimple aria-hidden className="h-5 w-5" /></button>
                      <button type="button" onClick={() => remove(r)} className={`${iconBtn} text-[#b42318] dark:text-[#ff9b8f]`} aria-label={`Delete ${r.name}`} title="Delete"><PiTrash aria-hidden className="h-5 w-5" /></button>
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
