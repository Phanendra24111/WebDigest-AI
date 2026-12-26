"use client";

import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, ArrowRight, Check, ClipboardPaste, Link2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SAMPLE_META } from "@/lib/sample-meta";
import { Seg } from "./ui";

const STAGES = [
  ["Fetching the page", "knocking on the door"],
  ["Stripping the noise", "ads, preamble, throat-clearing"],
  ["Finding the signal", "what actually matters"],
  ["Writing it up", "tl;dr, key points, receipts"],
] as const;

const EXAMPLES = [
  "https://stratechery.com/the-long-read-you-keep-postponing",
  "https://www.nytimes.com/…/a-3,000-word-feature",
  "https://some-blog.dev/why-we-rewrote-everything-in-rust",
  "https://arxiv.org/abs/a-paper-you-meant-to-read",
];

const LEN_HINT = { brief: "≈ 3 bullets · fastest to read", standard: "≈ 5 bullets · the sweet spot", detailed: "≈ 8 bullets · more nuance" } as const;
const STYLE_HINT = { executive: "Crisp and decision-oriented", student: "Explains terms, good for studying", simple: "No jargon, easy to follow" } as const;

const WIDTHS = [92, 78, 96, 64, 88, 98, 72, 90, 58, 94, 82, 97, 68, 86, 76, 60];
const SIGNAL = new Set([3, 8, 12]);

