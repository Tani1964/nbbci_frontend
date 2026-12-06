import { seasons } from "../data/seasons.js";

const mmdd = (d) => `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayOnly = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

function isActive(s, date) {
  if (s.range) {
    const [start, end] = s.range(date.getFullYear());
    const t = dayOnly(date);
    return t >= start && t <= end;
  }
  const today = mmdd(date);
  return s.from <= s.to ? today >= s.from && today <= s.to : today >= s.from || today <= s.to;
}

/** Fill "{year}" with the year being welcomed (next year while still in December). */
function withYear(s, date) {
  const year = date.getMonth() === 11 ? date.getFullYear() + 1 : date.getFullYear();
  const fill = (v) => (typeof v === "string" ? v.replaceAll("{year}", year) : Array.isArray(v) ? v.map(fill) : v);
  return { ...s, eyebrow: fill(s.eyebrow), introTag: fill(s.introTag), title: fill(s.title), year };
}

/** The season active on `date`, honouring a ?season= preview override. */
export function getActiveSeason(date = new Date()) {
  let s;
  const forced = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("season") : null;
  if (forced === "none") return null;
  if (forced) s = seasons.find((x) => x.id === forced);
  else s = seasons.find((x) => isActive(x, date));
  return s ? withYear(s, date) : null;
}

/** Does a programme item belong to season `id`? (`season` may be a string or an array.) */
export const inSeason = (item, id) => (Array.isArray(item.season) ? item.season.includes(id) : item.season === id);

// Decided once per page load, so every component agrees.
const active = typeof window !== "undefined" ? getActiveSeason() : null;
if (active) document.documentElement.classList.add(`season-${active.id}`);

/** The active season (or null). */
export function useSeason() {
  return active;
}
