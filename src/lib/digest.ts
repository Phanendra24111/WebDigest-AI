import { db } from "@/db";
import { chunks, documents, type Summary } from "@/db/schema";
import { extractFromUrl } from "./extract";
import { geminiJSON, hasGemini } from "./llm";
import {
  categorize,
  chunkText,
  countWords,
  extractKeywords,
  sentimentOf,
  topSentences,
  CATEGORIES,
} from "./nlp";
import { SAMPLES } from "./samples";
import { pythonSummarize } from "./python-ai";

export type Length = Summary["length"];
export type Style = Summary["style"];

const COUNTS: Record<Length, { bullets: number; takeaways: number }> = {
  brief: { bullets: 3, takeaways: 2 },
  standard: { bullets: 5, takeaways: 3 },
  detailed: { bullets: 8, takeaways: 4 },
};

type LlmOut = {
  tldr?: string;
  bullets?: string[];
  takeaways?: string[];
  eli5?: string;
  questions?: string[];
  category?: string;
  keywords?: string[];
};

const STYLE_GUIDE: Record<Style, string> = {
  executive: "Write for a busy executive: decisive, concrete, numbers and implications first.",
  student: "Write for a student: explain terms briefly, highlight cause and effect, keep it educational.",
  simple: "Write in plain, simple language anyone can follow. Avoid jargon.",
};

export async function summarize(
  title: string,
  text: string,
  length: Length,
  style: Style,
): Promise<{ summary: Summary; engine: "gemini" | "local"; category?: string; keywords?: string[] }> {
  const c = COUNTS[length];
  const python = await pythonSummarize({ title, text, length, style });
  if (python?.tldr && Array.isArray(python.bullets) && python.bullets.length) {
    return {
      engine: "gemini",
      category: python.category && (python.category in CATEGORIES || python.category === "General") ? python.category : undefined,
      keywords: Array.isArray(python.keywords) ? python.keywords.slice(0, 10).map(String) : undefined,
      summary: {
        tldr: python.tldr,
        bullets: python.bullets.map(String).slice(0, c.bullets + 2),
        takeaways: (python.takeaways ?? []).map(String).slice(0, c.takeaways + 1),
        eli5: python.eli5 ?? "",
        questions: (python.questions ?? []).map(String).slice(0, 5),
        length,
        style,
      },
    };
  }
  if (hasGemini()) {
    const out = await geminiJSON<LlmOut>(
      `Summarise the article below. ${STYLE_GUIDE[style]}
Return ONLY JSON with keys:
- "tldr": string, 1-2 sentences${length === "detailed" ? " (up to 3)" : ""}
- "bullets": array of exactly ${c.bullets} concise, self-contained key points (each under 28 words)
- "takeaways": array of ${c.takeaways} actionable "so what" takeaways
- "eli5": 2 sentences explaining the article to a 10 year old
- "questions": array of 4 insightful questions a reader could ask about this article
- "category": one of ${Object.keys(CATEGORIES).join(", ")}, General
- "keywords": array of 8 key topics/entities
Only use facts from the article. Do not invent numbers.

TITLE: ${title}
ARTICLE:
${text.slice(0, 28000)}`,
      "You are WebDigest AI, a precise research assistant that produces faithful, structured summaries.",
    );
    if (out?.tldr && Array.isArray(out.bullets) && out.bullets.length) {
      return {
        engine: "gemini",
        category: out.category && (out.category in CATEGORIES || out.category === "General") ? out.category : undefined,
        keywords: Array.isArray(out.keywords) ? out.keywords.slice(0, 10).map(String) : undefined,
        summary: {
          tldr: out.tldr,
          bullets: out.bullets.map(String).slice(0, c.bullets + 2),
          takeaways: (out.takeaways ?? []).map(String).slice(0, c.takeaways + 1),
          eli5: out.eli5 ?? "",
          questions: (out.questions ?? []).map(String).slice(0, 5),
          length,
          style,
        },
      };
    }
  }
  return { engine: "local", summary: localSummary(title, text, length, style) };
}

