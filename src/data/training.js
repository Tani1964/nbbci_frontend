// Tech training centre: the built-in copy of its courses and details.
// Staff edit the live versions in the dashboard (Staff → Training centre); this file is only the
// starting content and the fallback when the database can't be reached.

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

// Choices the form offers. Registrations store the words chosen.
export const classTimes = ["Weekday mornings", "Weekday evenings", "Saturdays"];
export const experience = ["New to computers", "I use one sometimes", "Confident with computers"];
export const laptop = ["Yes, I'll bring my own laptop", "No, I don't have one", "Not sure yet"];
