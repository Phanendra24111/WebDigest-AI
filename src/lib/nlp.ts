// Dependency-free NLP toolkit: powers the offline engine and the retrieval layer.

export const STOP = new Set(
  `a about above after again against all also am an and any are aren't as at be because been before being below between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down during each few for from further had hadn't has hasn't have haven't having he he'd he'll he's her here here's hers herself him himself his how how's i i'd i'll i'm i've if in into is isn't it it's its itself let's me more most mustn't my myself no nor not of off on once only or other ought our ours ourselves out over own same shan't she she'd she'll she's should shouldn't so some such than that that's the their theirs them themselves then there there's these they they'd they'll they're they've this those through to too under until up very was wasn't we we'd we'll we're we've were weren't what what's when when's where where's which while who who's whom why why's with won't would wouldn't you you'd you'll you're you've your yours yourself yourselves will just one two new may might many much said says say get got like also use used using however according per via s t`
    .split(/\s+/),
);

function stem(w: string): string {
  if (w.length > 4) {
    if (w.endsWith("ies")) return w.slice(0, -3) + "y";
    if (w.endsWith("ing") && w.length > 6) return w.slice(0, -3);
    if (w.endsWith("ed") && w.length > 5) return w.slice(0, -2);
    if (w.endsWith("es") && w.length > 5) return w.slice(0, -2);
    if (w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  }
  return w;
}

export function words(s: string): string[] {
  return s.toLowerCase().match(/[a-z0-9][a-z0-9'’-]*/g) ?? [];
}

export function countWords(s: string): number {
  return (s.match(/\S+/g) ?? []).length;
}

export function tokenize(s: string): string[] {
  return words(s)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stem);
}

export function readingMinutes(wordCount: number): number {
  return Math.max(1, Math.round(wordCount / 230));
}

export function splitSentences(text: string): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const protectedText = clean.replace(
    /\b(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e|U\.S|U\.K|Inc|Ltd|Co|No)\./g,
    (m) => m.replace(".", "∯"),
  );
  const raw = protectedText
    .split(/(?<=[.!?])["')\]]*\s+(?=["'(\[]?[A-Z0-9])/)
    .map((s) => s.replace(/∯/g, ".").trim())
    .filter(Boolean);
  const out: string[] = [];
  for (const s of raw) {
    if (out.length && countWords(s) < 4) out[out.length - 1] += " " + s;
    else out.push(s);
  }
  return out;
}

// ---------- TextRank extractive summarisation ----------

function similarity(a: Set<string>, b: Set<string>): number {
  if (a.size < 2 || b.size < 2) return 0;
  let overlap = 0;
  for (const t of a) if (b.has(t)) overlap++;
  return overlap / (Math.log(a.size + 1) + Math.log(b.size + 1));
}

export function textRank(sentences: string[]): number[] {
  const n = sentences.length;
  const sets = sentences.map((s) => new Set(tokenize(s)));
  const w: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const s = similarity(sets[i], sets[j]);
      w[i][j] = s;
      w[j][i] = s;
    }
  const out = w.map((row) => row.reduce((a, b) => a + b, 0));
  let score = new Array(n).fill(1 / Math.max(n, 1));
  for (let it = 0; it < 30; it++) {
    const next = new Array(n).fill(0.15 / Math.max(n, 1));
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        if (w[j][i] > 0 && out[j] > 0) next[i] += 0.85 * (w[j][i] / out[j]) * score[j];
    score = next;
  }
  return score.map((s, i) => {
    const positionBoost = 1 + 0.35 / (1 + i * 0.6);
    const len = countWords(sentences[i]);
    const lenPenalty = len < 8 ? 0.5 : len > 45 ? 0.75 : 1;
    return s * positionBoost * lenPenalty;
  });
}

export function topSentences(text: string, count: number, exclude: Set<number> = new Set()) {
  const sentences = splitSentences(text).filter((s) => countWords(s) >= 5);
  if (!sentences.length) return { picked: [] as string[], indices: [] as number[] };
  const scores = textRank(sentences);
  const order = scores.map((s, i) => [s, i] as const).sort((a, b) => b[0] - a[0]);
  const chosen: number[] = [];
  const sets = sentences.map((s) => new Set(tokenize(s)));
  for (const [, i] of order) {
    if (chosen.length >= count) break;
    if (exclude.has(i)) continue;
    if (chosen.some((c) => similarity(sets[c], sets[i]) > 1.1)) continue;
    chosen.push(i);
  }
  chosen.sort((a, b) => a - b);
  return { picked: chosen.map((i) => sentences[i]), indices: chosen };
}

// ---------- Keywords / sentiment / category ----------

export function extractKeywords(text: string, limit = 10): string[] {
  const ws = words(text);
  const counts = new Map<string, { n: number; surface: Map<string, number> }>();
  ws.forEach((w, i) => {
    if (w.length < 3 || STOP.has(w) || /^\d+$/.test(w)) return;
    const k = stem(w);
    const e = counts.get(k) ?? { n: 0, surface: new Map() };
    e.n += 1 + (i < 60 ? 0.5 : 0);
    e.surface.set(w, (e.surface.get(w) ?? 0) + 1);
    counts.set(k, e);
  });
  // bigrams
  const bigrams = new Map<string, number>();
  for (let i = 0; i < ws.length - 1; i++) {
    const a = ws[i];
    const b = ws[i + 1];
    if (STOP.has(a) || STOP.has(b) || a.length < 3 || b.length < 3) continue;
    const key = `${a} ${b}`;
    bigrams.set(key, (bigrams.get(key) ?? 0) + 1);
  }
  const terms: [string, number][] = [];
  for (const [, e] of counts) {
    const surface = [...e.surface.entries()].sort((a, b) => b[1] - a[1])[0][0];
    terms.push([surface, e.n]);
  }
  for (const [bg, n] of bigrams) if (n >= 2) terms.push([bg, n * 2.2]);
  terms.sort((a, b) => b[1] - a[1]);
  const result: string[] = [];
  for (const [t] of terms) {
    if (result.length >= limit) break;
    // skip unigrams already covered by a chosen bigram
    if (!t.includes(" ") && result.some((r) => r.includes(t))) continue;
    if (t.includes(" ") && result.some((r) => !r.includes(" ") && t.includes(r))) {
      const idx = result.findIndex((r) => !r.includes(" ") && t.includes(r));
      result.splice(idx, 1);
    }
    result.push(t);
  }
  return result.slice(0, limit);
}

const POS = new Set(
  `good great excellent positive growth gain gains improve improved improvement success successful benefit benefits breakthrough strong strength win wins winning progress opportunity opportunities advantage innovative best better love amazing promising effective efficient robust leading record rise rising surge boost thrive happy helpful hope optimistic secure safe stable recovery profit profitable faster solution solutions powerful`.split(
    /\s+/,
  ),
);
const NEG = new Set(
  `bad poor negative decline declines drop drops loss losses fail failed failure risk risks threat threats crisis problem problems concern concerns weak weakness worse worst fear fears harm harmful cut cuts layoffs war conflict attack attacks scandal lawsuit fraud breach vulnerable vulnerability danger dangerous slow shortage unstable uncertain uncertainty damage damaged collapse recession inflation controversy backlash warn warns warning bias biased`.split(
    /\s+/,
  ),
);

export function sentimentOf(text: string): { label: "positive" | "neutral" | "negative"; score: number } {
  const ws = words(text);
  let p = 0;
  let n = 0;
  for (const w of ws) {
    if (POS.has(w)) p++;
    else if (NEG.has(w)) n++;
  }
  const total = p + n;
  const score = total === 0 ? 0 : (p - n) / (total + 8);
  return { label: score > 0.15 ? "positive" : score < -0.15 ? "negative" : "neutral", score: Math.round(score * 100) / 100 };
}

export const CATEGORIES: Record<string, string> = {
  Technology: "software ai artificial intelligence model data cloud app startup computer chip algorithm digital internet cyber robot machine learning developer code api platform tech",
  Business: "market company revenue business investors economy economic stock earnings growth customers sales startup funding profit ceo industry trade price financial bank",
  Science: "research study scientists climate space planet physics biology experiment discovery species energy nasa quantum chemistry evidence",
  Health: "health patients medical disease doctors hospital treatment clinical drug vaccine mental diet fitness cancer therapy wellness",
  Politics: "government election president policy congress senate law court minister political voters regulation legislation party",
  Culture: "film music art artist culture book novel festival entertainment fashion celebrity game sports team season players",
  Education: "students university school learning education teachers course degree career skills curriculum",
};

export function categorize(text: string): string {
  const toks = new Set<string>();
  const counts = new Map<string, number>();
  for (const w of words(text)) counts.set(w, (counts.get(w) ?? 0) + 1);
  let best = "General";
  let bestScore = 2;
  for (const [cat, kw] of Object.entries(CATEGORIES)) {
    let s = 0;
    for (const k of kw.split(" ")) s += counts.get(k) ?? 0;
    if (s > bestScore) {
      bestScore = s;
      best = cat;
    }
  }
  void toks;
  return best;
}

// ---------- Chunking ----------

export function chunkText(text: string, target = 110): string[] {
  const paragraphs = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const sentences: string[] = [];
  for (const p of paragraphs) sentences.push(...splitSentences(p));
  const chunks: string[] = [];
  let cur: string[] = [];
  let curWords = 0;
  for (const s of sentences) {
    const w = countWords(s);
    if (curWords + w > target * 1.25 && cur.length) {
      chunks.push(cur.join(" "));
      const last = cur[cur.length - 1];
      cur = countWords(last) < 40 ? [last] : [];
      curWords = cur.length ? countWords(last) : 0;
    }
    cur.push(s);
    curWords += w;
  }
  if (cur.length && (curWords > 25 || !chunks.length)) chunks.push(cur.join(" "));
  else if (cur.length && chunks.length) chunks[chunks.length - 1] += " " + cur.join(" ");
  return chunks;
}

// ---------- Retrieval: BM25, TF-IDF cosine, hybrid RRF ----------

export type Passage = { id: number; documentId: number; text: string };
export type Retriever = "bm25" | "tfidf" | "hybrid";
export type Hit = { passage: Passage; score: number; index: number };

export type Index = {
  passages: Passage[];
  toks: string[][];
  tf: Map<string, number>[];
  df: Map<string, number>;
  avgdl: number;
  idf: Map<string, number>;
  norms: number[];
};

export function buildIndex(passages: Passage[]): Index {
  const toks = passages.map((p) => tokenize(p.text));
  const tf = toks.map((t) => {
    const m = new Map<string, number>();
    for (const x of t) m.set(x, (m.get(x) ?? 0) + 1);
    return m;
  });
  const df = new Map<string, number>();
  for (const m of tf) for (const k of m.keys()) df.set(k, (df.get(k) ?? 0) + 1);
  const N = passages.length || 1;
  const idf = new Map<string, number>();
  for (const [k, d] of df) idf.set(k, Math.log(1 + (N - d + 0.5) / (d + 0.5)));
  const avgdl = toks.reduce((a, t) => a + t.length, 0) / N || 1;
  const norms = tf.map((m, i) => {
    let s = 0;
    for (const [k, c] of m) {
      const w = (1 + Math.log(c)) * (idf.get(k) ?? 0);
      s += w * w;
    }
    void i;
    return Math.sqrt(s) || 1;
  });
  return { passages, toks, tf, df, avgdl, idf, norms };
}

function rankBm25(ix: Index, q: string[]): number[] {
  const k1 = 1.4;
  const b = 0.75;
  return ix.passages.map((_, i) => {
    let s = 0;
    const dl = ix.toks[i].length;
    for (const t of new Set(q)) {
      const f = ix.tf[i].get(t);
      if (!f) continue;
      s += (ix.idf.get(t) ?? 0) * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * dl) / ix.avgdl)));
    }
    return s;
  });
}

