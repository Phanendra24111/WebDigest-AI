"use client";

import { motion } from "motion/react";
import { useMemo } from "react";

const COLORS = ["#6a47ff", "#ff3d94", "#ff7a1a", "#ffc61a", "#12c98a", "#14aaff"];

/** One-shot burst of paper confetti. Mount it to fire it. Purely decorative. */
export default function Confetti({ count = 46 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        // deterministic pseudo-random so every burst looks lively but stable
        const a = (Math.sin(i * 12.9898) * 43758.5453) % 1;
        const b = (Math.sin(i * 78.233) * 12345.6789) % 1;
        const angle = (i / count) * Math.PI * 2 + a;
        const dist = 120 + Math.abs(b) * 220;
        return {
          i,
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist - 80,
          r: Math.round(a * 720),
          w: 6 + Math.abs(a) * 6,
          h: 8 + Math.abs(b) * 8,
          color: COLORS[i % COLORS.length],
          delay: Math.abs(a) * 0.15,
        };
      }),
    [count],
  );
  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-visible" aria-hidden>
      <div className="absolute left-1/2 top-1/2">
        {pieces.map((p) => (
          <motion.span
            key={p.i}
            className="absolute block rounded-[2px]"
            style={{ width: p.w, height: p.h, background: p.color }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
            animate={{ x: p.x, y: [0, p.y, p.y + 260], opacity: [1, 1, 0], rotate: p.r, scale: [1, 1, 0.8] }}
            transition={{ duration: 1.9, delay: p.delay, ease: "easeOut" }}
          />
        ))}
      </div>
    </div>
  );
}
