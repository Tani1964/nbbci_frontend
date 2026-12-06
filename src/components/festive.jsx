// Christmas decorations: all SVG/CSS, shown only while the Christmas season is
// active (src/data/seasons.js). Motion is disabled for reduced-motion visitors.
import { useEffect, useRef, useState } from "react";

/** A velvet Santa hat with fur brim and pompom. Sized by its container. */
export function SantaHat({ className = "", style }) {
  return (
    <svg viewBox="0 0 100 90" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id="hat-velvet" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d8404b" />
          <stop offset="55%" stopColor="#b0222f" />
          <stop offset="100%" stopColor="#7d1522" />
        </linearGradient>
        <radialGradient id="hat-fur" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="70%" stopColor="#f6efe4" />
          <stop offset="100%" stopColor="#ddd2c2" />
        </radialGradient>
      </defs>
      {/* body: rises from the brim and flops over to the right */}
      <path d="M14 66 C18 36 40 12 66 12 C82 12 92 24 90 42 C84 34 76 31 68 33 C76 42 82 54 86 66 Z" fill="url(#hat-velvet)" />
      {/* soft highlight along the fold */}
      <path d="M30 58 C34 38 48 22 64 18" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* fur brim */}
      <rect x="6" y="58" width="88" height="20" rx="10" fill="url(#hat-fur)" />
      <g fill="#ffffff" opacity="0.7">
        <circle cx="18" cy="64" r="2" /><circle cx="34" cy="70" r="1.6" /><circle cx="52" cy="63" r="1.8" /><circle cx="70" cy="70" r="1.5" /><circle cx="84" cy="64" r="1.7" />
      </g>
      {/* pompom */}
      <circle cx="89" cy="45" r="9" fill="url(#hat-fur)" />
    </svg>
  );
}

const BULB_COLOURS = ["#f6c453", "#e0464f", "#4fae74", "#fff1cc"];
const SWAG = { w: 140, h: 34 };
// points on the quadratic swag M0 4 Q70 30 140 4 at t = .25 / .5 / .75, with the wire's angle there
const BULBS_ON_SWAG = [
  { x: 35, y: 13.75, a: 18 },
  { x: 70, y: 17, a: 0 },
  { x: 105, y: 13.75, a: -18 },
];

/** A draped strand of glass Christmas lights, as wide as its container. */
export function ChristmasLights({ className = "", swags = 22 }) {
  let n = 0;
  return (
    <div className={`xmas-lights pointer-events-none flex overflow-hidden ${className}`} aria-hidden>
      {Array.from({ length: swags }, (_, s) => (
        <svg key={s} width={SWAG.w} height={SWAG.h + 14} viewBox={`0 0 ${SWAG.w} ${SWAG.h + 14}`} className="shrink-0 overflow-visible">
          <path d={`M0 4 Q70 30 ${SWAG.w} 4`} fill="none" stroke="#1d3b2e" strokeWidth="1.4" />
          {BULBS_ON_SWAG.map((b, i) => {
            const colour = BULB_COLOURS[n % BULB_COLOURS.length];
            const delay = ((n++ * 0.37) % 2.4).toFixed(2);
            return (
              <g key={i} transform={`translate(${b.x} ${b.y}) rotate(${b.a})`}>
                <rect x="-2.2" y="-1" width="4.4" height="4" rx="0.8" fill="#2b4a3c" />
                <ellipse className="bulb" cx="0" cy="8.5" rx="3.6" ry="5.6" fill={colour} style={{ color: colour, "--d": `${delay}s` }} />
                <ellipse cx="-1.1" cy="6.6" rx="0.9" ry="1.8" fill="#ffffff" opacity="0.55" />
              </g>
            );
          })}
        </svg>
      ))}
    </div>
  );
}

// Deterministic pseudo-random so the confetti composition is stable
function rand(seed) {
  let s = seed;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}
const DEFAULT_CONFETTI = ["#f2c76b", "#f2c76b", "#fff3d6", "#d8404b", "#3f9e6a", "#e7b452"];

