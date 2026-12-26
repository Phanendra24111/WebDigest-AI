"use client";

import { AnimatePresence, motion } from "motion/react";
import { Newspaper, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

type Brief = {
  headline: string;
  engine: string;
  count: number;
  sections: { title: string; items: { text: string; documentId: number; docTitle: string }[] }[];
};

export default function DailyBrief({ disabled }: { disabled?: boolean }) {
  const [brief, setBrief] = useState<Brief | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function run() {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/brief", { method: "POST", body: "{}" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setBrief(data.brief);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
    setBusy(false);
  }

  return (
    <div className="card relative h-full overflow-hidden p-6">
      <div className="halftone pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-60" />
      <div className="relative flex items-start gap-3">
        <div>
          <div className="label mb-1 flex items-center gap-1.5">
            <Newspaper className="h-3 w-3" /> The Brief
          </div>
          <h2 className="font-display text-2xl font-semibold leading-tight">
            Everything you read, <em className="text-accent">in one page.</em>
          </h2>
        </div>
      </div>
      <div className="dotted-rule my-4" />

      {!brief && !busy && (
        <div>
          <p className="text-sm leading-relaxed text-muted">
            {err || (disabled ? "Digest a couple of articles and I'll weave them into a single front page." : "I'll read across your latest digests and group what matters by theme.")}
          </p>
          <button className="btn btn-sm mt-4" onClick={run} disabled={disabled}>
            <RefreshCw className="h-3.5 w-3.5" /> Print today&apos;s brief
          </button>
        </div>
      )}

      {busy && (
        <div className="space-y-2.5 py-2">
          {[90, 100, 72, 96, 60].map((w, i) => (
            <div key={i} className="skeleton h-3" style={{ width: `${w}%`, animationDelay: `${i * 0.1}s` }} />
          ))}
          <div className="label pt-2">
            <span className="dot" /> <span className="dot" /> <span className="dot" /> setting type
          </div>
        </div>
      )}

      <AnimatePresence>
        {brief && !busy && (
          <motion.div initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.07 } } }} className="space-y-5">
            <motion.p variants={{ h: { opacity: 0, y: 10 }, s: { opacity: 1, y: 0 } }} className="dropcap font-display text-[1.05rem] font-medium leading-snug">
              {brief.headline}
            </motion.p>
            {brief.sections.map((s) => (
              <motion.div key={s.title} variants={{ h: { opacity: 0, y: 10 }, s: { opacity: 1, y: 0 } }}>
                <div className="label mb-2 text-accent">{s.title}</div>
                <ul className="space-y-2.5">
                  {s.items.map((it, i) => (
                    <li key={i} className="flex gap-2.5 text-sm leading-relaxed">
                      <span className="mt-[0.55rem] h-1.5 w-1.5 shrink-0 rotate-45 bg-accent" />
                      <span>
                        {it.text}{" "}
                        <Link href={`/app/doc/${it.documentId}`} className="cite !align-baseline" title={it.docTitle}>
                          {it.documentId}
                        </Link>
                      </span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
            <div className="flex items-center justify-between">
              <span className="label !text-[10px]">
                from {brief.count} articles · {brief.engine === "gemini" ? "Gemini" : "offline engine"}
              </span>
              <button className="btn btn-ghost btn-sm" onClick={run}>
                <RefreshCw className="h-3 w-3" /> reprint
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
