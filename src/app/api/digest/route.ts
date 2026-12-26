import { createDigest } from "@/lib/digest";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const length = ["brief", "standard", "detailed"].includes(body.length) ? body.length : "standard";
    const style = ["executive", "student", "simple"].includes(body.style) ? body.style : "executive";
    if (!body.url && !body.text && !body.sampleId)
      return Response.json({ error: "Provide a URL or some text." }, { status: 400 });
    const id = await createDigest({
      url: typeof body.url === "string" ? body.url.trim() : undefined,
      text: typeof body.text === "string" ? body.text : undefined,
      title: typeof body.title === "string" ? body.title : undefined,
      sampleId: typeof body.sampleId === "string" ? body.sampleId : undefined,
      length,
      style,
    });
    return Response.json({ id });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Something went wrong." }, { status: 422 });
  }
}