export function localSummary(title: string, text: string, length: Length, style: Style): Summary {
  const c = COUNTS[length];
  const total = c.bullets + c.takeaways + 2;
  const { picked } = topSentences(text, total);
  const first = picked[0] ?? text.slice(0, 200);
  const tldr = picked.slice(0, length === "brief" ? 1 : 2).join(" ") || first;
  const rest = picked.filter((s) => !tldr.includes(s));
  const bullets = rest.slice(0, c.bullets);
  const takeaways = rest.slice(c.bullets, c.bullets + c.takeaways);
  const kws = extractKeywords(text, 8).sort((a, b) => Number(b.includes(" ")) - Number(a.includes(" "))).slice(0, 4);
  const questions = [
    `What is the main argument of “${title.length > 60 ? title.slice(0, 57) + "…" : title}”?`,
    kws[0] ? `What does the article say about ${kws[0]}?` : "What are the key facts?",
    kws[1] ? `How is ${kws[1]} connected to ${kws[0] ?? "the topic"}?` : "Who is affected by this?",
    kws[2] ? `Are there any numbers or evidence about ${kws[2]}?` : "What evidence is given?",
  ];
  const shortest = [...picked].sort((a, b) => countWords(a) - countWords(b)).find((s) => countWords(s) >= 6) ?? first;
  return { tldr, bullets, takeaways, eli5: shortest, questions, length, style };
}

function summaryWordCount(s: Summary) {
  return countWords([s.tldr, ...s.bullets, ...s.takeaways].join(" "));
}

export async function createDigest(input: {
  url?: string;
  text?: string;
  title?: string;
  sampleId?: string;
  length: Length;
  style: Style;
}) {
  let title = input.title?.trim() || "";
  let text = input.text?.trim() || "";
  let url: string | null = null;
  let domain: string | null = null;
  let author: string | null = null;
  let image: string | null = null;
  let publishedAt: string | null = null;
  let extraction = "paste";

  if (input.sampleId) {
    const s = SAMPLES.find((x) => x.id === input.sampleId);
    if (!s) throw new Error("Unknown sample.");
    title = s.title;
    text = s.text;
    url = `sample://${s.id}`;
    domain = s.source;
    author = s.author;
    extraction = "sample";
  } else if (input.url) {
    const ex = await extractFromUrl(input.url);
    title = ex.title;
    text = ex.text;
    url = ex.url;
    domain = ex.domain;
    author = ex.author;
    image = ex.image;
    publishedAt = ex.publishedAt;
    extraction = ex.method;
  } else {
    if (countWords(text) < 60) throw new Error("Paste at least ~60 words so there's something to digest.");
    if (!title) title = text.split(/\n|(?<=[.!?])\s/)[0].slice(0, 90);
    domain = "Pasted text";
  }

  text = text.slice(0, 80000);
  const wordCount = countWords(text);
  if (wordCount < 60) throw new Error("Not enough readable content found on that page.");

  const { summary, engine, category, keywords } = await summarize(title, text, input.length, input.style);
  const sent = sentimentOf(text);
  const kw = keywords?.length ? keywords : extractKeywords(text, 10);

  const [doc] = await db
    .insert(documents)
    .values({
      url,
      domain,
      title,
      author,
      image,
      publishedAt,
      excerpt: summary.tldr.slice(0, 280),
      content: text,
      wordCount,
      summaryWords: summaryWordCount(summary),
      extraction,
      engine,
      summary,
      keywords: kw,
      category: category ?? categorize(text),
      sentiment: sent.label,
      sentimentScore: sent.score,
    })
    .returning({ id: documents.id });

  const parts = chunkText(text);
  if (parts.length)
    await db.insert(chunks).values(
      parts.map((p, i) => ({ documentId: doc.id, idx: i, text: p, wordCount: countWords(p) })),
    );
  return doc.id;
}
