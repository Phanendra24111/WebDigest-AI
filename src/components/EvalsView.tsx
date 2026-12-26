"use client";

import { AlertCircle, FlaskConical, Loader2, Play, ShieldCheck, Target, Timer, Trophy } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { EvalCase, EvalMetrics } from "@/db/schema";
import { Ring } from "./Charts";
import { PageHead, Tip } from "./ui";

type Run = {
  id: number;
  createdAt: string;
  queryMode: string;
  answerEngine: string;
  caseCount: number;
  chunkCount: number;
  metrics: EvalMetrics;
  cases: EvalCase[];
};

const NAMES: Record<string, { name: string; desc: string }> = {
  bm25: { name: "BM25", desc: "Lexical ranking" },
  tfidf: { name: "TF-IDF cosine", desc: "Vector-space" },
  hybrid: { name: "Hybrid (RRF)", desc: "BM25 + TF-IDF fused" },
};

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

export default function EvalsView({ runs, chunkCount }: { runs: Run[]; chunkCount: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sel, setSel] = useState(0);
  const [onlyFail, setOnlyFail] = useState(false);
  const run = runs[sel];

  async function start() {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/eval", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSel(0);
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
    setBusy(false);
  }

  const m = run?.metrics;
  const hybrid = m?.retrievers.hybrid;
  const cases = run ? run.cases.filter((c) => !onlyFail || (c.rank.hybrid ?? 99) > 3) : [];

  return (
    <div className="space-y-7">
      <PageHead eyebrow="The lab · answer quality check" title="Prove it works —" accent="with numbers" desc="Not sure the answers can be trusted? The Lab quizzes WebDigest on your own library and scores how often it finds the right passage and sticks to what the sources say.">
        <button className="btn btn-primary !px-5 !py-3" onClick={start} disabled={busy || chunkCount < 3}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          {busy ? "Running experiment…" : run ? "Run again" : "Run evaluation"}
        </button>
      </PageHead>

      {err && (
        <div className="flex items-start gap-2 rounded-xl border border-bad bg-bad-soft p-3 text-sm text-bad">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {err}
        </div>
      )}

      {!run && (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <svg width="84" height="84" viewBox="0 0 64 64" fill="none" className="float mb-4"><path d="M24 6h16M28 6v18L12 52a5 5 0 0 0 4.4 7.5h31.2A5 5 0 0 0 52 52L36 24V6" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/><path d="M19 42h26l7 12a3 3 0 0 1-2.6 4.5H14.6A3 3 0 0 1 12 54z" fill="var(--hl)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round"/><circle cx="30" cy="48" r="2" fill="var(--accent)"/><circle cx="38" cy="52" r="1.6" fill="var(--accent)"/></svg>
          <h2 className="font-display text-3xl font-semibold">No experiments yet.</h2>
          <p className="mt-1 max-w-md text-sm text-muted">
            {chunkCount < 3
              ? "Digest 2–3 articles first (samples work great), then come back and run your first evaluation."
              : `You have ${chunkCount} passages indexed. Hit “Run evaluation” to generate a test set and score the pipeline.`}
          </p>
        </div>
      )}

      {run && m && hybrid && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {runs.map((r, i) => (
              <button key={r.id} onClick={() => setSel(i)} className={`chip cursor-pointer !px-3 !py-1.5 ${i === sel ? "chip-accent" : ""}`}>
                Run #{r.id} · {new Date(r.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
              </button>
            ))}
          </div>

          {(() => {
            const score = (hybrid.hit5 + m.groundedness) / 2;
            const tone = score >= 0.75 ? ["chip-ok", "Strong", "The right passage is usually found, and answers stick to their sources."] : score >= 0.5 ? ["chip-warn", "Decent", "Most answers are sound, but some questions miss the right passage. Add more articles on the topic for better coverage."] : ["chip-bad", "Needs work", "Many questions miss the right passage. Try digesting more articles, then run the evaluation again."];
            return (
              <div className="card flex flex-wrap items-center gap-4 p-5">
                <span className={`chip ${tone[0]} !px-3 !py-1.5 !text-xs`}>{tone[1]}</span>
                <p className="min-w-0 flex-1 text-sm leading-relaxed">
                  <b>In plain English:</b> for {pct(hybrid.hit5)} of test questions the right passage appeared in the top 5 results, and {pct(m.groundedness)} of answer sentences were backed by the cited text. {tone[2]}
                </p>
              </div>
            );
          })()}

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card flex items-center gap-4 p-5">
              <Ring value={hybrid.hit5} sub="Hit@5" />
              <div>
                <div className="flex items-center gap-1.5 text-sm font-bold">
                  <Target className="h-4 w-4 text-accent" /> Retrieval
                </div>
                <div className="mt-0.5 text-xs text-muted">gold passage in top-5 (hybrid)</div>
              </div>
            </div>
            <div className="card p-5">
              <div className="flex items-center gap-1.5 text-sm font-bold">
                <Trophy className="h-4 w-4 text-accent" /> <Tip tip="Mean reciprocal rank: how close to #1 the right passage lands on average. 1.0 is perfect.">MRR</Tip>
              </div>
              <div className="mt-2 font-display text-5xl font-semibold leading-none">{hybrid.mrr.toFixed(3)}</div>
              <div className="mt-0.5 text-xs text-muted">Mean reciprocal rank · hybrid</div>
            </div>
            <div className="card flex items-center gap-4 p-5">
              <Ring value={m.groundedness} sub="grounded" />
              <div>
                <div className="flex items-center gap-1.5 text-sm font-bold">
                  <ShieldCheck className="h-4 w-4 text-accent" /> <Tip tip="Share of each answer that is actually supported by the passages it cites. Higher means less made-up content.">Groundedness</Tip>
                </div>
                <div className="mt-0.5 text-xs text-muted">answers backed by the cited text</div>
              </div>
            </div>
            <div className="card p-5">
              <div className="flex items-center gap-1.5 text-sm font-bold">
                <Timer className="h-4 w-4 text-accent" /> <Tip tip="How long search takes. p50 is the typical time; p95 is the slow end.">Latency</Tip>
              </div>
              <div className="mt-2 font-display text-5xl font-semibold leading-none">
                {hybrid.p50 < 1 ? "<1" : hybrid.p50.toFixed(1)}
                <span className="text-lg text-muted"> ms</span>
              </div>
              <div className="mt-0.5 text-xs text-muted">retrieval p50 · p95 {hybrid.p95.toFixed(1)}ms · answer avg {Math.round(m.avgLatency)}ms</div>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="border-b border-line bg-surface-2 px-6 py-4">
              <h2 className="font-display text-2xl font-semibold">Retriever comparison</h2>
              <p className="text-xs text-muted">
                {run.caseCount} queries · {run.chunkCount} passages · queries by {run.queryMode === "llm" ? "Gemini (paraphrased questions)" : "keyword-dropout synthesis"} · answers by{" "}
                {run.answerEngine === "gemini" ? "Gemini" : "offline extractive engine"}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="label text-left">
                    <th className="px-6 py-3 font-semibold">Retriever</th>
                    {[["Hit@1", "Right passage ranked #1"], ["Hit@3", "Right passage in the top 3"], ["Hit@5", "Right passage in the top 5"], ["MRR", "Average closeness to #1 (1.0 is perfect)"], ["p50 ms", "Typical search time in milliseconds"]].map(([h, t]) => (
                      <th key={h} className="px-3 py-3 font-semibold"><Tip tip={t}>{h}</Tip></th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(m.retrievers).map(([k, v]) => {
                    const best = Math.max(...Object.values(m.retrievers).map((x) => x.mrr)) === v.mrr;
                    return (
                      <tr key={k} className="border-t border-border">
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-2 font-bold">
                            {NAMES[k]?.name ?? k} {best && <span className="chip chip-ok !py-0 !text-[10px]">BEST MRR</span>}
                          </div>
                          <div className="text-xs text-muted">{NAMES[k]?.desc}</div>
                        </td>
                        {[v.hit1, v.hit3, v.hit5].map((x, i) => (
                          <td key={i} className="px-3 py-3.5">
                            <div className="mb-1 font-semibold">{pct(x)}</div>
                            <div className="h-2 w-20 overflow-hidden rounded-[2px] border border-line bg-surface-2">
                              <div className="h-full bg-hl" style={{ width: `${x * 100}%` }} />
                            </div>
                          </td>
                        ))}
                        <td className="px-3 py-3.5 font-semibold">{v.mrr.toFixed(3)}</td>
                        <td className="px-3 py-3.5 text-muted">{v.p50.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            {[
              ["Citation precision", pct(m.citationPrecision), "cited passages that are the gold source"],
              ["Answer rate", pct(m.answerRate), "questions the system chose to answer"],
              ["Test set", `${run.caseCount} cases`, `seeded sample of ${run.chunkCount} passages`],
            ].map(([t, v, d]) => (
              <div key={t} className="card-flat p-5">
                <div className="label">{t}</div>
                <div className="mt-2 font-display text-3xl font-semibold">{v}</div>
                <div className="text-xs text-muted">{d}</div>
              </div>
            ))}
          </section>

          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 border-b border-line bg-surface-2 px-6 py-4">
              <div>
                <h2 className="font-display text-2xl font-semibold">Per-query results</h2>
                <p className="text-xs text-muted">Inspect failures to decide what to fix (chunking, query rewriting, reranking).</p>
              </div>
              <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs font-semibold">
                <input type="checkbox" checked={onlyFail} onChange={(e) => setOnlyFail(e.target.checked)} className="accent-[var(--accent)]" />
                Only misses (hybrid rank &gt; 3)
              </label>
            </div>
            <div className="scroll-thin max-h-[480px] overflow-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="label sticky top-0 bg-surface text-left">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Query</th>
                    <th className="px-3 py-3 font-semibold">Source</th>
                    <th className="px-3 py-3 font-semibold">BM25</th>
                    <th className="px-3 py-3 font-semibold">TF-IDF</th>
                    <th className="px-3 py-3 font-semibold">Hybrid</th>
                    <th className="px-3 py-3 font-semibold">Grounded</th>
                  </tr>
                </thead>
                <tbody>
                  {cases.map((c, i) => (
                    <tr key={i} className="border-t border-border align-top">
                      <td className="max-w-xs px-6 py-3 font-medium">{c.query}</td>
                      <td className="max-w-[180px] truncate px-3 py-3 text-xs text-muted" title={c.docTitle}>{c.docTitle}</td>
                      {["bm25", "tfidf", "hybrid"].map((k) => {
                        const r = c.rank[k];
                        return (
                          <td key={k} className="px-3 py-3">
                            <span className={`chip ${r === 1 ? "chip-ok" : r && r <= 5 ? "chip-warn" : "chip-bad"}`}>{r ? `#${r}` : "miss"}</span>
                          </td>
                        );
                      })}
                      <td className="px-3 py-3 text-xs font-semibold">{c.answer ? pct(c.grounded) : "—"}</td>
                    </tr>
                  ))}
                  {!cases.length && (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-muted">
                        No misses — every query ranked its gold passage in the top 3.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <section className="card p-6">
        <h2 className="font-display text-2xl font-semibold">Methodology (what you can defend in a review)</h2>
        <div className="mt-4 grid gap-5 text-sm leading-relaxed text-muted md:grid-cols-3">
          <div>
            <div className="mb-1 font-bold text-fg">1 · Labelled test set</div>
            Passages are sampled with a fixed seed. Each becomes a query with a known gold passage — a natural-language question from Gemini when a key is set,
            otherwise a keyword-dropout query (stopwords and ~50% of terms removed) so it never copies the passage verbatim.
          </div>
          <div>
            <div className="mb-1 font-bold text-fg">2 · Retrieval metrics</div>
            Hit@k = gold passage within the top-k. MRR = mean of 1/rank. Three retrievers are compared on identical queries, so any gain from hybrid fusion is
            measured, not assumed.
          </div>
          <div>
            <div className="mb-1 font-bold text-fg">3 · Generation metrics</div>
            Groundedness = share of answer sentences whose content words are ≥70% covered by the cited passages. Citation precision = share of cited
            passages that equal the gold source.
          </div>
        </div>
      </section>
    </div>
  );
}
