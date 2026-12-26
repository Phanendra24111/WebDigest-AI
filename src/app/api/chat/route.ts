import { db } from "@/db";
import { messages } from "@/db/schema";
import { answerQuestion, loadIndex } from "@/lib/rag";
import { and, asc, eq, isNull } from "drizzle-orm";

export const dynamic = "force-dynamic";
export const maxDuration = 90;

export async function GET(req: Request) {
  const docId = new URL(req.url).searchParams.get("documentId");
  const where = docId ? eq(messages.documentId, Number(docId)) : isNull(messages.documentId);
  const rows = await db.select().from(messages).where(where).orderBy(asc(messages.id)).limit(100);
  return Response.json({ messages: rows });
}

export async function DELETE(req: Request) {
  const docId = new URL(req.url).searchParams.get("documentId");
  await db.delete(messages).where(docId ? eq(messages.documentId, Number(docId)) : isNull(messages.documentId));
  return Response.json({ ok: true });
}

export async function POST(req: Request) {
  try {
    const { question, documentId } = await req.json();
    if (typeof question !== "string" || question.trim().length < 2)
      return Response.json({ error: "Ask a question." }, { status: 400 });
    const docId = documentId ? Number(documentId) : null;
    const scope = docId ? { documentId: docId } : {};
    const history = await db
      .select()
      .from(messages)
      .where(docId ? eq(messages.documentId, docId) : isNull(messages.documentId))
      .orderBy(asc(messages.id))
      .limit(50);
    const { index, titles } = await loadIndex(scope);
    if (!index.passages.length)
      return Response.json({ error: "Your library is empty. Digest an article first." }, { status: 400 });
    const ans = await answerQuestion(question.trim().slice(0, 600), index, titles, { history });
    const [u] = await db
      .insert(messages)
      .values({ documentId: docId, role: "user", content: question.trim() })
      .returning();
    const [a] = await db
      .insert(messages)
      .values({
        documentId: docId,
        role: "assistant",
        content: ans.text,
        citations: ans.citations,
        engine: ans.engine,
        latencyMs: ans.latencyMs,
      })
      .returning();
    return Response.json({ user: u, assistant: a });
  } catch (e) {
    void and;
    return Response.json({ error: e instanceof Error ? e.message : "Failed" }, { status: 500 });
  }
}
