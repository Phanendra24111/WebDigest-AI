import Flashcards, { type Card } from "@/components/Flashcards";
import { PageHead } from "@/components/ui";
import { db } from "@/db";
import { documents } from "@/db/schema";
import { desc } from "drizzle-orm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Recall" };

export default async function ReviewPage() {
  const rows = await db
    .select({ id: documents.id, title: documents.title, category: documents.category, summary: documents.summary })
    .from(documents)
    .orderBy(desc(documents.createdAt))
    .limit(60);

  const cards: Card[] = [];
  for (const d of rows) {
    const base = { docId: d.id, title: d.title, category: d.category };
    if (d.summary?.tldr) {
      cards.push({ ...base, id: `${d.id}-tldr`, kind: "tldr", front: "What was the big idea?", back: d.summary.tldr });
    }
    (d.summary?.takeaways ?? []).slice(0, 2).forEach((t, i) => {
      cards.push({ ...base, id: `${d.id}-take-${i}`, kind: "takeaway", front: "Name a key takeaway from this read.", back: t });
    });
    if (d.summary?.eli5) {
      cards.push({ ...base, id: `${d.id}-eli5`, kind: "eli5", front: "Explain it like I'm five.", back: d.summary.eli5 });
    }
  }

  return (
    <div className="space-y-8">
      <PageHead
        eyebrow="Active recall"
        title="Make it"
        accent="stick"
        desc="Reading is only half the job. Flip through quick flashcards built from your own digests — try to answer in your head first, then check yourself."
      />
      <Flashcards cards={cards} />
    </div>
  );
}
