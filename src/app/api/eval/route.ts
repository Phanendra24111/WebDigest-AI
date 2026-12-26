import { db } from "@/db";
import { evalRuns } from "@/db/schema";
import { runEval } from "@/lib/eval";
import { desc } from "drizzle-orm";

export const dynamic = "force-dynamic";
export const maxDuration = 180;

export async function GET() {
  const runs = await db.select().from(evalRuns).orderBy(desc(evalRuns.createdAt)).limit(10);
  return Response.json({ runs });
}

export async function POST() {
  try {
    const run = await runEval(30);
    return Response.json({ run });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Eval failed" }, { status: 422 });
  }
}
