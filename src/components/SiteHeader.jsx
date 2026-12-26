import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { PiListBold, PiXBold, PiMoon, PiSun, PiMagnifyingGlass } from "react-icons/pi";

const SiteSearch = lazy(() => import("./SiteSearch"));
import { church } from "../data/church";
import { useTheme } from "../lib/theme";
import { headerShouldAnimate } from "../lib/intro";
import { useSeason } from "../lib/season";
import { SantaHat } from "./festive";
import { useLiveService } from "../lib/useSchedule";
import AccountMenu, { initialOf, useSignOut } from "./AccountMenu";
import { useAuth } from "../lib/auth";
import { supabaseConfigured } from "../lib/supabase";

const NAV = [
  { label: "About", to: "/about-us" },
  { label: "Ministries", to: "/ministries" },
  { label: "Events", to: "/events" },
  { label: "Media", to: "/media" },
  { label: "Bible", to: "/bible" },
  { label: "Plan a visit", to: "/visit" },
];

function ThemeToggle({ className = "" }) {
  const { mode, toggle } = useTheme();
  const dark = mode === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      className={`grid h-11 w-11 place-items-center rounded-full transition-colors duration-300 hover:bg-black/5 dark:hover:bg-white/10 ${className}`}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title={dark ? "Light theme" : "Dark theme"}
    >
      {dark ? <PiSun aria-hidden className="h-5 w-5" /> : <PiMoon aria-hidden className="h-5 w-5" />}
    </button>
  );
}

/** Shown only while the Sunday or Midweek service is streaming (Lagos time). */
function LiveNow({ light }) {
  const live = useLiveService();
  if (!live) return null;
  return (
    <Link
      to="/live"
      className={`live-pill mr-1 hidden min-h-[40px] items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors sm:inline-flex ${
        light ? "border-cream/40 text-cream hover:bg-cream hover:text-[rgb(30_20_25)]" : "border-ink/20 text-ink hover:border-ink"
      }`}
    >
      <span className="live-dot" aria-hidden />
      Live now<span className="sr-only">: {live.title}, watch now</span>
    </Link>
  );
}

function Wordmark({ light }) {
  const season = useSeason();
  return (
    <Link to="/" className="group flex min-w-0 items-center gap-2.5 sm:gap-3">
      <span className="relative shrink-0">
        <img src="/assets/church/brand/nbbc-logo-96.webp" alt="" width="44" height="44" className="h-10 w-10 rounded-full bg-white md:h-11 md:w-11" />
        {season?.id === "christmas" && <SantaHat className="header-hat absolute -left-[30%] -top-[50%] w-[86%]" style={{ transform: "scaleX(-1) rotate(22deg)" }} />}
      </span>
      <span className="leading-none">
        <span className={`block font-display text-[1rem] tracking-[-0.01em] min-[375px]:text-[1.15rem] md:text-[1.3rem] ${light ? "text-cream" : "text-ink"}`}>New Birth Baptist Church</span>
        <span className={`mt-1 block whitespace-nowrap text-[0.625rem] font-semibold uppercase tracking-[0.2em] min-[375px]:text-[0.6875rem] ${light ? "text-cream/75" : "text-ink-2"}`}>Ikorodu · Lagos</span>
        <span className="sr-only">, home page</span>
      </span>
    </Link>
  );
}

/** Account section at the foot of the mobile menu. */
function MobileAccount({ open }) {
  const { user, profile, isStaff } = useAuth();
  const doSignOut = useSignOut();
  const tab = open ? 0 : -1;
  const pill = "inline-flex min-h-[44px] items-center rounded-full border border-ink/20 px-5 text-[0.9375rem] font-semibold hover:border-plum hover:text-plum";
  if (!user) {
    return (
      <div className="mt-8">
        <p className="eyebrow mb-3">Member account</p>
        <Link to="/account" tabIndex={tab} className="btn-primary">Sign in or create an account</Link>
        <p className="mt-2 text-sm text-ink-2">Keep your Bible notes and plans on every device.</p>
      </div>
    );
  }
  return (
    <div className="mt-8">
      <p className="eyebrow mb-3">Member account</p>
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-plum font-semibold text-plum-ink">{initialOf(profile, user)}</span>
        <p className="min-w-0"><span className="block font-semibold">{profile?.display_name || "Signed in"}</span><span className="block truncate text-sm text-ink-2">{user.email}</span></p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to="/account" tabIndex={tab} className={pill}>My account</Link>
        {isStaff && <Link to="/staff" tabIndex={tab} className={pill}>Staff area</Link>}
        <button type="button" tabIndex={tab} onClick={doSignOut} className={pill}>Sign out</button>
      </div>
    </div>
  );
}

