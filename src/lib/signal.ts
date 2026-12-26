import { tokenize } from "./nlp";

export type Sent = { id: number; text: string; signal: boolean };
export type Para = { heading: boolean; sents: Sent[] };

export type SignalMap = {
  paras: Para[];
  /** summary item key ("tldr", "b0", "t1"…) → sentence ids it came from */
  sources: Record<string, number[]>;
  signalCount: number;
  total: number;
};

function splitParagraph(p: string): string[] {
  const m = p.match(/[^.!?]+(?:[.!?]+["')\]”’]*\s+|[.!?]+["')\]”’]*$|$)/g);
  return (m ?? [p]).map((s) => s.trim()).filter(Boolean);
}

/**
 * Cheap, deterministic "where did this come from?" — for every summary line we
 * find the original sentence(s) with the highest lexical overlap (cosine on
 * stemmed, stop-word-free tokens).
 */
export function buildSignal(content: string, items: Record<string, string>): SignalMap {
  const rawParas = content.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  let id = 0;
  const paras: Para[] = rawParas.map((p) => ({
    heading: p.length < 80 && p.split(/\s+/).length <= 12 && !/[,;]/.test(p) && !/[.!?]$/.test(p),
    sents: splitParagraph(p).map((text) => ({ id: id++, text, signal: false })),
  }));

  const flat = paras.flatMap((p) => p.sents);
  const toks = flat.map((s) => new Set(tokenize(s.text)));
  const sources: Record<string, number[]> = {};

  for (const [key, text] of Object.entries(items)) {
    const a = new Set(tokenize(text));
    if (!a.size) continue;
    const scored = flat
      .map((s, i) => {
        const b = toks[i];
        if (!b.size) return { id: s.id, score: 0 };
        let hit = 0;
        for (const t of a) if (b.has(t)) hit++;
        return { id: s.id, score: hit / Math.sqrt(a.size * b.size) };
      })
      .sort((x, y) => y.score - x.score);
    const best = scored[0];
    if (!best || best.score < 0.2) continue;
    const picks = [best.id];
    const next = scored[1];
    if (next && next.score >= 0.28 && next.score >= best.score * 0.85) picks.push(next.id);
    sources[key] = picks;
    for (const pid of picks) flat[pid].signal = true;
  }

  return { paras, sources, signalCount: flat.filter((s) => s.signal).length, total: flat.length };
}
