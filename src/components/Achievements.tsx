"use client";

import { AnimatePresence, motion } from "motion/react";
import { Brain, Lock, Trophy } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import Confetti from "./Confetti";
import type { BadgeInfo, Progress } from "@/lib/gamify";

const SEEN_KEY = "wd-badges-seen";

/** Level + XP card. Also announces freshly unlocked badges (once). */
export function LevelCard({ p }: { p: Progress }) {
  const [fresh, setFresh] = useState<BadgeInfo | null>(null);

  useEffect(() => {
    try {
      const unlocked = p.badges.filter((b) => b.unlocked).map((b) => b.key);
      const raw = localStorage.getItem(SEEN_KEY);
      if (raw === null) {
        // first visit with this feature: don't spam with every old badge, just remember them
        localStorage.setItem(SEEN_KEY, JSON.stringify(unlocked));
        return;
      }
      const seen: string[] = JSON.parse(raw);
      const newest = p.badges.find((b) => b.unlocked && !seen.includes(b.key));
      localStorage.setItem(SEEN_KEY, JSON.stringify(unlocked));
      if (newest) {
        const show = setTimeout(() => setFresh(newest), 700);
        const hide = setTimeout(() => setFresh(null), 6500);
        return () => {
          clearTimeout(show);
          clearTimeout(hide);
        };
      }
    } catch {}
  }, [p.badges]);

  const next = p.badges
    .filter((b) => !b.unlocked)
    .sort((a, b) => b.progress / b.goal - a.progress / a.goal)
    .slice(0, 3);

  return (
    <div className="card card-tone relative h-full overflow-hidden p-6 pt-7" style={{ ["--tone" as string]: "var(--c-pink)" }}>
      <AnimatePresence>
        {fresh && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute inset-x-4 top-3 z-40 flex items-center gap-3 rounded-xl border border-line bg-hl px-4 py-2.5 text-on-hl shadow-pop"
            role="status"
          >
            <span className="text-2xl">{fresh.emoji}</span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] opacity-70">Badge unlocked</div>
              <div className="truncate text-sm font-bold">{fresh.title}</div>
            </div>
            <Confetti />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-start gap-4">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[image:linear-gradient(135deg,var(--c-violet),var(--c-pink))] text-white shadow-card">
          <div className="text-center leading-none">
            <div className="font-mono text-[9px] font-bold uppercase tracking-widest opacity-80">Lvl</div>
            <div className="font-display text-3xl font-semibold">{p.level}</div>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="label mb-0.5">Your reader rank</div>
          <h2 className="font-display text-2xl font-semibold leading-tight sm:text-3xl">{p.levelName}</h2>
          <div className="mt-1 text-xs font-medium text-muted">
            <b className="text-fg">{p.xp} XP</b> · {p.unlockedCount} of {p.badges.length} badges
          </div>
        </div>
        <Link href="/app/review" className="btn btn-sm hidden shrink-0 sm:inline-flex">
          <Brain className="h-3.5 w-3.5 text-pink" /> Quiz me
        </Link>
      </div>

      <div className="mt-5">
        <div className="h-3 overflow-hidden rounded-full border border-line bg-surface-2">
          <motion.div
            className="h-full rounded-full bg-[image:var(--rainbow)]"
            initial={{ width: 0 }}
            animate={{ width: `${Math.max(6, p.pct * 100)}%` }}
            transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }}
          />
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
          <span>{p.levelName}</span>
          <span>{p.nextName ? `${p.xpForLevel - p.xpIntoLevel} XP to ${p.nextName}` : "Max level — legend!"}</span>
        </div>
      </div>

      {next.length > 0 && (
        <div className="mt-5 grid gap-2 sm:grid-cols-3">
          {next.map((b) => (
            <div key={b.key} className="rounded-xl border border-dashed border-line bg-surface-2/60 p-3">
              <div className="flex items-center gap-2 text-sm font-bold">
                <span className="grayscale">{b.emoji}</span> {b.title}
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
                <div className="h-full rounded-full" style={{ width: `${(b.progress / b.goal) * 100}%`, background: b.tone }} />
              </div>
              <div className="mt-1 font-mono text-[10px] font-semibold text-muted">
                {b.progress}/{b.goal}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Full trophy shelf. */
export function BadgeShelf({ badges }: { badges: BadgeInfo[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      {badges.map((b, i) => (
        <motion.div
          key={b.key}
          initial={{ opacity: 0, y: 18, scale: 0.95 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "-5% 0px" }}
          transition={{ type: "spring", stiffness: 160, damping: 16, delay: (i % 5) * 0.05 }}
          whileHover={b.unlocked ? { y: -4, rotate: -1.5 } : undefined}
          className={`card relative flex flex-col items-center p-4 text-center ${b.unlocked ? "" : "opacity-70"}`}
          style={b.unlocked ? { boxShadow: `0 10px 30px -14px ${b.tone}` } : undefined}
        >
          <div
            className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl text-3xl"
            style={{ background: b.unlocked ? `color-mix(in srgb, ${b.tone} 18%, transparent)` : "var(--surface-2)" }}
          >
            {b.unlocked ? b.emoji : <Lock className="h-5 w-5 text-muted" />}
          </div>
          <div className="text-sm font-bold leading-tight">{b.title}</div>
          <p className="mt-1 text-[11.5px] leading-snug text-muted">{b.desc}</p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full" style={{ width: `${(b.progress / b.goal) * 100}%`, background: b.tone }} />
          </div>
          <div className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: b.unlocked ? b.tone : "var(--muted)" }}>
            {b.unlocked ? "Unlocked" : `${b.progress}/${b.goal}`}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

export function TrophyTitle({ count, total }: { count: number; total: number }) {
  return (
    <span className="chip chip-sun !normal-case">
      <Trophy className="h-3 w-3" /> {count}/{total} unlocked
    </span>
  );
}
