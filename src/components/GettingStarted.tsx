"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export type Step = { key: string; title: string; hint: string; href: string; cta: string; done: boolean };

/** First-run checklist: tells new users exactly what to do next. Hides itself when finished or dismissed. */
export default function GettingStarted({ steps }: { steps: Step[] }) {
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    try {
      setHidden(localStorage.getItem("wd-onboarding") === "off");
    } catch {
      setHidden(false);
    }
  }, []);

  const done = steps.filter((s) => s.done).length;
  const pct = (done / steps.length) * 100;
  const nextIdx = steps.findIndex((s) => !s.done);

  return (
    <AnimatePresence>
      {!hidden && done < steps.length && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, height: 0, marginTop: 0 }}
          transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
          className="card relative overflow-hidden p-6 sm:p-7"
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-accent/10 blur-3xl" />
          <button
            aria-label="Dismiss getting started"
            className="btn btn-ghost btn-sm absolute right-3 top-3 !p-1.5"
            onClick={() => {
              setHidden(true);
              try {
                localStorage.setItem("wd-onboarding", "off");
              } catch {}
            }}
          >
            <X className="h-4 w-4" />
          </button>

          <div className="relative flex flex-wrap items-end justify-between gap-3 pr-8">
            <div>
              <div className="label mb-1.5 text-accent">Getting started · {done} of {steps.length}</div>
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">Four small steps to get the most out of WebDigest</h2>
            </div>
          </div>

          <div className="relative mt-4 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <motion.div
              className="h-full rounded-full bg-[image:var(--rainbow)]"
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(pct, 4)}%` }}
              transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
            />
          </div>

          <ol className="relative mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => {
              const isNext = i === nextIdx;
              return (
                <motion.li
                  key={s.key}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.07 }}
                  className={`group flex flex-col rounded-xl border p-4 transition-all ${
                    s.done ? "border-transparent bg-ok-soft/60" : isNext ? "border-accent/50 bg-accent-soft/50 shadow-card" : "border-border bg-surface"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                        s.done ? "bg-ok text-white" : isNext ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted"
                      }`}
                    >
                      {s.done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                    </span>
                    <span className={`text-sm font-bold leading-tight ${s.done ? "text-muted line-through decoration-ok/60" : ""}`}>{s.title}</span>
                  </div>
                  <p className="mt-2 flex-1 text-[13px] leading-snug text-muted">{s.hint}</p>
                  {!s.done && (
                    <Link href={s.href} className={`mt-3 inline-flex items-center gap-0.5 text-[13px] font-bold ${isNext ? "text-accent" : "text-muted"} group-hover:gap-1.5`}>
                      {s.cta} <ChevronRight className="h-3.5 w-3.5 transition-all" />
                    </Link>
                  )}
                </motion.li>
              );
            })}
          </ol>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
