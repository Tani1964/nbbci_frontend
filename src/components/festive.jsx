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
const CONFETTI_COLOURS = ["#f2c76b", "#f2c76b", "#fff3d6", "#d8404b", "#3f9e6a", "#e7b452"];

/** A single gentle fall of ribbons and sequins. Plays once, then fades away. */
export function Confetti({ count = 40, delay = 0, seed = 7, className = "" }) {
  const r = rand(seed);
  const pieces = Array.from({ length: count }, (_, i) => {
    const sequin = r() < 0.3;
    const w = sequin ? 6 + r() * 3 : 4 + r() * 3;
    return {
      key: i,
      style: {
        "--x": `${(r() * 100).toFixed(1)}%`,
        "--w": `${w.toFixed(1)}px`,
        "--h": `${(sequin ? w : 10 + r() * 8).toFixed(1)}px`,
        "--c": CONFETTI_COLOURS[Math.floor(r() * CONFETTI_COLOURS.length)],
        "--drift": `${((r() - 0.5) * 160).toFixed(0)}px`,
        "--spin": `${(360 + r() * 720).toFixed(0)}deg`,
        "--dur": `${(4.2 + r() * 2.6).toFixed(2)}s`,
        "--delay": `${(delay + r() * 1.4).toFixed(2)}s`,
        borderRadius: sequin ? "50%" : "1px",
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
