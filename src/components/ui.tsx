"use client";

import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** Fade + rise when scrolled into view. */
export function Reveal({
  children,
  delay = 0,
  y = 22,
  className = "",
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: "div" | "li" | "section" | "p";
}) {
  const M = motion[as] as typeof motion.div;
  return (
    <M
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8% 0px" }}
      transition={{ duration: 0.65, delay, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </M>
  );
}

/** Highlighter-pen swipe that draws itself once the text is on screen. */
export function Mark({
  children,
  delay = 0.15,
  tall = false,
  force,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  tall?: boolean;
  force?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const on = force ?? inView;
  return (
    <span
      ref={ref}
      className={`mark ${tall ? "mark-tall" : ""} ${on ? "on" : ""} ${className}`}
      style={{ ["--mark-delay" as string]: `${delay}s` }}
    >
      {children}
    </span>
  );
}

export function fmtDuration(m: number) {
  if (m < 60) return `${Math.round(m)}m`;
  const h = Math.floor(m / 60);
  const r = Math.round(m % 60);
  return r ? `${h}h ${r}m` : `${h}h`;
}

/** Number that counts up the first time it is seen. */
export function CountUp({
  value,
  kind = "int",
  suffix = "",
  duration = 1.4,
  className = "",
}: {
  value: number;
  kind?: "int" | "duration" | "compact" | "percent";
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => {
    if (kind === "duration") return fmtDuration(v);
    if (kind === "compact") return v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(Math.round(v));
    if (kind === "percent") return `${Math.round(v)}%`;
    return String(Math.round(v));
  });
  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      mv.set(value);
      return;
    }
    const c = animate(mv, value, { duration, ease: [0.16, 1, 0.3, 1] });
    return () => c.stop();
  }, [inView, value, duration, mv, reduce]);
  return (
    <span ref={ref} className={className}>
      <motion.span>{text}</motion.span>
      {suffix}
    </span>
  );
}

/** Segmented control with a marker that slides between options. */
export function Seg<T extends string>({
  id,
  options,
  value,
  onChange,
  small = false,
}: {
  id: string;
  options: [T, string][];
  value: T;
  onChange: (v: T) => void;
  small?: boolean;
}) {
  return (
    <div className="inline-flex flex-wrap gap-0.5 rounded-xl border border-line bg-surface-2 p-0.5">
      {options.map(([v, l]) => (
        <button
          key={v}
          type="button"
          data-active={value === v}
          className={`tab ${small ? "!px-2.5 !py-1 !text-xs" : ""}`}
          onClick={() => onChange(v)}
        >
          {value === v && (
            <motion.span
              layoutId={`seg-${id}`}
              className="absolute inset-0 rounded-[7px] bg-hl shadow-[0_1px_2px_rgba(10,37,64,0.12)]"
              transition={{ type: "spring", stiffness: 500, damping: 36 }}
            />
          )}
          <span className={`relative ${value === v ? "text-on-hl" : ""}`}>{l}</span>
        </button>
      ))}
    </div>
  );
}

/** Types text out letter by letter. */
export function Typewriter({ text, speed = 14, className = "", onDone }: { text: string; speed?: number; className?: string; onDone?: () => void }) {
  const [n, setN] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) {
      setN(text.length);
      onDone?.();
      return;
    }
    setN(0);
    let i = 0;
    const t = setInterval(() => {
      i += Math.max(1, Math.round(text.length / 260));
      setN(Math.min(i, text.length));
      if (i >= text.length) {
        clearInterval(t);
        onDone?.();
      }
    }, speed);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  return <span className={className}>{text.slice(0, n)}</span>;
}

/** Inline jargon helper: dotted underline + hover/focus tooltip. */
export function Tip({ children, tip }: { children: ReactNode; tip: string }) {
  return (
    <span className="tip" data-tip={tip} tabIndex={0}>
      {children}
    </span>
  );
}

/** Page heading used across app screens. */
export function PageHead({
  eyebrow,
  title,
  accent,
  desc,
  children,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  desc?: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div className="min-w-0">
        <div className="label mb-2 flex items-center gap-2">
          <span className="inline-block h-2 w-2 rotate-45 rounded-[2px] bg-accent" /> {eyebrow}
        </div>
        <h1 className="font-display text-4xl font-semibold leading-[1.02] sm:text-5xl">
          {title} {accent && <Mark tall><em className="font-medium">{accent}</em></Mark>}
        </h1>
        {desc && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{desc}</p>}
      </div>
      {children}
    </header>
  );
}