export default function SiteHeader() {
  const { pathname } = useLocation();
  const isHome = pathname === "/" || pathname === "/home";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [cinematic, setCinematic] = useState(headerShouldAnimate);
  const [searching, setSearching] = useState(false);
  // "/" or Ctrl/⌘+K opens search from anywhere (except while typing)
  useEffect(() => {
    const onKey = (e) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !e.target.closest("input, textarea, select, [contenteditable]"))) {
        e.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    const off = () => setCinematic(false);
    window.addEventListener("nbbc-intro-skip", off);
    return () => window.removeEventListener("nbbc-intro-skip", off);
  }, []);
  const menuBtn = useRef(null);
  const panel = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close menu on navigation
  useEffect(() => setOpen(false), [pathname]);

  // Lock scroll, trap focus, close on Escape while the menu is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusables = () => panel.current?.querySelectorAll("a, button") ?? [];
    // wait one frame so the panel is visible before moving focus into it
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => focusables()[0]?.focus()));
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "Tab") {
        const f = focusables();
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    const btn = menuBtn.current;
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      btn?.focus();
    };
  }, [open]);

  const overlay = isHome && !scrolled && !open;
  const light = overlay;

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-paper">
        Skip to content
      </a>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,box-shadow] duration-500 ease-soft ${cinematic ? "header-cinematic" : ""} ${
          overlay ? "border-b border-transparent bg-transparent" : "border-b border-line/10 bg-paper/95 backdrop-blur-md"
        }`}
      >
        <div className="container-site flex h-[72px] items-center justify-between gap-2 sm:gap-6 md:h-20">
          <Wordmark light={light} />

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {NAV.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `relative rounded-full px-4 py-2.5 text-[0.9375rem] font-medium transition-colors duration-300 ${
                        light ? "text-cream/90 hover:text-cream" : "text-ink-2 hover:text-ink"
                      } ${isActive ? (light ? "!text-cream" : "!text-ink") : ""}
                      after:absolute after:inset-x-4 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-500 after:ease-soft hover:after:scale-x-100 ${isActive ? "after:scale-x-100" : ""}`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className={`flex items-center gap-1 ${light ? "text-cream" : "text-ink"}`}>
            <LiveNow light={light} />
            <button type="button" onClick={() => setSearching(true)} aria-label="Search the site" title="Search (/)"
              className="grid h-11 w-11 place-items-center rounded-full transition-colors duration-300 hover:bg-black/5 dark:hover:bg-white/10">
              <PiMagnifyingGlass aria-hidden className="h-5 w-5" />
            </button>
            <div className="hidden min-[375px]:block"><ThemeToggle /></div>
            <div className="hidden sm:block"><AccountMenu light={light} /></div>
            <Link
              to="/give"
              className={`ml-1 hidden min-h-[44px] items-center rounded-full px-5 text-[0.9375rem] font-semibold transition-colors duration-300 sm:inline-flex ${
                light ? "bg-cream text-[rgb(30_20_25)] hover:bg-ochre" : "bg-plum text-plum-ink hover:bg-ink hover:text-paper"
              }`}
            >
              Give
            </Link>
            <button
              ref={menuBtn}
              type="button"
              className="grid h-11 w-11 place-items-center rounded-full lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <PiXBold aria-hidden className="h-6 w-6" /> : <PiListBold aria-hidden className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </header>

      {searching && (
        <Suspense fallback={null}>
          <SiteSearch onClose={() => setSearching(false)} />
        </Suspense>
      )}

      {/* Mobile menu */}
      <div
        id="mobile-menu"
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        className={`fixed inset-0 z-40 overflow-y-auto bg-paper pt-[72px] transition-[opacity,visibility] duration-500 ease-soft md:pt-20 lg:hidden ${
          open ? "visible opacity-100" : "invisible opacity-0"
        }`}
      >
        <nav aria-label="Mobile" className="container-site flex min-h-full flex-col pb-10 pt-6">
          <ul className="border-t hairline">
            {[{ label: "Home", to: "/" }, ...NAV, { label: "Give", to: "/give" }, { label: "Prayer & care", to: "/prayer" }, { label: "Get the app", to: "/app" }].map((item, i) => (
              <li
                key={item.to}
                className={`border-b hairline transition-[opacity,transform] duration-500 ease-soft ${open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
                style={{ transitionDelay: open ? `${80 + i * 40}ms` : "0ms" }}
              >
                <NavLink
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) => `flex items-baseline justify-between py-4 font-display text-[2rem] leading-tight ${isActive ? "text-plum" : "text-ink"}`}
                  tabIndex={open ? 0 : -1}
                >
                  {item.label}
                  <span className="font-sans text-xs font-semibold tracking-[0.16em] text-ink-2">{String(i + 1).padStart(2, "0")}</span>
                </NavLink>
              </li>
            ))}
          </ul>
          {supabaseConfigured && <MobileAccount open={open} />}
          {/* On the narrowest phones the theme switch lives here instead of the header. */}
          <div className="mt-6 flex items-center gap-3 min-[375px]:hidden">
            <ThemeToggle className="border border-ink/15" />
            <span className="text-sm text-ink-2">Light or dark theme</span>
          </div>
          <div className="mt-auto pt-10 text-ink-2">
            <p className="eyebrow mb-3">Every Sunday</p>
            <p className="font-display text-2xl text-ink">Worship Service · 9:30 AM</p>
            <p className="mt-2 text-[0.9375rem]">{church.address.line1}, {church.address.line2}, {church.address.city}</p>
          </div>
        </nav>
      </div>
    </>
  );
}
