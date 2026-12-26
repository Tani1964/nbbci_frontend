import { Component, lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import SiteHeader from "./components/SiteHeader";
import SiteFooter from "./components/SiteFooter";
import Home from "./pages/Home";
import { InstallBanner } from "./components/InstallApp";
import { Toaster } from "./components/Toast";

// Interior pages are split so the homepage ships the least JavaScript.
const About = lazy(() => import("./pages/About"));
const Ministries = lazy(() => import("./pages/Ministries"));
const Events = lazy(() => import("./pages/Events"));
const Media = lazy(() => import("./pages/Media"));
const Visit = lazy(() => import("./pages/Visit"));
const Training = lazy(() => import("./pages/Training"));
const GetApp = lazy(() => import("./pages/GetApp"));
const Give = lazy(() => import("./pages/Give"));
const Prayer = lazy(() => import("./pages/Prayer"));
const Links = lazy(() => import("./pages/Links"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Live = lazy(() => import("./pages/Live"));
const Account = lazy(() => import("./pages/Account"));
const Staff = lazy(() => import("./pages/Staff"));
const BibleHome = lazy(() => import("./pages/bible/BibleHome"));
const ReadRedirect = lazy(() => import("./pages/bible/BibleHome").then((m) => ({ default: m.ReadRedirect })));
const Reader = lazy(() => import("./pages/bible/Reader"));
const BibleSearch = lazy(() => import("./pages/bible/Search"));
const PlanList = lazy(() => import("./pages/bible/Plans").then((m) => ({ default: m.PlanList })));
const PlanDetail = lazy(() => import("./pages/bible/Plans").then((m) => ({ default: m.PlanDetail })));
const Saved = lazy(() => import("./pages/bible/Saved"));

/**
 * If a page's code can't load (usually: offline and never visited), show a calm,
 * useful message instead of a blank screen.
 */
class RouteBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidUpdate(prev) { if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null }); }
  render() {
    if (!this.state.error) return this.props.children;
    const offline = typeof navigator !== "undefined" && !navigator.onLine;
    return (
      <section className="container-site flex min-h-[70vh] flex-col justify-center py-section" role="alert">
        <p className="eyebrow mb-6">{offline ? "You're offline" : "Something went wrong"}</p>
        <h1 className="max-w-3xl text-display-l">{offline ? "This page isn’t saved on your device yet." : "This page didn’t load properly."}</h1>
        <p className="mt-6 max-w-prose text-lede text-ink-2">{offline ? "Pages you've opened before, and Bible chapters you've read, still work without a connection." : "Please try again. If it keeps happening, let us know."}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <button type="button" onClick={() => location.reload()} className="btn-primary">Try again</button>
          <a href="/bible" className="btn-outline">Open the Bible</a>
          <a href="/" className="btn-outline">Home</a>
        </div>
      </section>
    );
  }
}

/** Scroll to top on route change, or to the #hash target when present. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      // wait a frame for lazy pages to render
      const t = setTimeout(() => document.getElementById(id)?.scrollIntoView(), 60);
      return () => clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

function Main() {
  const { pathname } = useLocation();
  const isHome = pathname === "/" || pathname === "/home";
  return (
    // Footer sits inside Suspense so it never renders above a page that is still loading (no layout shift).
    <Suspense
      fallback={
        <div className="page-loading grid min-h-screen place-items-center" role="status" aria-live="polite">
          <img src="/assets/church/brand/nbbc-logo-96.webp" alt="" width="48" height="48" className="h-12 w-12 rounded-full" />
          <span className="sr-only">Loading page…</span>
        </div>
      }
    >
    <main id="main" tabIndex={-1} className={`flex-1 outline-none ${isHome ? "" : "pt-[72px] md:pt-20"}`}>
        <RouteBoundary resetKey={pathname}>
        <div key={isHome ? "home" : pathname} className={isHome ? undefined : "page-enter"}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/home" element={<Home />} />
          <Route path="/about-us" element={<About />} />
          <Route path="/about" element={<Navigate to="/about-us" replace />} />
          <Route path="/ministries" element={<Ministries />} />
          <Route path="/events" element={<Events />} />
          <Route path="/media" element={<Media />} />
          <Route path="/visit" element={<Visit />} />
          <Route path="/contact" element={<Navigate to="/visit#contact" replace />} />
          <Route path="/give" element={<Give />} />
          {/* Previous site served giving + prayer at /resources */}
          <Route path="/resources" element={<Navigate to="/give" replace />} />
          <Route path="/prayer" element={<Prayer />} />
          <Route path="/training" element={<Training />} />
          <Route path="/app" element={<GetApp />} />
          <Route path="/link" element={<Links />} />
          <Route path="/live" element={<Live />} />
          <Route path="/account" element={<Account />} />
          <Route path="/staff" element={<Staff />} />
          <Route path="/bible" element={<BibleHome />} />
          <Route path="/bible/read" element={<ReadRedirect />} />
          <Route path="/bible/read/:book/:chapter" element={<Reader />} />
          <Route path="/bible/search" element={<BibleSearch />} />
          <Route path="/bible/plans" element={<PlanList />} />
          <Route path="/bible/plans/:id" element={<PlanDetail />} />
          <Route path="/bible/saved" element={<Saved />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </div>
        </RouteBoundary>
    </main>
    <SiteFooter />
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollManager />
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <Main />
        <Toaster />
        <InstallBanner />
      </div>
    </BrowserRouter>
  );
}
