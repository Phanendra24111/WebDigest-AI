import LibraryView from "@/components/LibraryView";
import { db } from "@/db";
import { documents } from "@/db/schema";
import { cols } from "@/lib/stats";
import { desc } from "drizzle-orm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Library" };

export default async function LibraryPage() {
  const rows = await db.select(cols).from(documents).orderBy(desc(documents.createdAt));
  return <LibraryView docs={JSON.parse(JSON.stringify(rows))} />;
}
