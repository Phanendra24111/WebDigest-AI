"use client";

import { motion, useInView } from "motion/react";
import { useRef } from "react";
import { RAINBOW } from "@/lib/palette";
import { CountUp } from "./ui";

export function BarSpark({ data, height = 120 }: { data: { label: string; count: number }[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  return (
    <div ref={ref}>
      <div className="flex items-end gap-1.5 border-b border-line" style={{ height }}>
        {data.map((d, i) => {
          const today = i === data.length - 1;
          return (
            <div key={d.label} className="group relative flex h-full flex-1 flex-col justify-end">
              <motion.div
                className={`w-full rounded-t-[3px] ${d.count ? "" : "bg-border"}`}
                style={d.count ? { background: today ? "linear-gradient(180deg, var(--c-orange), var(--c-pink))" : "linear-gradient(180deg, var(--c-pink), var(--c-violet))" } : undefined}
                initial={{ height: 0 }}
                animate={{ height: inView ? `${d.count ? Math.max(10, (d.count / max) * 100) : 3}%` : 0 }}
                transition={{ type: "spring", stiffness: 140, damping: 16, delay: i * 0.04 }}
              />
              <div className="pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink px-2 py-1 font-mono text-[10px] font-bold text-bg group-hover:block">
                {d.label} · {d.count}
              </div>
            </div>
          );
        })}
      </div>
      <div className="label mt-2 flex justify-between !text-[10px]">
        <span>{data[0]?.label}</span>
        <span>today</span>
      </div>
    </div>
  );
}

export function HBars({
  data,
  format = (n: number) => String(n),
  max,
}: {
  data: { name: string; n: number }[];
  color?: string;
  format?: (n: number) => string;
  max?: number;
}) {
  const m = max ?? Math.max(1, ...data.map((d) => d.n));
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  return (
    <div ref={ref} className="space-y-3.5">
      {data.map((d, i) => (
        <div key={d.name}>
          <div className="mb-1 flex justify-between text-sm font-semibold">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: RAINBOW[i % RAINBOW.length] }} />
              {d.name}
            </span>
            <span className="font-mono text-xs text-muted">{format(d.n)}</span>
          </div>
          <div className="h-3 overflow-hidden rounded-[3px] border border-line bg-surface-2">
            <motion.div
              className="h-full"
              style={{ background: `linear-gradient(90deg, color-mix(in srgb, ${RAINBOW[i % RAINBOW.length]} 55%, transparent), ${RAINBOW[i % RAINBOW.length]})`, borderRight: `2px solid ${RAINBOW[i % RAINBOW.length]}` }}
              initial={{ width: 0 }}
              animate={{ width: inView ? `${Math.min(100, (d.n / m) * 100)}%` : 0 }}
              transition={{ duration: 0.9, delay: i * 0.08, ease: [0.2, 0.8, 0.2, 1] }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Ring({ value, size = 92, label, sub }: { value: number; size?: number; label?: string; sub?: string }) {
  const r = (size - 14) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true });
  const gid = `ring-g-${size}`;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg ref={ref} width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--c-violet)" />
            <stop offset="0.55" stopColor="var(--c-pink)" />
            <stop offset="1" stopColor="var(--c-orange)" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--surface-2)" strokeWidth="10" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r + 6} stroke="var(--border)" strokeWidth="1" fill="none" strokeDasharray="2 4" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={`url(#${gid})`}
          strokeWidth="10"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: inView ? c * (1 - v) : c }}
          transition={{ duration: 1.3, ease: [0.2, 0.8, 0.2, 1] }}
        />
      </svg>
      <div className="absolute text-center leading-none">
        <div className="font-display text-2xl font-semibold">{label ?? <CountUp value={v * 100} kind="percent" />}</div>
        {sub && <div className="label mt-1 !text-[9px]">{sub}</div>}
      </div>
    </div>
  );
}

export function Stat({
  label,
  value,
  kind = "int",
  sub,
  suffix,
  icon,
  tone = "var(--c-violet)",
}: {
  label: string;
  value: number;
  kind?: "int" | "duration" | "compact" | "percent";
  sub?: string;
  suffix?: string;
  icon?: React.ReactNode;
  tone?: string;
}) {
  return (
    <div
      className="card card-tone px-5 pb-5 pt-6 transition-shadow duration-300 hover:shadow-pop sm:px-6"
      style={{ ["--tone" as string]: tone }}
    >
      <div className="flex items-center gap-2">
        {icon && (
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg"
            style={{ color: tone, background: `color-mix(in srgb, ${tone} 16%, transparent)` }}
          >
            {icon}
          </span>
        )}
        <div className="label">{label}</div>
      </div>
      <div className="mt-3 font-display text-4xl font-semibold leading-none sm:text-5xl" style={{ color: tone }}>
        <CountUp value={value} kind={kind} suffix={suffix} />
      </div>
      {sub && <div className="mt-2 text-xs font-medium text-muted">{sub}</div>}
    </div>
  );
}
