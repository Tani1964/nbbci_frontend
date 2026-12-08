// Merge two copies of a member's Bible study data (this device + their account).
// Pure function so it can be unit-tested. Nothing is ever silently dropped:
//   highlights  – union; if both coloured the same verse, this device wins
//   notes       – union; for the same verse, the most recently edited note wins
//   bookmarks   – union by verse, earliest date kept
//   collections – union by id (items unioned); same-named collections are joined
//   history     – combined, newest first, one entry per chapter, 30 max
//   plans       – union; same plan → earlier start date, union of completed days
//   settings    – this device's settings
export function mergeStudy(local, remote) {
  if (!remote) return local;
  if (!local) return remote;
  const later = (a, b) => (new Date(a?.at ?? 0) >= new Date(b?.at ?? 0) ? a : b);

  const notes = { ...remote.notes };
  for (const [k, v] of Object.entries(local.notes ?? {})) notes[k] = notes[k] ? later(v, notes[k]) : v;

  const bm = new Map();
  for (const b of [...(remote.bookmarks ?? []), ...(local.bookmarks ?? [])]) {
    const prev = bm.get(b.key);
    if (!prev || new Date(b.at) < new Date(prev.at)) bm.set(b.key, b);
  }

  const cols = [];
  for (const c of [...(remote.collections ?? []), ...(local.collections ?? [])]) {
    const same = cols.find((x) => x.id === c.id || x.name.trim().toLowerCase() === c.name.trim().toLowerCase());
    if (same) same.keys = [...new Set([...same.keys, ...c.keys])];
    else cols.push({ ...c, keys: [...c.keys] });
  }

  const hist = [...(local.history ?? []), ...(remote.history ?? [])]
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .filter((h, i, arr) => arr.findIndex((x) => x.b === h.b && x.c === h.c) === i)
    .slice(0, 30);

  const plans = { ...remote.plans };
  for (const [id, p] of Object.entries(local.plans ?? {})) {
    const r = plans[id];
    plans[id] = r ? { start: p.start < r.start ? p.start : r.start, done: [...new Set([...p.done, ...r.done])].sort((a, b) => a - b) } : p;
  }

  return {
    ...remote,
    ...local,
    highlights: { ...remote.highlights, ...local.highlights },
    notes,
    bookmarks: [...bm.values()].sort((a, b) => new Date(b.at) - new Date(a.at)),
    collections: cols,
    history: hist,
    plans,
    settings: local.settings ?? remote.settings,
  };
}
