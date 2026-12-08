import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PiCheckCircle, PiEnvelopeSimple, PiCloudCheck, PiWarningCircle, PiArrowsClockwise } from "react-icons/pi";
import { useAuth } from "../lib/auth";
import { friendlyError, supabaseConfigured } from "../lib/supabase";
import { usePageMeta } from "../lib/hooks";
import { PageHeader } from "../components/ui";
import { toast } from "../components/Toast";
import { useSignOut } from "../components/AccountMenu";

function SignIn() {
  const { signIn, verifyCode } = useAuth();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [state, setState] = useState({ status: "idle", error: null });
  const [check, setCheck] = useState({ status: "idle", error: null });
  const submitCode = async (e) => {
    e.preventDefault();
    setCheck({ status: "checking", error: null });
    const error = await verifyCode(email.trim(), code.replace(/\D/g, ""));
    // On success the auth listener swaps this screen for the signed-in one.
    setCheck(error ? { status: "idle", error: "That code didn't work. Check it against the latest email, or request a new one." } : { status: "done", error: null });
  };
  const submit = async (e) => {
    e.preventDefault();
    setState({ status: "sending", error: null });
    const error = await signIn(email.trim());
    setState(error ? { status: "idle", error: friendlyError(error) } : { status: "sent", error: null });
  };
  if (state.status === "sent") {
    return (
      <div role="status" className="flex gap-4 border-l-2 border-plum bg-paper-2 p-6">
        <PiEnvelopeSimple aria-hidden className="mt-1 h-6 w-6 shrink-0 text-plum" />
        <div>
          <p className="font-display text-display-s">Check your email.</p>
          <p className="mt-1 text-ink-2">We sent a sign-in link and a code to <strong className="text-ink">{email}</strong>. Tap the link, or type the code here. Both expire in an hour.</p>
          <form onSubmit={submitCode} className="mt-5 flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="acc-code" className="field-label">Code from the email</label>
              <input id="acc-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,12}" required value={code}
                onChange={(e) => setCode(e.target.value)} className="field w-44 text-center font-mono text-lg tracking-[0.3em]" />
            </div>
            <button type="submit" disabled={check.status === "checking"} className="btn-primary">{check.status === "checking" ? "Checking…" : "Sign in"}</button>
          </form>
          {check.error && <p role="alert" className="mt-3 text-sm font-semibold text-[#b42318] dark:text-[#ff9b8f]">{check.error}</p>}
          <button type="button" onClick={() => { setState({ status: "idle", error: null }); setCode(""); setCheck({ status: "idle", error: null }); }} className="mt-4 text-sm font-semibold underline underline-offset-4">Use a different email</button>
        </div>
      </div>
    );
  }
  return (
    <div className="grid gap-14 lg:grid-cols-12">
      <form onSubmit={submit} className="max-w-md lg:col-span-6">
        <h2 className="font-display text-display-s">Sign in or create an account</h2>
        <p className="mt-2 text-ink-2"><strong className="text-ink">New here?</strong> Use this same form. There&rsquo;s nothing separate to register: your account is created the first time you sign in.</p>
        <label htmlFor="acc-email" className="field-label mt-6">Your email address</label>
        <input id="acc-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
        {state.error && <p role="alert" className="mt-3 text-sm font-semibold text-[#b42318] dark:text-[#ff9b8f]">{state.error}</p>}
        <button type="submit" disabled={state.status === "sending"} className="btn-primary mt-6">{state.status === "sending" ? "Sending…" : "Email me a sign-in link"}</button>
      </form>
      <div className="lg:col-span-6">
        <h2 className="eyebrow mb-4">How it works</h2>
        <ol className="grid gap-5">
          {[
            ["Enter your email", "The same steps whether it's your first time or you're coming back."],
            ["Open the email we send you", "It comes from New Birth Baptist Church. Check spam if it doesn't arrive within a few minutes."],
            ["Tap the link, or type the code", "Either one signs you in. No password to create or remember."],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-4">
              <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-plum font-semibold text-plum">{i + 1}</span>
              <span><span className="block font-semibold">{t}</span><span className="block text-sm text-ink-2">{d}</span></span>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-sm text-ink-2">To sign out later, use <strong className="text-ink">Sign out</strong> on this page, or tap your initial at the top of any page.</p>
      </div>
    </div>
  );
}

function SyncBadge() {
  const { sync } = useAuth();
  if (sync.status === "syncing") return <span className="inline-flex items-center gap-2 text-sm text-ink-2"><PiArrowsClockwise aria-hidden className="h-4 w-4 animate-spin" /> Syncing your Bible study…</span>;
  if (sync.status === "error") return <span className="inline-flex items-center gap-2 text-sm text-[#b42318] dark:text-[#ff9b8f]"><PiWarningCircle aria-hidden className="h-4 w-4" /> Couldn&rsquo;t sync. Your notes are still safe on this device.</span>;
  if (sync.status === "synced") return <span className="inline-flex items-center gap-2 text-sm text-ink-2"><PiCloudCheck aria-hidden className="h-4 w-4 text-plum" /> Bible study synced {sync.at?.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>;
  return null;
}

function Signedin() {
  const { user, profile, isStaff, signOut, client, refreshProfile } = useAuth();
  const doSignOut = useSignOut();
  const [name, setName] = useState(profile?.display_name ?? "");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => setName(profile?.display_name ?? ""), [profile?.display_name]);
  const saveName = async (e) => {
    e.preventDefault();
    const { error } = await client().from("profiles").update({ display_name: name.trim() || null }).eq("id", user.id);
    if (error) toast(friendlyError(error)); else { toast("Name saved"); refreshProfile(); }
  };
  const deleteAccount = async () => {
    setBusy(true);
    const { error } = await client().rpc("delete_my_account");
    if (error) { toast(friendlyError(error)); setBusy(false); return; }
    await signOut();
    toast("Your account and its data have been deleted");
  };
  return (
    <div className="grid gap-14 lg:grid-cols-12">
      <div className="space-y-10 lg:col-span-7">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-4 border hairline p-5">
            <p className="flex min-w-0 items-center gap-2 font-semibold"><PiCheckCircle aria-hidden className="h-5 w-5 shrink-0 text-plum" /> <span className="min-w-0 break-words">Signed in as {user.email}</span></p>
            <button type="button" onClick={doSignOut} className="btn-outline shrink-0">Sign out</button>
          </div>
          <div className="mt-2"><SyncBadge /></div>
          <p className="mt-4 max-w-prose text-ink-2">Your highlights, notes, bookmarks, collections and reading plans now follow you to any device where you sign in. <Link to="/bible/saved" className="font-semibold text-plum underline underline-offset-4">See My Bible</Link>.</p>
        </div>
        <form onSubmit={saveName} className="max-w-md">
          <label htmlFor="acc-name" className="field-label">Your name (optional)</label>
          <div className="flex gap-2">
            <input id="acc-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="field" autoComplete="name" />
            <button className="btn-outline shrink-0">Save</button>
          </div>
        </form>
        {isStaff && (
          <div className="border-l-2 border-plum pl-5">
            <p className="font-semibold">You have {profile.role} access.</p>
            <Link to="/staff" className="link-arrow mt-2">Open the staff area</Link>
          </div>
        )}
      </div>
      <div className="lg:col-span-5">
        <div className="border hairline p-6">
          <h2 className="font-display text-display-s">Delete my account</h2>
          <p className="mt-2 text-sm text-ink-2">This permanently deletes your account, your synced Bible study, and any prayer requests or registrations you made while signed in. Notes saved on this device stay on this device.</p>
          <label htmlFor="acc-del" className="field-label mt-5">Type DELETE to confirm</label>
          <input id="acc-del" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="field" autoComplete="off" />
          <button type="button" disabled={confirm !== "DELETE" || busy} onClick={deleteAccount} className="btn mt-4 bg-[#b42318] text-white hover:bg-[#8f1c13] disabled:opacity-40">{busy ? "Deleting…" : "Delete my account"}</button>
        </div>
      </div>
    </div>
  );
}

export default function Account() {
  usePageMeta({ title: "Your account", description: "Sign in to sync your Bible highlights, notes and reading plans across devices.", path: "/account" });
  const { ready, loading, user, profile, start } = useAuth();
  useEffect(() => { start(); }, [start]);
  return (
    <>
      <PageHeader eyebrow="Member account" title={user ? <>Welcome{profile?.display_name ? `, ${profile.display_name.split(" ")[0]}` : ""}<em>.</em></> : <>Keep your study <em>with you</em>.</>}
        lede={user ? "Manage your sign-in and synced Bible study." : "Everything on this site works without an account. Sign in only if you'd like your Bible highlights, notes and plans on all your devices."} />
      <section className="container-site pb-section">
        {!supabaseConfigured ? (
          <p className="max-w-prose border-l-2 border-plum bg-paper-2 p-6 text-ink-2">Member accounts aren&rsquo;t switched on yet. Your Bible study is saved on this device, and you can back it up from <Link to="/bible/saved" className="font-semibold text-plum underline">My Bible</Link>.</p>
        ) : !ready || loading ? (
          <p className="text-ink-2" aria-busy="true">Loading…</p>
        ) : user ? <Signedin /> : <SignIn />}
        <p className="mt-16 max-w-prose text-xs text-ink-2">We store your email address and, if you sign in, your Bible study, only to provide this service. Prayer requests and registrations are deleted automatically after 90 and 180 days. You can delete your account at any time.</p>
      </section>
    </>
  );
}
