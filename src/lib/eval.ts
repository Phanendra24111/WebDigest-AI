import { db } from "@/db";
import { chunks, documents, evalRuns, type EvalCase, type EvalMetrics } from "@/db/schema";
import { geminiJSON, hasGemini } from "./llm";
import {
  buildIndex,
  countWords,
  groundedness,
  mulberry32,
  search,
  splitSentences,
  STOP,
  type Retriever,
  words,
} from "./nlp";
import { answerQuestion, NO_ANSWER } from "./rag";

const RETRIEVERS: Retriever[] = ["bm25", "tfidf", "hybrid"];

function pct(values: number[], p: number) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
}

// Keyword-dropout query: take a sentence from the passage, drop stopwords and ~50% of remaining words.
function syntheticQuery(text: string, rnd: () => number): string {
  const sents = splitSentences(text).filter((s) => countWords(s) >= 9);
  const s = sents[Math.floor(rnd() * sents.length)] ?? text;
  const kept = words(s).filter((w) => !STOP.has(w) && w.length > 2);
  const dropped = kept.filter(() => rnd() > 0.5);
  const final = dropped.length >= 3 ? dropped : kept;
  return final.slice(0, 6).join(" ");
}

export async function runEval(maxCases = 30) {
  const rows = await db.select().from(chunks);
  const docs = await db.select({ id: documents.id, title: documents.title }).from(documents);
  const titles = new Map(docs.map((d) => [d.id, d.title]));
  const usable = rows.filter((r) => r.wordCount >= 40);
  if (usable.length < 3) throw new Error("Digest at least 2–3 articles first so there's enough data to evaluate.");

  const rnd = mulberry32(42);
  const sample = [...usable].sort(() => rnd() - 0.5).slice(0, maxCases);
  const index = buildIndex(rows.map((r) => ({ id: r.id, documentId: r.documentId, text: r.text })));

  // 1. Build the labelled test set
  let queryMode: "llm" | "synthetic" = "synthetic";
  let queries: string[] = sample.map((c) => syntheticQuery(c.text, rnd));
  if (hasGemini()) {
    const out = await geminiJSON<{ questions: string[] }>(
      `For each numbered passage write ONE natural-language question that is answered by that passage and uses different wording than the passage. Return JSON {"questions": [...]} with exactly ${sample.length} strings in order.\n\n${sample
        .map((c, i) => `${i + 1}. ${c.text}`)
        .join("\n\n")}`,
    );
    if (out?.questions?.length === sample.length) {
      queries = out.questions.map(String);
      queryMode = "llm";
    }
  }

  // 2. Retrieval metrics per retriever
  const stats: Record<string, { ranks: (number | null)[]; lat: number[] }> = {};
  for (const r of RETRIEVERS) stats[r] = { ranks: [], lat: [] };
  const cases: EvalCase[] = [];
  const K = 10;
  sample.forEach((gold, i) => {
    const rankRecord: Record<string, number | null> = {};
    for (const r of RETRIEVERS) {
      const t0 = performance.now();
      const hits = search(index, queries[i], r, K);
      stats[r].lat.push(performance.now() - t0);
      const pos = hits.findIndex((h) => h.passage.id === gold.id);
      const rank = pos === -1 ? null : pos + 1;
      stats[r].ranks.push(rank);
      rankRecord[r] = rank;
    }
    cases.push({
      query: queries[i],
      docTitle: titles.get(gold.documentId) ?? "",
      goldChunkId: gold.id,
      rank: rankRecord,
      grounded: 0,
      answer: "",
      latencyMs: 0,
    });
  });

  // 3. Generation metrics (groundedness + citation precision) on a subset
  const genCount = Math.min(sample.length, hasGemini() ? 10 : 20);
  let groundSum = 0;
  let answered = 0;
  let citeHit = 0;
  let citeTotal = 0;
  const latencies: number[] = [];
  const { titles: t2 } = { titles };
  for (let i = 0; i < genCount; i++) {
    const a = await answerQuestion(queries[i], index, t2, { mode: "hybrid", k: 5 });
    const ok = a.text !== NO_ANSWER;
    const g = ok ? groundedness(a.text, a.citations.map((c) => c.text)) : 0;
    cases[i].grounded = Math.round(g * 100) / 100;
    cases[i].answer = a.text.slice(0, 400);
    cases[i].latencyMs = a.latencyMs;
    latencies.push(a.latencyMs);
    if (ok) {
      answered++;
      groundSum += g;
      citeTotal += a.citations.length;
      citeHit += a.citations.filter((c) => c.chunkId === sample[i].id).length;
    }
  }

  const n = sample.length;
  const metrics: EvalMetrics = {
    retrievers: {},
    groundedness: answered ? groundSum / answered : 0,
    citationPrecision: citeTotal ? citeHit / citeTotal : 0,
    answerRate: genCount ? answered / genCount : 0,
    avgLatency: latencies.length ? latencies.reduce((a, b) => a + b, 0) / latencies.length : 0,
  };
  for (const r of RETRIEVERS) {
    const rk = stats[r].ranks;
    metrics.retrievers[r] = {
      hit1: rk.filter((x) => x === 1).length / n,
      hit3: rk.filter((x) => x !== null && x <= 3).length / n,
      hit5: rk.filter((x) => x !== null && x <= 5).length / n,
      mrr: rk.reduce<number>((a, x) => a + (x ? 1 / x : 0), 0) / n,
      p50: pct(stats[r].lat, 50),
      p95: pct(stats[r].lat, 95),
    };
  }

  const [run] = await db
    .insert(evalRuns)
    .values({
      queryMode,
      answerEngine: hasGemini() ? "gemini" : "local",
      caseCount: n,
      chunkCount: rows.length,
      metrics,
      cases,
    })
    .returning();
  return run;
}
