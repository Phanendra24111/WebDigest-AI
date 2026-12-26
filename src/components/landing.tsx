"use client";

import { AnimatePresence, motion, useInView } from "motion/react";
import { Plus, RotateCcw, Scissors } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CountUp } from "./ui";

/* ------------------------------------------------------------------ hero title */
export function HeroTitle() {
  const words1 = ["The", "internet"];
  return (
    <h1 className="font-display text-[clamp(3rem,7.4vw,6.2rem)] font-semibold leading-[0.9]">
      <span className="block overflow-hidden pb-2">
        {words1.map((w, i) => (
          <motion.span
            key={w}
            className="mr-[0.22em] inline-block"
            initial={{ y: "110%", rotate: 4 }}
            animate={{ y: 0, rotate: 0 }}
            transition={{ duration: 0.8, delay: 0.1 + i * 0.1, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {w}
          </motion.span>
        ))}
      </span>
      <span className="block overflow-hidden pb-3">
        <motion.span
          className="mr-[0.22em] inline-block"
          initial={{ y: "110%", rotate: 4 }}
          animate={{ y: 0, rotate: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
        >
          is
        </motion.span>
        <motion.span
          className="relative inline-block italic"
          initial={{ y: "110%", rotate: 4 }}
          animate={{ y: 0, rotate: 0 }}
          transition={{ duration: 0.8, delay: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
        >
          too long.
          <svg className="pointer-events-none absolute -inset-x-6 -inset-y-3 h-[calc(100%+1.5rem)] w-[calc(100%+3rem)] overflow-visible" viewBox="0 0 300 100" preserveAspectRatio="none" fill="none">
            <motion.path
              d="M20 58 C 10 20, 120 6, 190 10 C 270 14, 296 38, 284 66 C 270 96, 150 98, 70 90 C 20 84, 4 62, 30 40"
              stroke="var(--accent-2)"
              strokeWidth="4"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.1, delay: 1.1, ease: [0.6, 0, 0.2, 1] }}
            />
          </svg>
        </motion.span>
      </span>
    </h1>
  );
}

/* ------------------------------------------------------------------ cut-the-noise demo */
type S = { t: string; signal: boolean };
const SENTENCES: S[] = [
  { t: "It was a Tuesday morning, the kind where the coffee machine breaks and the inbox won't stop, when I first started wondering what we were all doing here.", signal: false },
  { t: "Before we begin, a quick word from our sponsors, and a gentle reminder to subscribe to our newsletter.", signal: false },
  { t: "A trial across 61 companies found revenue stayed flat while burnout fell sharply.", signal: true },
  { t: "Of course, opinions vary wildly, and people have been arguing about work since the dawn of time.", signal: false },
  { t: "Anyone who has sat through a three-hour meeting will understand the appeal.", signal: false },
  { t: "More than 90% of the firms kept the shorter week once the trial ended.", signal: true },
  { t: "Scroll down for twelve photos of beautiful home offices you can steal ideas from.", signal: false },
  { t: "The catch: hospitals, shops and factories can't simply close on Fridays.", signal: true },
  { t: "We reached out to several experts, all of whom were very busy but very kind.", signal: false },
];
const wc = (s: string) => s.split(/\s+/).length;
const TOTAL = SENTENCES.reduce((a, s) => a + wc(s.t), 0);
const KEPT = SENTENCES.filter((s) => s.signal).reduce((a, s) => a + wc(s.t), 0);

export function NoiseDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const [phase, setPhase] = useState<"raw" | "striking" | "cut">("raw");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const cut = () => {
    timers.current.forEach(clearTimeout);
    setPhase("striking");
    timers.current = [setTimeout(() => setPhase("cut"), 1500)];
  };
  const reset = () => {
    timers.current.forEach(clearTimeout);
    setPhase("raw");
  };

  useEffect(() => {
    if (!inView) return;
    const t = setTimeout(cut, 2400);
    return () => clearTimeout(t);
  }, [inView]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const words = phase === "cut" ? KEPT : TOTAL;

  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[34rem]">
      <div className="absolute inset-0 translate-x-3 translate-y-3 rotate-2 rounded-xl border border-line bg-hl" />
      <motion.div
        initial={{ opacity: 0, y: 40, rotate: 3 }}
        animate={{ opacity: 1, y: 0, rotate: -1.2 }}
        transition={{ duration: 0.9, delay: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
        className="card relative p-6 sm:p-8"
      >
        <span className="tape -top-3 left-10 -rotate-3" />
        <span className="tape -top-3 right-10 rotate-6" />

        <div className="label mb-3 flex items-center justify-between !text-[10px]">
          <span>longreads.example / opinion</span>
          <span>{phase === "cut" ? "digested" : "18 min read"}</span>
        </div>
        <h3 className="font-display mb-4 text-2xl font-semibold leading-tight sm:text-[1.7rem]">Why Everyone Is Suddenly Talking About the Four-Day Week</h3>
        <div className="dotted-rule mb-4" />

        <div className="space-y-2.5 text-[14px] leading-relaxed">
          {SENTENCES.map((s, i) => {
            const collapsed = phase === "cut" && !s.signal;
            const struck = phase !== "raw" && !s.signal;
            const marked = phase !== "raw" && s.signal;
            return (
              <motion.p
                key={i}
                initial={false}
                animate={{ height: collapsed ? 0 : "auto", opacity: collapsed ? 0 : 1, marginTop: collapsed ? 0 : undefined }}
                transition={{ duration: 0.55, delay: collapsed ? (i % 5) * 0.06 : 0, ease: [0.2, 0.8, 0.2, 1] }}
                className="overflow-hidden"
              >
                <span
                  className={s.signal ? `mark ${marked ? "on font-semibold" : ""}` : `strike ${struck ? "on" : ""}`}
                  style={{ ["--strike-delay" as string]: `${i * 0.12}s`, ["--mark-delay" as string]: `${0.5 + i * 0.1}s` }}
                >
                  {s.t}
                </span>
              </motion.p>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
          <div>
            <div className="label !text-[10px]">word count</div>
            <div className="font-display text-3xl font-semibold leading-none">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={words} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} className="inline-block">
                  {words}
                </motion.span>
              </AnimatePresence>
              <span className="ml-1.5 font-mono text-xs font-medium text-muted">words</span>
            </div>
          </div>
          <button onClick={phase === "cut" ? reset : cut} className="btn btn-sm" disabled={phase === "striking"}>
            {phase === "cut" ? (
              <>
                <RotateCcw className="h-3.5 w-3.5" /> Put the noise back
              </>
            ) : (
              <>
                <Scissors className="h-3.5 w-3.5" /> Cut the noise
              </>
            )}
          </button>
        </div>

        <AnimatePresence>
          {phase === "cut" && (
            <motion.div
              className="pointer-events-none absolute -right-5 -top-6 z-10"
              initial={{ scale: 3, opacity: 0, rotate: 24 }}
              animate={{ scale: 1, opacity: 1, rotate: 11 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ type: "spring", stiffness: 420, damping: 15 }}
            >
              <span className="stamp bg-bg/80 text-xl">−{Math.round((1 - KEPT / TOTAL) * 100)}% noise</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ mini visuals for the bento */
export function MiniSignal() {
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, { once: true, margin: "-20% 0px" });
  const lines = [
    ["Retrieval-augmented generation grounds a model in ", "private data, cutting hallucination", " without retraining."],
    ["Teams adopt it for ", "freshness: a policy changed on Monday is quotable on Tuesday", "."],
    ["Hybrid search beats either method alone, because ", "keywords catch exact names while embeddings catch paraphrases", "."],
  ];
  return (
    <div ref={ref} className="font-display space-y-2 text-[15px] leading-snug">
      {lines.map(([a, b, c], i) => (
        <p key={i}>
          <span className="opacity-40">{a}</span>
          <span className={`mark ${on ? "on" : ""}`} style={{ ["--mark-delay" as string]: `${0.3 + i * 0.5}s` }}>
            <b className="font-semibold">{b}</b>
          </span>
          <span className="opacity-40">{c}</span>
        </p>
      ))}
    </div>
  );
}

export function MiniLab() {
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, { once: true, margin: "-20% 0px" });
  const rows: [string, number][] = [
    ["BM25", 0.71],
    ["TF-IDF", 0.64],
    ["Hybrid · RRF", 0.89],
  ];
  return (
    <div ref={ref} className="space-y-3">
      {rows.map(([n, v], i) => (
        <div key={n}>
          <div className="mb-1 flex justify-between font-mono text-[11px] font-bold">
            <span>{n}</span>
            <span>{on ? <CountUp value={v * 100} kind="percent" /> : "0%"}</span>
          </div>
          <div className="h-3 border border-line bg-surface-2">
            <motion.div className={`h-full ${i === 2 ? "bg-accent" : "bg-ink"}`} initial={{ width: 0 }} animate={{ width: on ? `${v * 100}%` : 0 }} transition={{ duration: 1, delay: 0.2 + i * 0.2, ease: [0.2, 0.8, 0.2, 1] }} />
          </div>
        </div>
      ))}
      <div className="label !text-[9px]">illustrative · hit@5 on a sample set</div>
    </div>
  );
}

export function MiniChat() {
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, { once: true, margin: "-20% 0px" });
  return (
    <div ref={ref} className="space-y-3 text-sm">
      <motion.div initial={{ opacity: 0, x: 20 }} animate={on ? { opacity: 1, x: 0 } : {}} transition={{ delay: 0.2 }} className="ml-auto w-fit max-w-[90%] rounded-lg rounded-br-none bg-white px-3 py-2 font-medium text-[#0a2540]">
        Why do teams pick RAG over fine-tuning?
      </motion.div>
      <motion.div initial={{ opacity: 0, x: -20 }} animate={on ? { opacity: 1, x: 0 } : {}} transition={{ delay: 0.9 }} className="w-fit max-w-[95%] leading-relaxed">
        Knowledge stays fresh — a retrieval index updates in minutes<span className="cite">1</span> — and answers can be traced back to a source<span className="cite">2</span>.
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ FAQ */
export function Faq({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="border-t border-line">
      {items.map(([q, a], i) => {
        const on = open === i;
        return (
          <div key={q} className="border-b border-line">
            <button onClick={() => setOpen(on ? null : i)} className="group flex w-full items-center gap-5 py-5 text-left">
              <span className="font-mono text-xs font-bold text-accent">{String(i + 1).padStart(2, "0")}</span>
              <span className="font-display flex-1 text-xl font-semibold leading-tight sm:text-2xl">
                <span className={on ? "mark on" : "mark"}>{q}</span>
              </span>
              <motion.span animate={{ rotate: on ? 135 : 0 }} className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface group-hover:bg-hl group-hover:text-on-hl">
                <Plus className="h-4 w-4" />
              </motion.span>
            </button>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }} className="overflow-hidden">
                  <p className="max-w-2xl pb-6 pl-10 text-[15px] leading-relaxed text-muted">{a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ tiny live ticker under hero */
export function LiveTicker() {
  const msgs = useMemo(
    () => [
      "14 minutes of preamble — skipped.",
      "4,200 words → 6 lines.",
      "Ask a question. Get the receipt.",
      "Close the tab. Keep the point.",
    ],
    [],
  );
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % msgs.length), 3200);
    return () => clearInterval(t);
  }, [msgs.length]);
  return (
    <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-wider text-muted">
      <span className="live-dot" />
      <AnimatePresence mode="wait">
        <motion.span key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
          {msgs[i]}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
