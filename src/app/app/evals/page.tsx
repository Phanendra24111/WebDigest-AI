import EvalsView from "@/components/EvalsView";
import { db } from "@/db";
import { chunks, evalRuns } from "@/db/schema";
import { count, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";
export const metadata = { title: "RAG Evals" };

export default async function EvalsPage() {
  const runs = await db.select().from(evalRuns).orderBy(desc(evalRuns.createdAt)).limit(10);
  const [{ n }] = await db.select({ n: count() }).from(chunks);
  return <EvalsView runs={JSON.parse(JSON.stringify(runs))} chunkCount={n} />;
}
