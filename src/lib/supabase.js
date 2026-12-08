// Supabase connection: loaded only when a feature needs it, so ordinary visitors
// never download the client library.
//
// Configure with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (Netlify environment
// variables). The anon key is public by design: Row-Level Security in the database
// decides what each person can read or write. Never put the service-role key here.

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** True when the community features (prayer wall, registrations, accounts, staff) are switched on. */
export const supabaseConfigured = Boolean(URL && KEY);

let clientPromise = null;
/** The Supabase client (lazy-loaded). Resolves to null if not configured. */
export function getSupabase() {
  if (!supabaseConfigured) return Promise.resolve(null);
  clientPromise ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(URL, KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
    })
  );
  return clientPromise;
}

/** Has this browser signed in before? (Lets us restore a session without loading the library for everyone.) */
export function hasStoredSession() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith("sb-") && k.endsWith("-auth-token")) return true;
    }
  } catch { /* storage blocked */ }
  return false;
}

/** Turn a Supabase/PostgREST error into words a visitor can act on. */
export function friendlyError(error) {
  if (!error) return null;
  const msg = String(error.message ?? error);
  if (/Failed to fetch|NetworkError|network/i.test(msg)) return "We couldn't reach the server. Please check your connection and try again.";
  if (/rate limit|too many/i.test(msg)) return "Too many attempts. Please wait a minute and try again.";
  if (/violates check constraint/i.test(msg)) return "Something in the form isn't quite right. Please check it and try again.";
  if (/permission denied|42501/i.test(msg)) return "You don't have permission to do that.";
  return "Something went wrong. Please try again.";
}

/** A stable, anonymous id for this device (used only so "I'm praying" counts once). */
export function deviceId() {
  const k = "nbbc-device-id";
  try {
    let id = localStorage.getItem(k);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(k, id); }
    return id;
  } catch { return crypto.randomUUID(); }
}
