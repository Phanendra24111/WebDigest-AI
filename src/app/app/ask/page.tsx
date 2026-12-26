import Chat from "@/components/Chat";
import { PageHead, Reveal } from "@/components/ui";
import { db } from "@/db";
import { chunks, documents } from "@/db/schema";
import { count } from "drizzle-orm";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ask" };

export default async function AskPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const [{ n: docs }] = await db.select({ n: count() }).from(documents);
  const [{ n: passages }] = await db.select({ n: count() }).from(chunks);
  return (
    <div className="space-y-8">
      <PageHead eyebrow={`${passages} passages · ${docs} articles`} title="Ask" accent="your library">
        <p className="max-w-sm text-sm text-muted">Ask in plain English. WebDigest searches everything you've saved and answers only from it — if it can't find the answer, it says so.</p>
      </PageHead>
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Chat
            height="h-[calc(100vh-17rem)] min-h-[520px]"
            showDocLinks
            autoAsk={q}
            suggestions={[
              "What are the main themes across my saved articles?",
              "Which articles talk about evaluation or measurement?",
              "What risks or caveats do the sources mention?",
              "Summarise what I've read about sleep and learning",
            ]}
          />
        </div>
        <aside className="space-y-6">
          <Reveal className="card p-5">
            <div className="label mb-4">How an answer gets made</div>
            <ol className="space-y-4">
              {[
                ["Retrieve", "BM25 and TF-IDF rank every passage; RRF merges the lists."],
                ["Ground", "The top 5 passages go to the model as numbered context."],
                ["Cite", "Each claim carries a [n] marker you can click to read the source."],
                ["Refuse", "Nothing relevant? It says so instead of bluffing."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-3">
                  <span className="font-display text-3xl font-semibold leading-none text-accent">{i + 1}</span>
                  <span className="text-sm leading-snug">
                    <b className="font-display text-base">{t}.</b> <span className="text-muted">{d}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Reveal>
          <Reveal delay={0.1} className="card relative -rotate-1 bg-hl p-5 text-on-hl">
            <span className="tape -top-3 right-6 rotate-3" />
            <div className="font-display text-xl font-semibold leading-tight">Want proof it actually works?</div>
            <p className="mt-1 text-sm opacity-80">Measure hit-rate, MRR and groundedness on a test set generated from your own library.</p>
            <Link href="/app/evals" className="btn btn-sm mt-3 !bg-night !text-white">
              Open the Lab →
            </Link>
          </Reveal>
        </aside>
      </div>
    </div>
  );
}
