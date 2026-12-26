import { db } from "@/db";
import { chunks, documents, evalRuns, messages } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function DELETE() {
  await db.delete(messages);
  await db.delete(chunks);
  await db.delete(evalRuns);
  await db.delete(documents);
  return Response.json({ ok: true });
}
