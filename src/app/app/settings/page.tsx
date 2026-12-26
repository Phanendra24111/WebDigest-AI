import ResetButton from "@/components/ResetButton";
import { PageHead, Reveal } from "@/components/ui";
import { geminiModel, hasGemini } from "@/lib/llm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

const PIPELINE = [
  ["Ingest", "Beautiful Soup 4 article cleanup with a LangChain WebBaseLoader fallback for difficult pages"],
  ["Chunk", "Sentence-aware local chunks; the Python service also uses LangChain text splitting for answer context"],
  ["Index", "BM25 + TF-IDF vectors, built in-process; hybrid fusion with Reciprocal Rank Fusion"],
  ["Generate", "LangChain Google Gemini integration for summaries and cited answers, or offline TextRank + extractive QA"],
  ["Evaluate", "Hit@k, MRR, groundedness and citation precision on an auto-generated test set"],
];

export default function SettingsPage() {
  const gem = hasGemini();
  const langchain = !!process.env.PYTHON_AI_SERVICE_URL;
  return (
    <div className="max-w-3xl space-y-8">
      <PageHead eyebrow="Behind the curtain" title="Engine" accent="room" desc="See which AI is writing your digests and how the pipeline works. Everything runs without a key; adding one just makes the prose more fluent." />

      <Reveal className="card p-6">
        <div className="label mb-3">The brain</div>
        <div className="flex items-start gap-4">
          <span className={`live-dot mt-2 ${gem ? "" : "!bg-warn"}`} />
          <div>
            <div className="font-display text-2xl font-semibold">{langchain && gem ? `LangChain · Gemini connected · ${geminiModel()}` : gem ? `Gemini is connected · ${geminiModel()}` : "Running on the offline engine"}</div>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {gem
                ? langchain
                  ? "The Python service uses LangChain's Google Gemini integration for summaries and cited answers. Cross-article briefs and evaluation prompts use the TypeScript Gemini client."
                  : "Summaries, cross-article briefs, evaluation questions and cited answers use the TypeScript Gemini client."
                : "Everything works without an API key — TextRank summaries and extractive cited answers. For fluent, abstractive writing, set GEMINI_API_KEY (optionally GEMINI_MODEL) and redeploy."}
            </p>
          </div>
        </div>
      </Reveal>

      <Reveal delay={0.05} className="card p-6">
        <div className="label mb-5">The pipeline</div>
        <ol className="relative space-y-6 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:border-l before:border-dashed before:border-line">
          {PIPELINE.map(([t, d], i) => (
            <li key={t} className="relative flex gap-4">
              <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-hl font-mono text-xs font-bold text-on-hl">{i + 1}</span>
              <div>
                <div className="font-display text-xl font-semibold leading-none">{t}</div>
                <div className="mt-1 text-sm text-muted">{d}</div>
              </div>
            </li>
          ))}
        </ol>
      </Reveal>

      <Reveal delay={0.1} className="card border-bad p-6">
        <div className="label mb-2 !text-bad">Danger zone</div>
        <p className="mb-4 text-sm text-muted">Permanently delete every digest, chat message and evaluation run in this workspace.</p>
        <ResetButton />
      </Reveal>
    </div>
  );
}
