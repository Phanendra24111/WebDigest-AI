import DocView from "@/components/DocView";
import { db } from "@/db";
import { documents } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DocPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const n = Number(id);
  if (!Number.isInteger(n)) notFound();
  const [doc] = await db.select().from(documents).where(eq(documents.id, n));
  if (!doc) notFound();
  return <DocView doc={JSON.parse(JSON.stringify(doc))} />;
}
