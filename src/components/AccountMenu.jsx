// Header entry point for member accounts: "Sign in" when signed out, an initial + menu when signed in.
import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { PiUserCircle, PiSignOut, PiBookOpenText, PiShieldCheck, PiUser } from "react-icons/pi";
import { useAuth } from "../lib/auth";
import { supabaseConfigured } from "../lib/supabase";
import { toast } from "./Toast";

export const initialOf = (profile, user) => (profile?.display_name || user?.email || "?").trim().charAt(0).toUpperCase();

/** Sign out, tell the person, and leave member-only pages. */
export function useSignOut() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return async () => {
    await signOut();
    toast("You've signed out");
    if (pathname.startsWith("/staff")) navigate("/account");
  };
}

export default function AccountMenu({ light }) {
  const { user, profile, isStaff } = useAuth();
  const doSignOut = useSignOut();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const wrap = useRef(null);
  const btn = useRef(null);
  const menuId = useId();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(() => wrap.current?.querySelector("[role=menu] a, [role=menu] button")?.focus());
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  if (!supabaseConfigured) return null;

  if (!user) {
    return (
      <Link to="/account" title="Sign in or create an account"
        className="inline-flex h-11 items-center gap-2 rounded-full px-2.5 text-[0.9375rem] font-medium transition-colors duration-300 hover:bg-black/5 dark:hover:bg-white/10 sm:px-3">
        <PiUserCircle aria-hidden className="h-6 w-6" />
        <span className="hidden xl:inline">Sign in</span>
        <span className="sr-only xl:hidden">Sign in or create an account</span>
      </Link>
    );
  }

  const item = "flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-[0.9375rem] text-ink hover:bg-ink/5 focus-visible:bg-ink/5";
  return (
    <div ref={wrap} className="relative">
      <button ref={btn} type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-controls={menuId}
        aria-label={`Your account (${user.email})`} title="Your account"
        className="grid h-11 w-11 place-items-center rounded-full">
        <span aria-hidden className={`grid h-9 w-9 place-items-center rounded-full font-semibold ${light ? "bg-cream text-[rgb(30_20_25)]" : "bg-plum text-plum-ink"}`}>
          {initialOf(profile, user)}
        </span>
      </button>
      {open && (
        <div id={menuId} role="menu" aria-label="Your account"
          className="absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-lg border hairline bg-paper py-2 text-ink shadow-xl">
          <div className="border-b hairline px-4 pb-3 pt-1">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-2">Signed in as</p>
            {profile?.display_name && <p className="mt-1 font-semibold">{profile.display_name}</p>}
            <p className="truncate text-sm text-ink-2">{user.email}</p>
          </div>
          <Link role="menuitem" to="/account" className={item}><PiUser aria-hidden className="h-5 w-5 text-plum" /> My account</Link>
          <Link role="menuitem" to="/bible/saved" className={item}><PiBookOpenText aria-hidden className="h-5 w-5 text-plum" /> My Bible</Link>
          {isStaff && <Link role="menuitem" to="/staff" className={item}><PiShieldCheck aria-hidden className="h-5 w-5 text-plum" /> Staff area</Link>}
          <div className="mt-1 border-t hairline pt-1">
            <button role="menuitem" type="button" onClick={() => { setOpen(false); doSignOut(); }} className={item}>
              <PiSignOut aria-hidden className="h-5 w-5" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
