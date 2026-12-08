// Member sign-in (passwordless email link) and Bible-study sync.
// The Supabase library is loaded only for people who sign in or have signed in before.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { getSupabase, hasStoredSession, supabaseConfigured } from "./supabase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ ready: !supabaseConfigured, loading: false, user: null, profile: null });
  const [sync, setSync] = useState({ status: "idle", at: null });
  const started = useRef(false);
  const client = useRef(null);

  const loadProfile = useCallback(async (sb, user) => {
    if (!user) return null;
    const { data } = await sb.from("profiles").select("id, display_name, role").eq("id", user.id).maybeSingle();
    return data;
  }, []);

  /** Load the client and current session (idempotent). Pages that need accounts call this. */
  const start = useCallback(async () => {
    if (!supabaseConfigured) return null;
    if (started.current) return client.current;
    started.current = true;
    setState((s) => ({ ...s, loading: true }));
    const sb = await getSupabase();
    client.current = sb;
    const { data } = await sb.auth.getSession();
    const user = data.session?.user ?? null;
    setState({ ready: true, loading: false, user, profile: await loadProfile(sb, user) });
    sb.auth.onAuthStateChange(async (_event, session) => {
      const u = session?.user ?? null;
      setState({ ready: true, loading: false, user: u, profile: await loadProfile(sb, u) });
    });
    return sb;
  }, [loadProfile]);

  // Restore a session automatically only for browsers that signed in before (or are returning from the email link).
  useEffect(() => {
    if (supabaseConfigured && (hasStoredSession() || /[?&]code=/.test(location.search))) start();
    else setState((s) => ({ ...s, ready: true }));
  }, [start]);

  // Study sync while signed in
  useEffect(() => {
    const user = state.user;
    const sb = client.current;
    if (!user || !sb) return;
    let timer, cancelled = false, applying = false, unsub = () => {}, study;
    const push = async () => {
      setSync({ status: "syncing", at: null });
      const { error } = await sb.from("study_data").upsert({ user_id: user.id, data: study.get(), updated_at: new Date().toISOString() });
      if (!cancelled) setSync(error ? { status: "error", at: null } : { status: "synced", at: new Date() });
    };
    (async () => {
      setSync({ status: "syncing", at: null });
      // Loaded only for signed-in members, keeping the Bible code out of everyone else's download.
      const [{ study: st }, { mergeStudy }] = await Promise.all([import("./study"), import("./syncMerge")]);
      study = st;
      if (cancelled) return;
      const { data, error } = await sb.from("study_data").select("data").eq("user_id", user.id).maybeSingle();
      if (cancelled) return;
      if (error) { setSync({ status: "error", at: null }); return; }
      applying = true;
      study.replace(mergeStudy(study.get(), data?.data ?? null));
      applying = false;
      await push();
      unsub = study.subscribe(() => {
        if (applying) return;
        clearTimeout(timer);
        timer = setTimeout(push, 1500);
      });
    })();
    return () => { cancelled = true; clearTimeout(timer); unsub(); };
  }, [state.user]);

  const signIn = useCallback(async (email) => {
    const sb = await start();
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/account` } });
    return error;
  }, [start]);

  // The same email carries a code, for when the link opens in another browser (e.g. the
  // Gmail app's own) instead of the one the person started in.
  const verifyCode = useCallback(async (email, token) => {
    const sb = await start();
    const { error } = await sb.auth.verifyOtp({ email, token, type: "email" });
    return error;
  }, [start]);

  const signOut = useCallback(async () => {
    const sb = await start();
    await sb.auth.signOut();
    setSync({ status: "idle", at: null });
  }, [start]);

  const refreshProfile = useCallback(async () => {
    const sb = client.current;
    if (!sb || !state.user) return;
    const p = await loadProfile(sb, state.user);
    setState((s) => ({ ...s, profile: p }));
  }, [state.user, loadProfile]);

  const isStaff = state.profile?.role === "moderator" || state.profile?.role === "admin";
  return (
    <AuthContext.Provider value={{ ...state, isStaff, isAdmin: state.profile?.role === "admin", sync, start, signIn, verifyCode, signOut, refreshProfile, client: () => client.current }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
