import { useEffect, useState } from "react";
import { seasons } from "../data/seasons";

const mmdd = (d) => `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The season active on `date`, honouring a ?season= preview override. */
export function getActiveSeason(date = new Date()) {
  if (typeof window !== "undefined") {
    const forced = new URLSearchParams(window.location.search).get("season");
    if (forced === "none") return null;
    if (forced) return seasons.find((s) => s.id === forced) ?? null;
  }
  const today = mmdd(date);
  return (
    seasons.find((s) =>
      s.from <= s.to ? today >= s.from && today <= s.to : today >= s.from || today <= s.to // ranges may wrap the new year
    ) ?? null
  );
}

/** Active season for components; also sets `season-<id>` on <html> for global styling. */
export function useSeason() {
  const [season] = useState(() => getActiveSeason());
  useEffect(() => {
    if (!season) return;
    const cls = `season-${season.id}`;
    document.documentElement.classList.add(cls);
    return () => document.documentElement.classList.remove(cls);
  }, [season]);
  return season;
}
