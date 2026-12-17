// Tech training centre: courses open for registration.
// To add a course, add an entry here; it appears on /training and in the form.
// Course ids are stored with each registration ("training:<id>"), so don't rename an id once
// people have registered for it.
//
// CONFIRM with the centre and fill in as known (leave null to hide):
//   duration, schedule, fee, start date, venue, what's covered, contact for enquiries.

export const centre = {
  name: "Tech Training Centre", // CONFIRM the centre's name
  venue: null, // e.g. "Church annex, 5 Olateru Street" — CONFIRM
  enquiries: null, // phone or WhatsApp for questions — CONFIRM (falls back to the church's number)
};

export const courses = [
  {
    id: "graphic-design",
    name: "Graphic Design",
    summary: "Learn to design flyers, posters, logos and social media graphics.", // CONFIRM wording
    duration: null, // e.g. "8 weeks" — CONFIRM
    fee: null, // e.g. "₦25,000" — CONFIRM
    covers: null, // e.g. ["Design basics", "Canva", "CorelDRAW"] — CONFIRM
  },
  {
    id: "microsoft-office",
    name: "Microsoft Office",
    summary: "Get confident with Word, Excel and PowerPoint for school, work and business.", // CONFIRM wording
    duration: null,
    fee: null,
    covers: null,
  },
];

// Questions in the form; stored in the registration's "details".
export const classTimes = [
  { id: "weekday-morning", label: "Weekday mornings" },
  { id: "weekday-evening", label: "Weekday evenings" },
  { id: "saturday", label: "Saturdays" },
];
export const experience = [
  { id: "new", label: "New to computers" },
  { id: "some", label: "I use one sometimes" },
  { id: "confident", label: "Confident with computers" },
];
export const laptop = [
  { id: "yes", label: "Yes, I'll bring my own laptop" },
  { id: "no", label: "No, I don't have one" },
  { id: "unsure", label: "Not sure yet" },
];

export const labelOf = (list, id) => list.find((x) => x.id === id)?.label ?? id;
