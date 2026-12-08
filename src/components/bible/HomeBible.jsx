import { Link } from "react-router-dom";
import { PiArrowRight } from "react-icons/pi";
import { DailyVerse } from "./common";

/** Homepage invitation into the Bible. Lazy-loaded so the Bible code isn't in the main bundle. */
export default function HomeBible() {
  return (
    <section aria-labelledby="home-bible-title" className="border-t hairline py-section">
      <div className="container-site grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-16">
        <div className="lg:col-span-5">
          <p className="eyebrow mb-5">The Bible</p>
          <h2 id="home-bible-title" className="text-display-l">Read the Word, every day.</h2>
          <p className="mt-5 max-w-prose text-lede text-ink-2">
            A verse for today, reading plans you can follow at your own pace, and a reader that keeps your highlights and notes privately on your phone.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/bible" className="btn-primary">Open the Bible</Link>
            <Link to="/bible/plans" className="link-arrow self-center">Reading plans <PiArrowRight aria-hidden className="h-4 w-4" /></Link>
          </div>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <div className="border-l-2 border-plum pl-6 md:pl-10">
            <DailyVerse />
          </div>
        </div>
      </div>
    </section>
  );
}
