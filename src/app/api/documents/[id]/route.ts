import { db } from "@/db";
import { chunks, documents } from "@/db/schema";
import { summarize, type Length, type Style } from "@/lib/digest";
import { countWords } from "@/lib/nlp";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";
export const maxDuration = 90;

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const { id } = await params;
  const [doc] = await db.select().from(documents).where(eq(documents.id, Number(id)));
  if (!doc) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ document: doc });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const id = Number((await params).id);
  const body = await req.json();
  const patch: Partial<typeof documents.$inferInsert> = {};
  if (typeof body.favorite === "boolean") patch.favorite = body.favorite;
  if (typeof body.shared === "boolean") patch.shared = body.shared;
  if (typeof body.notes === "string") patch.notes = body.notes.slice(0, 10000);
  if (typeof body.isRead === "boolean") patch.isRead = body.isRead;
  if (Array.isArray(body.tags))
    patch.tags = [...new Set<string>(body.tags.map((t: unknown) => String(t).trim().toLowerCase().slice(0, 24)).filter(Boolean))].slice(0, 12);
  if (body.resummarize) {
    const [doc] = await db.select().from(documents).where(eq(documents.id, id));
    if (!doc) return Response.json({ error: "Not found" }, { status: 404 });
    const length: Length = ["brief", "standard", "detailed"].includes(body.resummarize.length)
      ? body.resummarize.length
      : doc.summary.length;
    const style: Style = ["executive", "student", "simple"].includes(body.resummarize.style)
      ? body.resummarize.style
      : doc.summary.style;
    const r = await summarize(doc.title, doc.content, length, style);
    patch.summary = r.summary;
    patch.engine = r.engine;
    patch.excerpt = r.summary.tldr.slice(0, 280);
    patch.summaryWords = countWords([r.summary.tldr, ...r.summary.bullets, ...r.summary.takeaways].join(" "));
  }
  if (!Object.keys(patch).length) return Response.json({ error: "Nothing to update" }, { status: 400 });
  const [updated] = await db.update(documents).set(patch).where(eq(documents.id, id)).returning();
  return Response.json({ document: updated });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const id = Number((await params).id);
  await db.delete(chunks).where(eq(chunks.documentId, id));
  await db.delete(documents).where(eq(documents.id, id));
  return Response.json({ ok: true });
}
