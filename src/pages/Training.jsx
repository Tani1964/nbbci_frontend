import { Link, useSearchParams } from "react-router-dom";
import { PiDesktopTower, PiPenNib } from "react-icons/pi";
import { church } from "../data/church";
import { useCourses, useTrainingSettings } from "../lib/content";
import { usePageMeta, useReveal } from "../lib/hooks";
import { supabaseConfigured } from "../lib/supabase";
import { PageHeader, SectionHeading } from "../components/ui";
import TrainingForm from "../components/community/TrainingForm";

const ICONS = { "graphic-design": PiPenNib, "microsoft-office": PiDesktopTower };

export default function Training() {
  const courses = useCourses();
  const centre = useTrainingSettings();
  const taking = centre.open && courses.some((c) => c.open);
  usePageMeta({ title: centre.name, description: `Register for ${courses.map((c) => c.name).join(" or ")} at the ${centre.name}, ${church.name}, ${church.town}.`, path: "/training" });
  useReveal("training");
  const [params] = useSearchParams();
  const contact = centre.enquiries ?? church.phones[0].display;

  return (
    <>
      <PageHeader eyebrow={centre.name} title={<>Learn a skill. <em>Build your future.</em></>}
        lede={`Practical computer training at New Birth. Choose a course below and register; we'll contact you with the class details.`} />

      <section aria-labelledby="courses-title" className="pb-section">
        <div className="container-site">
          <h2 id="courses-title" className="sr-only">Courses</h2>
          <ul className="grid gap-6 md:grid-cols-2">
            {courses.map((c) => {
              const Icon = ICONS[c.id] ?? PiDesktopTower;
              const facts = [c.duration, c.fee].filter(Boolean);
              return (
                <li key={c.id} className="flex flex-col border-t-2 border-plum bg-paper-2 p-6 sm:p-8" data-reveal>
                  <Icon aria-hidden className="h-8 w-8 text-plum" />
                  <h3 className="mt-4 font-display text-display-s">{c.name}</h3>
                  <p className="mt-2 text-ink-2">{c.summary}</p>
                  {c.covers?.length > 0 && <ul className="mt-4 list-disc pl-5 text-sm text-ink-2">{c.covers.map((x) => <li key={x}>{x}</li>)}</ul>}
                  {facts.length > 0 && <p className="mt-4 text-sm font-semibold">{facts.join(" · ")}</p>}
                  <div className="mt-auto pt-6">
                    {centre.open && c.open
                      ? <Link to={`/training?course=${c.id}#register`} className="btn-outline">Register for {c.name}</Link>
                      : <p className="text-sm font-semibold text-ink-2">Registration is closed for now.</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section id="register" aria-labelledby="register-title" className="scroll-mt-24 border-t hairline py-section">
        <div className="container-site grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow="Registration" title={<span id="register-title">Save your place.</span>} lede="It takes about two minutes. Registering doesn't commit you to anything yet; we'll call or message you to confirm the class times." />
            <p className="mt-6 max-w-prose text-sm text-ink-2" data-reveal>
              Questions first? Call or WhatsApp <a className="font-semibold text-ink underline underline-offset-4" href={`tel:${contact.replace(/[^\d+]/g, "")}`}>{contact}</a>.
              {centre.venue && <> Classes hold at {centre.venue}.</>}
            </p>
          </div>
          <div className="lg:col-span-7" data-reveal>
            {!taking
              ? <p className="border-l-2 border-plum bg-paper-2 p-6">Registration is closed at the moment. Call or WhatsApp <a className="font-semibold underline" href={`tel:${contact.replace(/[^\d+]/g, "")}`}>{contact}</a> to hear when the next classes start.</p>
              : supabaseConfigured
              ? <TrainingForm key={params.get("course") ?? ""} initialCourse={params.get("course")} />
              : <p className="border-l-2 border-plum bg-paper-2 p-6">To register, call or WhatsApp <a className="font-semibold underline" href={`tel:${contact.replace(/[^\d+]/g, "")}`}>{contact}</a> and tell us which course you&rsquo;d like.</p>}
          </div>
        </div>
      </section>
    </>
  );
}
