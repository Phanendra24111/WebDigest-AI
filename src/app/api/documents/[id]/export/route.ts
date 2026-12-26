import { db } from "@/db";
import { documents } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [d] = await db.select().from(documents).where(eq(documents.id, id));
  if (!d) return new Response("Not found", { status: 404 });
  const md = [
    `# ${d.title}`,
    "",
    `> ${d.domain ?? ""}${d.author ? ` · ${d.author}` : ""}${d.url && !d.url.startsWith("sample:") ? ` · ${d.url}` : ""}`,
    "",
    `**Category:** ${d.category} · **Sentiment:** ${d.sentiment} · **Read time saved:** ~${Math.max(0, Math.round((d.wordCount - d.summaryWords) / 230))} min`,
    "",
    "## TL;DR",
    d.summary.tldr,
    "",
    "## Key points",
    ...d.summary.bullets.map((b) => `- ${b}`),
    "",
    "## Takeaways",
    ...d.summary.takeaways.map((b) => `- ${b}`),
    "",
    "## Keywords",
    d.keywords.map((k) => `\`${k}\``).join(" "),
    ...(d.notes ? ["", "## My notes", d.notes] : []),
    "",
    "_Generated with WebDigest AI_",
  ].join("\n");
  const name = d.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60) || "digest";
  return new Response(md, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.md"`,
    },
  });
}
