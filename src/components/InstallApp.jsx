// "Get the app" button, its how-to dialog, and a gentle install prompt for returning phone visitors.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { PiDownloadSimple, PiX, PiExport, PiPlusSquare, PiDotsThreeVertical, PiCheckCircle } from "react-icons/pi";
import { useInstall, promptInstall, installedBefore } from "../lib/install";

/** Steps for browsers that don't offer a one-tap install. */
export function InstallSteps({ platform, className = "" }) {
  const step = "flex gap-3"; const num = "grid h-7 w-7 shrink-0 place-items-center rounded-full border border-plum text-sm font-semibold text-plum";
  if (platform === "ios-safari" || platform === "ios-other") {
    return (
      <ol className={`grid gap-4 ${className}`}>
        <li className={step}><span className={num}>1</span><span>Tap the <strong>Share</strong> button <PiExport aria-label="(a square with an arrow pointing up)" className="inline h-5 w-5 align-text-bottom text-plum" /> {platform === "ios-safari" ? "at the bottom of the screen (at the top on iPad)" : "in the address bar"}.</span></li>
        <li className={step}><span className={num}>2</span><span>Scroll down and tap <strong>Add to Home Screen</strong> <PiPlusSquare aria-hidden className="inline h-5 w-5 align-text-bottom text-plum" />.</span></li>
        <li className={step}><span className={num}>3</span><span>Tap <strong>Add</strong>. New Birth appears on your home screen.</span></li>
        {platform === "ios-other" && <li className="text-sm text-ink-2">Don&rsquo;t see it? Open <strong>nbbcil.org</strong> in Safari and try again.</li>}
      </ol>
    );
  }
  if (platform === "android") {
    return (
      <ol className={`grid gap-4 ${className}`}>
        <li className={step}><span className={num}>1</span><span>Tap the browser&rsquo;s menu <PiDotsThreeVertical aria-label="(three dots)" className="inline h-5 w-5 align-text-bottom text-plum" />.</span></li>
        <li className={step}><span className={num}>2</span><span>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span></li>
        <li className={step}><span className={num}>3</span><span>Tap <strong>Install</strong>. New Birth appears with your other apps.</span></li>
      </ol>
    );
  }
  if (platform === "mac-safari") {
    return <p className={className}>In Safari, choose <strong>File → Add to Dock</strong>.</p>;
  }
  return <p className={className}>In Chrome or Edge, click the install icon at the right-hand end of the address bar, or open the browser menu and choose <strong>Install New Birth</strong>. (Firefox on computers can&rsquo;t install sites; use it on your phone instead.)</p>;
}

function StepsDialog({ open, onClose, platform }) {
  const d = useRef(null);
  useEffect(() => {
    const el = d.current; if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog ref={d} onClose={onClose} onClick={(e) => { if (e.target === d.current) onClose(); }} aria-labelledby="install-title"
      className="bible-dialog m-auto w-[min(28rem,92vw)] rounded-md bg-paper p-0 text-ink backdrop:bg-black/50">
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id="install-title" className="font-display text-display-s">Add New Birth to your home screen</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5"><PiX aria-hidden className="h-5 w-5" /></button>
        </div>
        <InstallSteps platform={platform} className="mt-5" />
        <p className="mt-6 text-sm text-ink-2">It&rsquo;s free, needs no app store, and updates itself.</p>
      </div>
    </dialog>
  );
}

/** Installs in one tap where the browser allows it; otherwise shows the steps. */
export function InstallButton({ className = "btn-primary", label = "Get the app", onDone }) {
  const { installed, canPrompt, platform } = useInstall();
  const [steps, setSteps] = useState(false);
  if (installed) {
    return <p className="inline-flex items-center gap-2 font-semibold text-plum"><PiCheckCircle aria-hidden className="h-5 w-5" /> You&rsquo;re using the app</p>;
  }
  const click = async () => {
    const outcome = canPrompt ? await promptInstall() : "unavailable";
    if (outcome === "unavailable") setSteps(true); // no one-tap install here: show the steps
    else onDone?.(outcome);
  };
  return (
    <>
      <button type="button" onClick={click} className={className}><PiDownloadSimple aria-hidden className="h-5 w-5" /> {label}</button>
      <StepsDialog open={steps} onClose={() => setSteps(false)} platform={platform} />
    </>
  );
}

/* ------------------------------ returning-visitor prompt ------------------------------ */
const VISITS = "nbbc-visits", DISMISSED = "nbbc-install-dismissed";
const QUIET_DAYS = 60;
const HIDE_ON = [/^\/bible\/read/, /^\/staff/, /^\/app$/, /^\/account/];

function countVisit() {
  try {
    if (sessionStorage.getItem(VISITS)) return Number(localStorage.getItem(VISITS) || 1);
    sessionStorage.setItem(VISITS, "1");
    const n = Number(localStorage.getItem(VISITS) || 0) + 1;
    localStorage.setItem(VISITS, String(n));
    return n;
  } catch { return 0; }
}
const recentlyDismissed = () => { try { return Date.now() - Number(localStorage.getItem(DISMISSED) || 0) < QUIET_DAYS * 864e5; } catch { return true; } };

/** On phones, from the second visit: a small, dismissible "Get the app" card. Silent for 60 days once closed. */
export function InstallBanner() {
  const { installed, canPrompt, platform } = useInstall();
  const { pathname } = useLocation();
  const [visits] = useState(countVisit);
  const [hidden, setHidden] = useState(recentlyDismissed);
  const phone = platform === "android" || platform.startsWith("ios");
  const offerable = canPrompt || platform === "ios-safari" || platform === "ios-other";
  if (installed || installedBefore() || hidden || visits < 2 || !phone || !offerable || HIDE_ON.some((r) => r.test(pathname))) return null;

  const dismiss = () => { try { localStorage.setItem(DISMISSED, String(Date.now())); } catch { /* ignore */ } setHidden(true); };
  return (
    <aside aria-label="Get the app" className="fixed inset-x-3 bottom-3 z-30 mx-auto flex max-w-md items-center gap-3 rounded-md border hairline bg-paper p-3 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.45)] lg:hidden"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
      <img src="/icon-192.png" alt="" width="44" height="44" className="h-11 w-11 shrink-0 rounded-[10px]" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-tight">Get the New Birth app</p>
        <p className="text-sm leading-snug text-ink-2">Free, no app store. <Link to="/app" className="underline underline-offset-2">Learn more</Link></p>
      </div>
      <InstallButton className="btn-primary !min-h-[40px] shrink-0 !px-4 text-sm" label="Install" onDone={(o) => { if (o === "accepted") setHidden(true); }} />
      <button type="button" onClick={dismiss} aria-label="Not now" className="-mr-1 grid h-10 w-8 shrink-0 place-items-center text-ink-2 hover:text-ink"><PiX aria-hidden className="h-5 w-5" /></button>
    </aside>
  );
}
