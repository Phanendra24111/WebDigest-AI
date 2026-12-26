import { db } from "@/db";
import { documents } from "@/db/schema";
import { cols } from "@/lib/stats";
import { desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await db.select(cols).from(documents).orderBy(desc(documents.createdAt));
  return Response.json({ documents: rows });
}