function rankTfidf(ix: Index, q: string[]): number[] {
  const qtf = new Map<string, number>();
  for (const t of q) qtf.set(t, (qtf.get(t) ?? 0) + 1);
  let qn = 0;
  const qw = new Map<string, number>();
  for (const [t, c] of qtf) {
    const w = (1 + Math.log(c)) * (ix.idf.get(t) ?? 0);
    qw.set(t, w);
    qn += w * w;
  }
  qn = Math.sqrt(qn) || 1;
  return ix.passages.map((_, i) => {
    let dot = 0;
    for (const [t, w] of qw) {
      const f = ix.tf[i].get(t);
      if (f) dot += w * (1 + Math.log(f)) * (ix.idf.get(t) ?? 0);
    }
    return dot / (qn * ix.norms[i]);
  });
}

export function search(ix: Index, query: string, mode: Retriever, k = 5): Hit[] {
  const q = tokenize(query);
  if (!q.length || !ix.passages.length) return [];
  const bm = rankBm25(ix, q);
  const tfidf = rankTfidf(ix, q);
  let final: number[];
  if (mode === "bm25") final = bm;
  else if (mode === "tfidf") final = tfidf;
  else {
    const rr = (scores: number[]) => {
      const order = scores.map((s, i) => [s, i] as const).sort((a, b) => b[0] - a[0]);
      const r = new Array(scores.length).fill(0);
      order.forEach(([s, i], pos) => {
        if (s > 0) r[i] = 1 / (60 + pos + 1);
      });
      return r;
    };
    const a = rr(bm);
    const b = rr(tfidf);
    final = a.map((x, i) => x + b[i]);
  }
  return final
    .map((score, index) => ({ score, index, passage: ix.passages[index] }))
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

// ---------- Local answer synthesis (extractive, cited) ----------

export function extractiveAnswer(
  question: string,
  hits: Hit[],
  ix: Index,
): { text: string; used: number[] } {
  const q = new Set(tokenize(question));
  if (!hits.length || !q.size) return { text: "", used: [] };
  const cands: { s: string; score: number; hit: number; order: number }[] = [];
  hits.forEach((h, hi) => {
    splitSentences(h.passage.text).forEach((s, si) => {
      const toks = tokenize(s);
      if (toks.length < 4) return;
      let overlap = 0;
      for (const t of new Set(toks)) if (q.has(t)) overlap += ix.idf.get(t) ?? 1;
      if (overlap <= 0) return;
      cands.push({ s, score: overlap / Math.sqrt(toks.length) + (hits.length - hi) * 0.05, hit: hi, order: si });
    });
  });
  cands.sort((a, b) => b.score - a.score);
  const pick = cands.slice(0, 3).sort((a, b) => a.hit - b.hit || a.order - b.order);
  if (!pick.length) return { text: "", used: [] };
  const used = [...new Set(pick.map((p) => p.hit))];
  return { text: pick.map((p) => `${p.s} [${p.hit + 1}]`).join(" "), used };
}

// Fraction of answer sentences supported by cited passages (lexical grounding).
export function groundedness(answer: string, passages: string[]): number {
  const clean = answer.replace(/\[\d+\]/g, "");
  const sents = splitSentences(clean).filter((s) => countWords(s) >= 4);
  if (!sents.length) return 0;
  const pset = new Set(passages.flatMap((p) => tokenize(p)));
  let ok = 0;
  for (const s of sents) {
    const t = tokenize(s);
    if (!t.length) continue;
    const cov = t.filter((x) => pset.has(x)).length / t.length;
    if (cov >= 0.7) ok++;
  }
  return ok / sents.length;
}

// Deterministic PRNG for reproducible eval sets
export function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
