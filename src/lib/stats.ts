import { db } from "@/db";
import { chunks, documents, messages } from "@/db/schema";
import { count, desc, eq, isNull, sql } from "drizzle-orm";

export const cols = {
  id: documents.id,
  url: documents.url,
  domain: documents.domain,
  title: documents.title,
  author: documents.author,
  image: documents.image,
  excerpt: documents.excerpt,
  wordCount: documents.wordCount,
  summaryWords: documents.summaryWords,
  engine: documents.engine,
  category: documents.category,
  sentiment: documents.sentiment,
  keywords: documents.keywords,
  favorite: documents.favorite,
  tags: documents.tags,
  isRead: documents.isRead,
  createdAt: documents.createdAt,
};

export async function getStats() {
  const all = await db.select(cols).from(documents).orderBy(desc(documents.createdAt));
  const [{ n: chunkCount }] = await db.select({ n: count() }).from(chunks);
  const [{ n: withNotes }] = await db.select({ n: count() }).from(documents).where(sql`length(${documents.notes}) > 0`);
  const [{ n: sharedCount }] = await db.select({ n: count() }).from(documents).where(eq(documents.shared, true));
  const [{ n: questions }] = await db.select({ n: count() }).from(messages).where(eq(messages.role, "user"));
  void isNull;

  const totalWords = all.reduce((a, d) => a + d.wordCount, 0);
  const summaryWords = all.reduce((a, d) => a + d.summaryWords, 0);
  const minutesRead = totalWords / 230;
  const minutesSaved = Math.max(0, (totalWords - summaryWords) / 230);
  const compression = totalWords ? 1 - summaryWords / totalWords : 0;

  const days: { date: string; label: string; count: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    days.push({
      date: d.toDateString(),
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      count: 0,
    });
  }
  for (const d of all) {
    const key = new Date(d.createdAt).toDateString();
    const slot = days.find((x) => x.date === key);
    if (slot) slot.count++;
  }

  // reading streak: consecutive days (ending today or yesterday) with at least one digest
  let streak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count > 0) streak++;
    else if (i === days.length - 1) continue;
    else break;
  }
  const allTags = new Map<string, number>();
  for (const d of all) for (const t of d.tags ?? []) allTags.set(t, (allTags.get(t) ?? 0) + 1);

  const cats = new Map<string, number>();
  const kw = new Map<string, number>();
  for (const d of all) {
    cats.set(d.category, (cats.get(d.category) ?? 0) + 1);
    for (const k of d.keywords.slice(0, 5)) kw.set(k, (kw.get(k) ?? 0) + 1);
  }
  return {
    docCount: all.length,
    chunkCount,
    questions,
    totalWords,
    minutesRead,
    minutesSaved,
    compression,
    days,
    categories: [...cats.entries()].sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, n })),
    topKeywords: [...kw.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([name, n]) => ({ name, n })),
    recent: all.slice(0, 6),
    favCount: all.filter((d) => d.favorite).length,
    unreadCount: all.filter((d) => !d.isRead).length,
    readCount: all.filter((d) => d.isRead).length,
    withNotes,
    sharedCount,
    streak,
    tags: [...allTags.entries()].sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, n })),
  };
}

export function fmtMinutes(m: number) {
  if (m < 60) return `${Math.round(m)}m`;
  const h = Math.floor(m / 60);
  const r = Math.round(m % 60);
  return r ? `${h}h ${r}m` : `${h}h`;
}