function DigestScene({ stage }: { stage: number }) {
  return (
    <motion.div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-bg/90 px-4 backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="grid w-full max-w-3xl items-center gap-8 md:grid-cols-[1.2fr_1fr]">
        <motion.div
          className="card relative -rotate-1 p-6 shadow-pop"
          initial={{ y: 40, rotate: -6, opacity: 0 }}
          animate={{ y: 0, rotate: -1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 160, damping: 18 }}
        >
          <span className="tape -top-3 left-8 rotate-[-4deg]" />
          <div className="mb-4 h-3 w-2/5 rounded-sm bg-ink/80" />
          <div className="space-y-2.5">
            {WIDTHS.map((w, i) => {
              const signal = SIGNAL.has(i);
              const struck = stage >= 1 && !signal;
              const gone = stage >= 2 && !signal;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{
                    opacity: gone ? 0 : 1,
                    x: 0,
                    height: gone ? 0 : 10,
                    marginTop: gone ? 0 : undefined,
                  }}
                  transition={{
                    opacity: { duration: 0.4, delay: gone ? (i % 8) * 0.05 : i * 0.035 },
                    height: { duration: 0.45, delay: gone ? (i % 8) * 0.05 + 0.1 : 0 },
                    x: { delay: i * 0.035 },
                  }}
                  className="relative overflow-hidden"
                  style={{ width: `${w}%` }}
                >
                  <div className={`h-2.5 w-full rounded-sm ${signal && stage >= 2 ? "bg-ink" : "bg-ink/20"}`} />
                  {/* strike line */}
                  <motion.div
                    className="absolute left-0 top-1/2 h-[2px] -translate-y-1/2 bg-accent"
                    initial={{ width: 0 }}
                    animate={{ width: struck ? "100%" : 0 }}
                    transition={{ duration: 0.4, delay: struck ? (i % 8) * 0.07 : 0 }}
                  />
                  {/* highlighter */}
                  {signal && (
                    <motion.div
                      className="absolute inset-y-0 left-0 -z-0 rounded-sm bg-hl mix-blend-multiply"
                      initial={{ width: 0 }}
                      animate={{ width: stage >= 2 ? "100%" : 0 }}
                      transition={{ duration: 0.7, delay: 0.5 + (i % 4) * 0.2 }}
                      style={{ height: "170%", top: "-35%" }}
                    />
                  )}
                </motion.div>
              );
            })}
          </div>
          <AnimatePresence>
            {stage >= 3 && (
              <motion.div
                className="absolute -right-3 -top-4 rotate-12"
                initial={{ scale: 2.4, opacity: 0, rotate: 30 }}
                animate={{ scale: 1, opacity: 1, rotate: 12 }}
                transition={{ type: "spring", stiffness: 380, damping: 16 }}
              >
                <span className="stamp bg-bg/70 text-lg">Digesting</span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <div>
          <div className="label mb-4">Working on it</div>
          <ol className="space-y-4">
            {STAGES.map(([t, d], i) => (
              <motion.li
                key={t}
                className="flex items-start gap-3"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: i <= stage ? 1 : 0.28, x: 0 }}
                transition={{ delay: i * 0.12 }}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-line font-mono text-[11px] font-bold ${
                    i < stage ? "bg-ink text-bg" : i === stage ? "bg-hl text-on-hl" : ""
                  }`}
                >
                  {i < stage ? <Check className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span>
                  <span className="font-display text-xl font-semibold leading-none">{t}</span>
                  <span className={`block text-xs text-muted ${i === stage ? "caret" : ""}`}>{d}</span>
                </span>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </motion.div>
  );
}

export default function DigestForm() {
  const router = useRouter();
  const [tab, setTab] = useState<"url" | "text">("url");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [length, setLength] = useState<"brief" | "standard" | "detailed">("standard");
  const [style, setStyle] = useState<"executive" | "student" | "simple">("executive");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState("");
  const [ph, setPh] = useState("");
  const [focus, setFocus] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // typewriter placeholder cycling through example links
  useEffect(() => {
    if (url || focus) return;
    let ex = 0;
    let i = 0;
    let dir = 1;
    let hold = 0;
    const t = setInterval(() => {
      if (hold > 0) {
        hold--;
        return;
      }
      i += dir;
      setPh(EXAMPLES[ex].slice(0, i));
      if (i >= EXAMPLES[ex].length) {
        dir = -1;
        hold = 28;
      } else if (i <= 0) {
        dir = 1;
        ex = (ex + 1) % EXAMPLES.length;
        hold = 6;
      }
    }, 42);
    return () => clearInterval(t);
  }, [url, focus]);

  useEffect(() => {
    if (!busy) return;
    setStage(0);
    const t = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 1700);
    return () => clearInterval(t);
  }, [busy]);

  async function submit(payload: Record<string, unknown>) {
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/digest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ length, style, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      router.push(`/app/doc/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setBusy(false);
    }
  }

  return (
    <div>
      <AnimatePresence>{busy && <DigestScene stage={stage} />}</AnimatePresence>

      <div className="mb-3 flex items-center justify-between">
        <Seg
          id="digest-tab"
          value={tab}
          onChange={setTab}
          options={[
            ["url", "A link"],
            ["text", "Pasted text"],
          ]}
        />
        <button
          type="button"
          className="label hidden items-center gap-1.5 hover:text-fg sm:flex"
          onClick={async () => {
            try {
              const t = await navigator.clipboard.readText();
              if (/^https?:\/\//i.test(t.trim())) {
                setTab("url");
                setUrl(t.trim());
                inputRef.current?.focus();
              }
            } catch {}
          }}
        >
          <ClipboardPaste className="h-3 w-3" /> paste from clipboard
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (busy) return;
          if (tab === "url") {
            if (!url.trim()) return setError("Paste an article link first.");
            submit({ url });
          } else {
            submit({ text, title });
          }
        }}
      >
        {tab === "url" ? (
          <div className="group relative flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Link2 className="pointer-events-none absolute left-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-muted" />
              <input
                ref={inputRef}
                className={`input !py-4 !pl-12 !text-base sm:!text-lg ${!url && !focus ? "caret-transparent" : ""}`}
                placeholder={focus ? "Paste any article link…" : ph || " "}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onFocus={() => setFocus(true)}
                onBlur={() => setFocus(false)}
                disabled={busy}
                autoFocus
              />
            </div>
            <button className="btn btn-primary !px-7 !py-4 !text-base" disabled={busy}>
              Cut the noise <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <input className="input" placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} disabled={busy} />
            <textarea
              className="input min-h-40 resize-y leading-relaxed"
              placeholder="Paste an article, report, transcript or your own notes (60+ words)…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={busy}
            />
            <div className="flex items-center gap-3">
              <button className="btn btn-primary !py-3" disabled={busy}>
                Cut the noise <ArrowRight className="h-4 w-4" />
              </button>
              <span className="label">{text.trim() ? text.trim().split(/\s+/).length : 0} words</span>
            </div>
          </div>
        )}
      </form>

      <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-3">
        <div className="flex items-center gap-2.5">
          <span className="label">How much</span>
          <Seg id="len" value={length} onChange={setLength} small options={[["brief", "Just the gist"], ["standard", "Standard"], ["detailed", "Detailed"]]} />
        </div>
        <div className="flex items-center gap-2.5">
          <span className="label">Voice</span>
          <Seg id="sty" value={style} onChange={setStyle} small options={[["executive", "Executive"], ["student", "Student"], ["simple", "Plain English"]]} />
        </div>
      </div>

      <p className="mt-2.5 text-xs text-muted">
        <b className="font-semibold text-fg">{LEN_HINT[length]}</b> · <b className="font-semibold text-fg">{STYLE_HINT[style]}</b>. You can rewrite any digest later without re-fetching.
      </p>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-bad/40 bg-bad-soft p-3 text-sm text-bad">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {error}
                {tab === "url" && (
                  <>
                    {" "}
                    <button type="button" className="font-bold underline" onClick={() => { setTab("text"); setError(""); }}>
                      Paste the article text instead →
                    </button>
                  </>
                )}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-dashed border-border pt-5">
        <span className="label">No link handy? Try a sample →</span>
        {SAMPLE_META.map((s, i) => (
          <motion.button
            key={s.id}
            type="button"
            disabled={busy}
            onClick={() => submit({ sampleId: s.id })}
            whileHover={{ y: -3, rotate: i % 2 ? 1.5 : -1.5 }}
            whileTap={{ scale: 0.96 }}
            className="rounded-lg border border-dashed border-line bg-surface px-3 py-1.5 text-xs font-bold"
            style={{ rotate: i % 2 ? 0.8 : -0.8 }}
          >
            {s.short}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
