import { generateBrief } from "@/lib/brief";

export const dynamic = "force-dynamic";
export const maxDuration = 90;

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const ids = Array.isArray(body.ids) ? body.ids.map(Number).filter(Boolean) : undefined;
  const brief = await generateBrief(ids);
  if (!brief) return Response.json({ error: "Nothing to brief yet. Digest a few articles first." }, { status: 400 });
  return Response.json({ brief });
}
