import { db } from "@/db";
import { chunks, documents, type Citation } from "@/db/schema";
import { eq } from "drizzle-orm";
import { geminiText, hasGemini } from "./llm";
import { buildIndex, extractiveAnswer, search, type Index, type Retriever } from "./nlp";
import { pythonAnswer } from "./python-ai";

export type Scope = { documentId?: number };

export async function loadIndex(scope: Scope = {}): Promise<{ index: Index; titles: Map<number, string> }> {
  const rows = scope.documentId
    ? await db.select().from(chunks).where(eq(chunks.documentId, scope.documentId))
    : await db.select().from(chunks);
  const docs = await db.select({ id: documents.id, title: documents.title }).from(documents);
  const titles = new Map(docs.map((d) => [d.id, d.title]));
  return {
    index: buildIndex(rows.map((r) => ({ id: r.id, documentId: r.documentId, text: r.text }))),
    titles,
  };
}

export type Answer = {
  text: string;
  citations: Citation[];
  engine: "gemini" | "local";
  latencyMs: number;
};

export const NO_ANSWER = "I couldn't find that in your saved documents. Try rephrasing, or digest a source that covers it.";

export async function answerQuestion(
  question: string,
  index: Index,
  titles: Map<number, string>,
  opts: { mode?: Retriever; k?: number; history?: { role: string; content: string }[] } = {},
): Promise<Answer> {
  const t0 = Date.now();
  const k = opts.k ?? 5;
  const hits = search(index, question, opts.mode ?? "hybrid", k);
  const all: Citation[] = hits.map((h, i) => ({
    n: i + 1,
    chunkId: h.passage.id,
    documentId: h.passage.documentId,
    title: titles.get(h.passage.documentId) ?? "Untitled",
    text: h.passage.text,
    score: Math.round(h.score * 1000) / 1000,
  }));
  if (!hits.length) return { text: NO_ANSWER, citations: [], engine: "local", latencyMs: Date.now() - t0 };

  const python = await pythonAnswer({
    question,
    passages: all.map((c) => ({ n: c.n, title: c.title, text: c.text })),
    history: (opts.history ?? []).slice(-4).map((m) => ({ role: m.role, content: m.content })),
  });
  if (python?.text) {
    const citations = python.text === NO_ANSWER ? [] : all.filter((c) => python.used.includes(c.n));
    return {
      text: python.text,
      citations: citations.length || python.text === NO_ANSWER ? citations : all.slice(0, 2),
      engine: "gemini",
      latencyMs: Date.now() - t0,
    };
  }

  if (hasGemini()) {
    const ctx = all.map((c) => `[${c.n}] (${c.title})\n${c.text}`).join("\n\n");
    const convo = (opts.history ?? [])
      .slice(-4)
      .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content.slice(0, 400)}`)
      .join("\n");
    const out = await geminiText(
      `${convo ? `Conversation so far:\n${convo}\n\n` : ""}PASSAGES:\n${ctx}\n\nQUESTION: ${question}\n\nAnswer using ONLY the passages. Cite every claim with its passage number in square brackets like [1] or [2][3]. Be concise (max 6 sentences) and use plain text, no markdown headings. If the passages don't contain the answer, reply exactly: ${NO_ANSWER}`,
      "You are WebDigest AI. You answer strictly from supplied passages and always cite them. Never use outside knowledge.",
    );
    if (out) {
      const used = new Set([...out.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])));
      const citations = out.trim() === NO_ANSWER ? [] : all.filter((c) => used.has(c.n));
      return {
        text: out.trim(),
        citations: citations.length || out.trim() === NO_ANSWER ? citations : all.slice(0, 2),
        engine: "gemini",
        latencyMs: Date.now() - t0,
      };
    }
  }

  const ex = extractiveAnswer(question, hits, index);
  if (!ex.text) return { text: NO_ANSWER, citations: [], engine: "local", latencyMs: Date.now() - t0 };
  return {
    text: ex.text,
    citations: all.filter((c) => ex.used.includes(c.n - 1)),
    engine: "local",
    latencyMs: Date.now() - t0,
  };
}
