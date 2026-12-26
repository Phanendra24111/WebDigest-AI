import { db } from "@/db";
import { documents } from "@/db/schema";
import { desc, inArray } from "drizzle-orm";
import { geminiJSON, hasGemini } from "./llm";

export type Brief = {
  headline: string;
  sections: { title: string; items: { text: string; documentId: number; docTitle: string }[] }[];
  engine: "gemini" | "local";
  count: number;
};

export async function generateBrief(ids?: number[]): Promise<Brief | null> {
  const docs = ids?.length
    ? await db.select().from(documents).where(inArray(documents.id, ids))
    : await db.select().from(documents).orderBy(desc(documents.createdAt)).limit(8);
  if (!docs.length) return null;

  if (hasGemini()) {
    const out = await geminiJSON<{
      headline: string;
      sections: { title: string; points: { text: string; source: number }[] }[];
    }>(
      `Create a cross-article briefing from these ${docs.length} saved articles. Group related ideas into 2-4 themed sections with 2-4 points each, highlight agreements or contradictions between sources, and reference the article id each point comes from as "source". Return JSON: {"headline": string, "sections": [{"title": string, "points": [{"text": string, "source": number}]}]}.\n\n${docs
        .map((d) => `ID ${d.id} — ${d.title}\nTLDR: ${d.summary.tldr}\n${d.summary.bullets.map((b) => `- ${b}`).join("\n")}`)
        .join("\n\n")}`,
      "You are WebDigest AI, a sharp analyst who writes executive briefings.",
    );
    if (out?.sections?.length) {
      const byId = new Map(docs.map((d) => [d.id, d.title]));
      return {
        engine: "gemini",
        count: docs.length,
        headline: out.headline,
        sections: out.sections.map((s) => ({
          title: s.title,
          items: s.points
            .filter((p) => byId.has(p.source))
            .map((p) => ({ text: p.text, documentId: p.source, docTitle: byId.get(p.source)! })),
        })),
      };
    }
  }

  const groups = new Map<string, typeof docs>();
  for (const d of docs) groups.set(d.category, [...(groups.get(d.category) ?? []), d]);
  return {
    engine: "local",
    count: docs.length,
    headline: `${docs.length} article${docs.length > 1 ? "s" : ""} across ${groups.size} topic${groups.size > 1 ? "s" : ""}`,
    sections: [...groups.entries()].map(([title, ds]) => ({
      title,
      items: ds.map((d) => ({ text: d.summary.tldr, documentId: d.id, docTitle: d.title })),
    })),
  };
}
