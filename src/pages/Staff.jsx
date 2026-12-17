// Staff area: moderation, follow-up, registrations, team roles, audit log.
// The page checks roles for convenience; the database enforces them (Row-Level Security).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PiDownloadSimple } from "react-icons/pi";
import { useAuth } from "../lib/auth";
import { friendlyError, supabaseConfigured } from "../lib/supabase";
import { usePageMeta } from "../lib/hooks";
import { toast } from "../components/Toast";
import EventsEditor from "../components/staff/EventsEditor";
import TrainingEditor from "../components/staff/TrainingEditor";

const when = (iso) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function useQuery(run, deps) {
  const [s, setS] = useState({ loading: true, data: null, error: null });
  const reload = useCallback(async () => {
    setS((x) => ({ ...x, loading: true }));
    const { data, error } = await run();
    setS({ loading: false, data, error: error ? friendlyError(error) : null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { reload(); }, [reload]);
  return { ...s, reload };
}

function Empty({ children }) { return <p className="border-t hairline py-8 text-ink-2">{children}</p>; }
function Err({ msg }) { return msg ? <p role="alert" className="border-l-2 border-plum bg-paper-2 p-4">{msg}</p> : null; }

function Overview({ sb, setTab }) {
  const q = useQuery(() => sb.rpc("staff_counts"), [sb]);
  const c = q.data ?? {};
  const tiles = [
    ["pending_wall", "Wall posts awaiting review", "wall"],
    ["private_new", "New private requests", "private"],
    ["followups", "People asking for follow-up", "private"],
    ["registrations_new", "New registrations", "registrations"],
  ];
  return (
    <>
      <Err msg={q.error} />
      <ul className="grid gap-px overflow-hidden border hairline bg-line/10 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(([k, label, tab]) => (
          <li key={k} className="bg-paper">
            <button type="button" onClick={() => setTab(tab)} className="block w-full p-6 text-left hover:bg-ink/[0.03]">
              <span className="block font-display text-[3rem] leading-none tabular-nums">{q.loading ? "–" : c[k] ?? 0}</span>
              <span className="mt-2 block text-sm text-ink-2">{label}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function WallQueue({ sb }) {
  const q = useQuery(() => sb.from("prayer_requests").select("id, created_at, body, display_name").eq("visibility", "wall").eq("status", "pending").order("created_at"), [sb]);
  const act = async (id, status) => {
    const { error } = await sb.from("prayer_requests").update({ status }).eq("id", id);
    if (error) toast(friendlyError(error)); else { toast(status === "approved" ? "Published to the wall" : "Not published"); q.reload(); }
  };
  if (q.loading) return <p className="text-ink-2">Loading…</p>;
  return (
    <>
      <Err msg={q.error} />
      {!q.data?.length ? <Empty>Nothing waiting. Every wall request has been reviewed.</Empty> : (
        <ul className="border-t hairline">
          {q.data.map((r) => (
            <li key={r.id} className="grid gap-4 border-b hairline py-6 md:grid-cols-12">
              <div className="md:col-span-8">
                <p className="whitespace-pre-wrap text-lg">{r.body}</p>
                <p className="mt-2 text-sm text-ink-2">{r.display_name || "No name"} · {when(r.created_at)} · consented to publish</p>
              </div>
              <div className="flex flex-wrap items-start gap-2 md:col-span-4 md:justify-end">
                <button type="button" onClick={() => act(r.id, "approved")} className="btn-primary !min-h-[40px]">Publish</button>
                <button type="button" onClick={() => act(r.id, "rejected")} className="btn-outline !min-h-[40px]">Don&rsquo;t publish</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function PrivateRequests({ sb }) {
  const [show, setShow] = useState("pending");
  const q = useQuery(() => sb.from("prayer_requests").select("id, created_at, body, visibility, wants_followup, contact, status")
    .in("status", show === "pending" ? ["pending", "approved"] : ["answered", "archived", "rejected"]).order("created_at", { ascending: false }).limit(200), [sb, show]);
  const items = (q.data ?? []).filter((r) => show !== "pending" || r.visibility === "private" || r.wants_followup);
  const act = async (id, status) => {
    const { error } = await sb.from("prayer_requests").update({ status }).eq("id", id);
    if (error) toast(friendlyError(error)); else { toast(status === "answered" ? "Marked as prayed for" : "Archived"); q.reload(); }
  };
  return (
    <>
      <div role="group" aria-label="Show" className="mb-6 flex gap-2">
        {[["pending", "To pray for"], ["done", "Done"]].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={show === k} onClick={() => setShow(k)} className={`min-h-[40px] rounded-full border px-4 text-sm font-semibold ${show === k ? "border-ink bg-ink text-paper" : "border-ink/20"}`}>{l}</button>
        ))}
      </div>
      <Err msg={q.error} />
      {q.loading ? <p className="text-ink-2">Loading…</p> : !items.length ? <Empty>No requests here.</Empty> : (
        <ul className="border-t hairline">
          {items.map((r) => (
            <li key={r.id} className="grid gap-4 border-b hairline py-6 md:grid-cols-12">
              <div className="md:col-span-8">
                <p className="whitespace-pre-wrap text-lg">{r.body}</p>
                <p className="mt-2 text-sm text-ink-2">{when(r.created_at)} · {r.visibility === "wall" ? "also on the wall" : "private"}{r.status !== "pending" ? ` · ${r.status}` : ""}</p>
                {r.wants_followup && <p className="mt-2 inline-block rounded-sm bg-plum/10 px-2 py-1 text-sm font-semibold text-plum">Asked for follow-up: {r.contact}</p>}
              </div>
              {show === "pending" && (
                <div className="flex flex-wrap items-start gap-2 md:col-span-4 md:justify-end">
                  <button type="button" onClick={() => act(r.id, "answered")} className="btn-primary !min-h-[40px]">Prayed for</button>
                  <button type="button" onClick={() => act(r.id, "archived")} className="btn-outline !min-h-[40px]">Archive</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// What a registration is for, and a training registrant's answers in words.
const forLabel = (r) => (r.kind === "first_visit" ? "First visits" : r.kind === "training" ? `Training: ${r.event_title}` : r.event_title);
const detailsText = (r) => (r.details ? [r.details.time, r.details.experience, r.details.laptop && `Laptop: ${r.details.laptop}`].filter(Boolean).join(" · ") : "");
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
function Registrations({ sb }) {
  const q = useQuery(() => sb.from("registrations").select("id, created_at, kind, event_title, event_date, full_name, email, phone, party_size, notes, details, status").order("created_at", { ascending: false }).limit(1000), [sb]);
  const [filter, setFilter] = useState("all");
  const groups = useMemo(() => [...new Set((q.data ?? []).map(forLabel))], [q.data]);
  const rows = (q.data ?? []).filter((r) => filter === "all" || forLabel(r) === filter);
  const total = rows.reduce((n, r) => n + (r.status === "cancelled" ? 0 : r.party_size), 0);
  const setStatus = async (id, status) => {
    const { error } = await sb.from("registrations").update({ status }).eq("id", id);
    if (error) toast(friendlyError(error)); else q.reload();
  };
  const exportCsv = () => {
    const head = ["Registered", "Type", "Event or course", "Date", "Name", "Email", "Phone", "People", "Details", "Notes", "Status"];
    const lines = rows.map((r) => [r.created_at, r.kind, r.event_title, r.event_date, r.full_name, r.email, r.phone, r.party_size, detailsText(r), r.notes, r.status].map(csvCell).join(","));
    const url = URL.createObjectURL(new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `registrations-${filter === "all" ? "all" : filter.replace(/\W+/g, "-").toLowerCase()}.csv` });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <label htmlFor="reg-filter" className="field-label">Show</label>
          <select id="reg-filter" value={filter} onChange={(e) => setFilter(e.target.value)} className="field !min-h-[44px] !py-2">
            <option value="all">All registrations</option>
            {groups.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-ink-2">{rows.length} registrations · {total} people expected</span>
          <button type="button" onClick={exportCsv} disabled={!rows.length} className="btn-outline !min-h-[44px] disabled:opacity-40"><PiDownloadSimple aria-hidden className="h-4 w-4" /> Export CSV</button>
        </div>
      </div>
      <Err msg={q.error} />
      {q.loading ? <p className="text-ink-2">Loading…</p> : !rows.length ? <Empty>No registrations yet.</Empty> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
            <caption className="sr-only">Registrations</caption>
            <thead><tr className="border-b-2 border-ink">{["Name", "Contact", "For", "People", "Notes", "Status"].map((h) => <th key={h} scope="col" className="py-2 pr-4 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b hairline align-top">
                  <td className="py-3 pr-4 font-semibold">{r.full_name}<span className="block text-xs font-normal text-ink-2">{when(r.created_at)}</span></td>
                  <td className="py-3 pr-4">{r.email && <a className="block underline" href={`mailto:${r.email}`}>{r.email}</a>}{r.phone && <a className="block underline" href={`tel:${r.phone}`}>{r.phone}</a>}</td>
                  <td className="py-3 pr-4">{r.kind === "first_visit" ? "First visit" : r.kind === "training" ? <>{r.event_title}<span className="block text-xs text-ink-2">Training course</span></> : r.event_title}</td>
                  <td className="py-3 pr-4 tabular-nums">{r.party_size}</td>
                  <td className="py-3 pr-4 text-ink-2">{detailsText(r) && <span className="block text-ink">{detailsText(r)}</span>}{r.notes}</td>
                  <td className="py-3">
                    <label className="sr-only" htmlFor={`st-${r.id}`}>Status for {r.full_name}</label>
                    <select id={`st-${r.id}`} value={r.status} onChange={(e) => setStatus(r.id, e.target.value)} className="rounded border border-ink/20 bg-transparent px-2 py-1">
                      <option value="new">New</option><option value="contacted">Contacted</option><option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Team({ sb, me }) {
  const q = useQuery(() => sb.rpc("team_directory"), [sb]);
  const change = async (id, role) => {
    const { error } = await sb.rpc("set_role", { target: id, new_role: role });
    if (error) toast(/last admin/i.test(error.message) ? "You're the last admin. Appoint another admin first." : friendlyError(error)); else { toast("Role updated"); q.reload(); }
  };
  return (
    <>
      <p className="mb-6 max-w-prose text-sm text-ink-2">People appear here after they sign in once at /account. Moderators can review prayer requests and registrations, and edit events and the training centre; admins can also manage roles and read the audit log.</p>
      <Err msg={q.error} />
      {q.loading ? <p className="text-ink-2">Loading…</p> : (
        <ul className="border-t hairline">
          {(q.data ?? []).map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-4 border-b hairline py-4">
              <span><span className="font-semibold">{p.display_name || p.email}</span>{p.display_name && <span className="block text-sm text-ink-2">{p.email}</span>}</span>
              <span>
                <label className="sr-only" htmlFor={`role-${p.id}`}>Role for {p.email}</label>
                <select id={`role-${p.id}`} value={p.role} onChange={(e) => change(p.id, e.target.value)} className="rounded border border-ink/20 bg-transparent px-2 py-1.5">
                  <option value="member">Member</option><option value="moderator">Moderator</option><option value="admin">Admin</option>
                </select>
                {p.id === me && <span className="ml-2 text-xs text-ink-2">(you)</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Audit({ sb }) {
  const q = useQuery(() => sb.from("audit_log").select("id, at, actor, action, target_table, target_id, detail").order("at", { ascending: false }).limit(200), [sb]);
  const team = useQuery(() => sb.rpc("team_directory"), [sb]);
  const who = (id) => (id ? team.data?.find((p) => p.id === id)?.email ?? "a former account" : "system");
  return (
    <>
      <Err msg={q.error} />
      {q.loading ? <p className="text-ink-2">Loading…</p> : !q.data?.length ? <Empty>No actions recorded yet.</Empty> : (
        <ol className="border-t hairline font-mono text-sm">
          {q.data.map((a) => (
            <li key={a.id} className="grid gap-1 border-b hairline py-3 sm:grid-cols-[11rem_1fr]">
              <span className="text-ink-2">{when(a.at)}</span>
              <span><strong>{a.action.replace(/_/g, " ")}</strong> {a.target_table ? `· ${a.target_table}` : ""} {a.detail ? `· ${JSON.stringify(a.detail)}` : ""}<span className="block text-xs text-ink-2">by {who(a.actor)}</span></span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

export default function Staff() {
  usePageMeta({ title: "Staff", path: "/staff" });
  const { ready, loading, user, profile, isStaff, isAdmin, start, client } = useAuth();
  const [tab, setTab] = useState("overview");
  useEffect(() => { start(); }, [start]);
  useEffect(() => {
    let m = document.querySelector('meta[name="robots"]');
    if (!m) { m = Object.assign(document.createElement("meta"), { name: "robots" }); document.head.appendChild(m); }
    m.content = "noindex";
    return () => m.remove();
  }, []);

  const tabs = [["overview", "Overview"], ["wall", "Prayer wall"], ["private", "Prayer & follow-up"], ["registrations", "Registrations"], ["events", "Events"], ["training", "Training centre"], ...(isAdmin ? [["team", "Team"], ["audit", "Audit log"]] : [])];
  const sb = client();

  let body;
  if (!supabaseConfigured) body = <p className="text-ink-2">The staff area isn&rsquo;t switched on yet.</p>;
  else if (!ready || loading || (user && !profile)) body = <p className="text-ink-2" aria-busy="true">Loading…</p>;
  else if (!user) body = <p>Please <Link to="/account" className="font-semibold text-plum underline">sign in</Link> first.</p>;
  else if (!isStaff) body = <p className="max-w-prose text-ink-2">Your account doesn&rsquo;t have staff access. If you should, ask a church admin to give you the moderator role.</p>;
  else body = (
    <>
      <div role="tablist" aria-label="Staff sections" className="mb-10 flex gap-1 overflow-x-auto border-b hairline [scrollbar-width:none]">
        {tabs.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)}
            className={`relative min-h-[48px] whitespace-nowrap px-3 font-semibold ${tab === k ? "text-ink after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-plum" : "text-ink-2 hover:text-ink"}`}>{l}</button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === "overview" && <Overview sb={sb} setTab={setTab} />}
        {tab === "wall" && <WallQueue sb={sb} />}
        {tab === "private" && <PrivateRequests sb={sb} />}
        {tab === "registrations" && <Registrations sb={sb} />}
        {tab === "events" && <EventsEditor sb={sb} />}
        {tab === "training" && <TrainingEditor sb={sb} />}
        {tab === "team" && isAdmin && <Team sb={sb} me={user.id} />}
        {tab === "audit" && isAdmin && <Audit sb={sb} />}
      </div>
    </>
  );

  return (
    <section className="container-site pb-section pt-12 md:pt-16">
      <p className="eyebrow mb-4">Staff</p>
      <h1 className="text-display-l">Church dashboard</h1>
      {profile && isStaff && <p className="mt-3 text-ink-2">Signed in as {user.email} · {profile.role}</p>}
      <div className="mt-10">{body}</div>
      <p className="mt-16 max-w-prose text-xs text-ink-2">Prayer requests are sensitive personal information. Please don&rsquo;t copy them outside this dashboard, and treat follow-up contact details in confidence.</p>
    </section>
  );
}