/**
 * A single, slow fall of ribbons and sequins (or petals). Plays once, then fades.
 * Pieces are released over ~3s and take 8–12s to drift down.
 */
export function Confetti({ count = 46, delay = 0, seed = 7, className = "", colours = DEFAULT_CONFETTI, petals = false }) {
  const r = rand(seed);
  const pieces = Array.from({ length: count }, (_, i) => {
    const round = petals || r() < 0.3;
    const w = petals ? 7 + r() * 5 : round ? 6 + r() * 3 : 4 + r() * 3;
    const h = petals ? w * (1.5 + r() * 0.5) : round ? w : 10 + r() * 8;
    return {
      key: i,
      style: {
        "--x": `${(r() * 100).toFixed(1)}%`,
        "--w": `${w.toFixed(1)}px`,
        "--h": `${h.toFixed(1)}px`,
        "--c": colours[Math.floor(r() * colours.length)],
        "--drift": `${((r() - 0.5) * (petals ? 260 : 180)).toFixed(0)}px`,
        "--spin": `${(petals ? 180 + r() * 360 : 360 + r() * 720).toFixed(0)}deg`,
        "--dur": `${(8 + r() * 4).toFixed(2)}s`,
        "--delay": `${(delay + r() * 3).toFixed(2)}s`,
        borderRadius: petals ? "50% 0 50% 0" : round ? "50%" : "1px",
      },
    };
  });
  return (
    <div className={`confetti pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      {pieces.map((p) => <i key={p.key} style={p.style} />)}
    </div>
  );
}

/** Confetti that bursts once when the wrapped section first comes into view. */
export function useBurstOnView(threshold = 0.35) {
  const ref = useRef(null);
  const [burst, setBurst] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setBurst(true); io.disconnect(); } }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, burst];
}

/** Eight-point star with long vertical rays: the Star of Bethlehem. */
export function BethlehemStar({ className = "" }) {
  return (
    <svg viewBox="0 0 100 160" className={className} aria-hidden>
      <defs>
        <radialGradient id="star-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff8e6" />
          <stop offset="55%" stopColor="#f2c76b" />
          <stop offset="100%" stopColor="#d69b3e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="70" r="26" fill="url(#star-core)" opacity="0.55" />
      <path d="M50 0 L54 62 L50 70 L46 62 Z M50 160 L53 78 L50 70 L47 78 Z M10 70 L44 67 L50 70 L44 73 Z M90 70 L56 67 L50 70 L56 73 Z" fill="#f6d488" />
      <path d="M28 48 L47 66 L50 70 L45 67 Z M72 48 L53 66 L50 70 L55 67 Z M28 92 L47 74 L50 70 L45 73 Z M72 92 L53 74 L50 70 L55 73 Z" fill="#f6d488" opacity="0.75" />
      <circle cx="50" cy="70" r="4" fill="#fffaf0" />
    </svg>
  );
}

/** New Year emblem: a fine champagne-gold starburst. */
export function Starburst({ className = "" }) {
  const rays = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg viewBox="-60 -60 120 120" className={className} aria-hidden>
      <defs>
        <radialGradient id="burst-core"><stop offset="0%" stopColor="#fff6e0" /><stop offset="100%" stopColor="#e8cf96" stopOpacity="0" /></radialGradient>
      </defs>
      <circle r="22" fill="url(#burst-core)" opacity="0.6" />
      {rays.map((a, i) => (
        <line key={a} x1="0" y1={i % 2 ? -14 : -10} x2="0" y2={i % 2 ? -40 : -56} stroke="#e8cf96" strokeWidth={i % 2 ? 1 : 1.6} strokeLinecap="round" transform={`rotate(${a})`} opacity={i % 2 ? 0.7 : 1} />
      ))}
      <circle r="3.5" fill="#fff6e0" />
    </svg>
  );
}

/** Easter emblem: a slender cross before the rising sun. */
export function SunriseCross({ className = "" }) {
  return (
    <svg viewBox="0 0 120 140" className={className} aria-hidden>
      <defs>
        <radialGradient id="dawn" cx="50%" cy="62%" r="55%"><stop offset="0%" stopColor="#fff2c8" /><stop offset="45%" stopColor="#f3d27a" stopOpacity="0.55" /><stop offset="100%" stopColor="#f3d27a" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="60" cy="86" r="52" fill="url(#dawn)" />
      {Array.from({ length: 13 }, (_, i) => -90 + (i - 6) * 13).map((a) => (
        <line key={a} x1="60" y1="86" x2={60 + Math.cos((a * Math.PI) / 180) * 60} y2={86 + Math.sin((a * Math.PI) / 180) * 60} stroke="#f3d27a" strokeOpacity="0.45" strokeWidth="0.8" />
      ))}
      <rect x="56" y="14" width="8" height="116" rx="1.5" fill="#fbe7a6" />
      <rect x="34" y="44" width="52" height="8" rx="1.5" fill="#fbe7a6" />
    </svg>
  );
}

// Fixed positions so starlight composes the same on every load
const STARLIGHT = [
  [6, 14, 0], [14, 30, 1.2], [22, 9, 2.1], [31, 22, 0.6], [40, 6, 1.8], [47, 28, 2.6], [55, 12, 0.3],
  [63, 24, 1.5], [70, 8, 2.3], [77, 19, 0.9], [84, 11, 1.9], [91, 26, 0.4], [96, 7, 2.8], [36, 36, 1.1],
  [59, 38, 2.4], [88, 34, 0.7], [18, 40, 2.0], [74, 33, 1.4],
];
export function Starlight({ className = "" }) {
  return (
    <div className={`starlight pointer-events-none absolute inset-x-0 top-0 h-[55%] ${className}`} aria-hidden>
      {STARLIGHT.map(([x, y, d], i) => (
        <span key={i} style={{ left: `${x}%`, top: `${y}%`, "--d": `${d}s`, "--s": i % 3 === 0 ? "3px" : "2px" }} />
      ))}
    </div>
  );
}

/** Soft gold fireworks that bloom and fade in turn. */
const BURSTS = [
  { x: 16, y: 22, d: 0, c: "#e8cf96", s: 1 },
  { x: 78, y: 14, d: 1.6, c: "#fff1cc", s: 1.25 },
  { x: 52, y: 30, d: 3.1, c: "#f2c76b", s: 0.85 },
  { x: 90, y: 38, d: 4.4, c: "#e8cf96", s: 0.9 },
  { x: 34, y: 10, d: 5.6, c: "#fff6e0", s: 1.1 },
];
export function Fireworks({ className = "", bursts = BURSTS }) {
  return (
    <div className={`fireworks pointer-events-none absolute inset-0 ${className}`} aria-hidden>
      {bursts.map((b, i) => (
        <span key={i} className="burst" style={{ left: `${b.x}%`, top: `${b.y}%`, "--d": `${b.d}s`, "--c": b.c, "--sc": b.s }}>
          {Array.from({ length: 16 }, (_, k) => <i key={k} style={{ "--a": `${k * 22.5}deg` }} />)}
        </span>
      ))}
    </div>
  );
}

/** Dawn light: slow, faint rays rising from below the frame. */
export function DawnRays({ className = "" }) {
  return (
    <svg viewBox="-100 -100 200 100" preserveAspectRatio="xMidYMax slice" className={`dawn-rays pointer-events-none ${className}`} aria-hidden>
      <defs>
        <linearGradient id="ray" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stopColor="#fbe7a6" stopOpacity="0.55" /><stop offset="100%" stopColor="#fbe7a6" stopOpacity="0" /></linearGradient>
      </defs>
      <g className="dawn-rays-spin">
        {Array.from({ length: 18 }, (_, i) => -170 + i * 10).map((a) => (
          <path key={a} d="M0 0 L-3 -120 L3 -120 Z" fill="url(#ray)" transform={`rotate(${a + 90})`} />
        ))}
      </g>
    </svg>
  );
}

/** The emblem for a season's homepage section. */
export function SeasonEmblem({ kind, className = "" }) {
  if (kind === "burst") return <Starburst className={className} />;
  if (kind === "cross") return <SunriseCross className={className} />;
  return <BethlehemStar className={className} />;
}
