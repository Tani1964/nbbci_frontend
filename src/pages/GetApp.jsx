import { PiDeviceMobile, PiWifiSlash, PiBookOpenText, PiArrowsClockwise } from "react-icons/pi";
import { church } from "../data/church";
import { usePageMeta } from "../lib/hooks";
import { useInstall } from "../lib/install";
import { PageHeader } from "../components/ui";
import { InstallButton, InstallSteps } from "../components/InstallApp";

const PLATFORMS = [
  ["ios-safari", "iPhone and iPad"],
  ["android", "Android phones"],
  ["desktop", "Computers (Chrome or Edge)"],
  ["mac-safari", "Mac (Safari)"],
];

export default function GetApp() {
  usePageMeta({ title: "Get the app", description: `Add ${church.name} to your phone's home screen: the Bible, live services, events and prayer, free and with no app store.`, path: "/app" });
  const { installed, canPrompt, platform } = useInstall();
  const mine = platform === "ios-other" ? "ios-safari" : platform === "other" ? "desktop" : platform;

  const perks = [
    [PiDeviceMobile, "On your home screen", "Opens full-screen like any app, one tap from your other apps."],
    [PiBookOpenText, "The Bible, always with you", "Every translation, reading plans, highlights and notes, with audio."],
    [PiWifiSlash, "Works with poor signal", "Pages you've opened, and Bible books you've saved, open even offline."],
    [PiArrowsClockwise, "Free and always current", "No app store, no sign-up, and it updates itself."],
  ];

  return (
    <>
      <PageHeader eyebrow="Get the app" title={<>Take New Birth <em>with you</em>.</>} lede="Install this website as an app on your phone or computer, in a few seconds." />

      <section className="container-site pb-section">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <div className="flex items-center gap-5">
              <img src="/icon-192.png" alt="" width="80" height="80" className="h-20 w-20 rounded-[18px] shadow-lg" />
              <div>
                <p className="font-display text-display-s">New Birth</p>
                <p className="text-ink-2">{church.name}, {church.town}</p>
              </div>
            </div>
            <div className="mt-8">
              {installed ? <InstallButton /> : canPrompt ? (
                <>
                  <InstallButton label="Install the app" />
                  <p className="mt-3 text-sm text-ink-2">Your browser will ask you to confirm.</p>
                </>
              ) : (
                <div className="border-l-2 border-plum bg-paper-2 p-6">
                  <p className="mb-4 font-semibold">On this device:</p>
                  <InstallSteps platform={platform} />
                </div>
              )}
            </div>
          </div>
          <ul className="grid gap-6 sm:grid-cols-2 lg:col-span-6">
            {perks.map(([Icon, t, d]) => (
              <li key={t}>
                <Icon aria-hidden className="h-7 w-7 text-plum" />
                <p className="mt-3 font-semibold">{t}</p>
                <p className="mt-1 text-sm text-ink-2">{d}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-16 border-t hairline pt-10">
          <h2 className="font-display text-display-s">On another device</h2>
          <p className="mt-2 max-w-prose text-ink-2">Open <strong className="text-ink">nbbcil.org/app</strong> on the phone or computer you want it on, or follow these steps.</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {PLATFORMS.filter(([id]) => id !== mine).map(([id, name]) => (
              <details key={id} className="group border hairline p-5 open:bg-paper-2">
                <summary className="flex cursor-pointer list-none items-center justify-between font-semibold marker:hidden">
                  {name}<span aria-hidden className="text-2xl font-normal text-plum transition-transform group-open:rotate-45">+</span>
                </summary>
                <InstallSteps platform={id} className="mt-4 text-sm" />
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
