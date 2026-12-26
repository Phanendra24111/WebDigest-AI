import * as cheerio from "cheerio";
import { lookup } from "node:dns/promises";
import net from "node:net";
import { pythonExtract } from "./python-ai";

export type Extracted = {
  title: string;
  author: string | null;
  image: string | null;
  publishedAt: string | null;
  domain: string;
  text: string;
  method: "html" | "reader" | "webbaseloader";
};

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    );
  }
  const l = ip.toLowerCase();
  return l === "::1" || l.startsWith("fc") || l.startsWith("fd") || l.startsWith("fe80") || l.startsWith("::ffff:127.");
}

export async function assertPublicUrl(raw: string): Promise<URL> {
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    throw new Error("That doesn't look like a valid URL.");
  }
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("Only http(s) URLs are supported.");
  const host = u.hostname;
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal"))
    throw new Error("Private or local addresses are not allowed.");
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error("Private or local addresses are not allowed.");
  } else {
    try {
      const addrs = await lookup(host, { all: true });
      if (addrs.some((a) => isPrivateIp(a.address))) throw new Error("Private or local addresses are not allowed.");
    } catch (e) {
      if (e instanceof Error && e.message.startsWith("Private")) throw e;
      throw new Error("Couldn't resolve that domain. Check the URL and try again.");
    }
  }
  return u;
}

async function fetchLimited(url: string, headers: Record<string, string>, maxBytes = 3_000_000) {
  const res = await fetch(url, {
    headers,
    redirect: "follow",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`The site responded with ${res.status}.`);
  const reader = res.body?.getReader();
  if (!reader) return { text: await res.text(), type: res.headers.get("content-type") ?? "" };
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    chunks.push(value);
    if (size > maxBytes) {
      await reader.cancel();
      break;
    }
  }
  return {
    text: Buffer.concat(chunks).toString("utf8"),
    type: res.headers.get("content-type") ?? "",
  };
}

const NOISE =
  "script,style,noscript,svg,iframe,form,nav,footer,header,aside,button,input,select,textarea,figure figcaption,[role=navigation],[role=banner],[aria-hidden=true],.advert,.ads,.ad,.sidebar,.share,.social,.comments,.comment,.newsletter,.related,.cookie,.promo,.subscribe";

export function parseHtml(html: string, url: string): Omit<Extracted, "method"> {
  const $ = cheerio.load(html);
  const meta = (sel: string) => $(sel).attr("content")?.trim() || null;
  const domain = new URL(url).hostname.replace(/^www\./, "");
  const title =
    meta('meta[property="og:title"]') ||
    meta('meta[name="twitter:title"]') ||
    $("h1").first().text().trim() ||
    $("title").text().trim() ||
    domain;
  const author =
    meta('meta[name="author"]') ||
    meta('meta[property="article:author"]') ||
    $('[rel="author"]').first().text().trim() ||
    $('[itemprop="author"]').first().text().trim() ||
    null;
  const image = meta('meta[property="og:image"]') || meta('meta[name="twitter:image"]');
  const publishedAt =
    meta('meta[property="article:published_time"]') ||
    $("time[datetime]").first().attr("datetime") ||
    null;

  $("sup").remove();
  $(NOISE).remove();

  const scores = new Map<unknown, number>();
  const nodes = new Map<unknown, cheerio.Cheerio<never>>();
  $("p").each((_, el) => {
    const $p = $(el);
    const t = $p.text().trim();
    if (t.length < 50) return;
    const linkLen = $p.find("a").text().length;
    const s = (t.length - linkLen * 1.5) / 100 + 1;
    const parent = el.parent;
    if (!parent) return;
    scores.set(parent, (scores.get(parent) ?? 0) + s);
    nodes.set(parent, $(parent) as never);
    const gp = (parent as { parent?: unknown }).parent;
    if (gp) {
      scores.set(gp, (scores.get(gp) ?? 0) + s / 2);
      nodes.set(gp, $(gp as never) as never);
    }
  });

  let best: unknown = null;
  let bestScore = 0;
  for (const [el, s] of scores) {
    const tag = (el as { name?: string }).name;
    let bonus = 1;
    if (tag === "article") bonus = 1.4;
    if (tag === "main") bonus = 1.2;
    if (tag === "body" || tag === "html") bonus = 0.6;
    if (s * bonus > bestScore) {
      bestScore = s * bonus;
      best = el;
    }
  }

  const root = best ? nodes.get(best)! : $("body");
  const parts: string[] = [];
  root.find("p,h2,h3,h4,li,blockquote").each((_, el) => {
    const $e = $(el);
    if ($e.parents("li,blockquote").length && el.name === "p") return;
    const t = $e.text().replace(/\s+/g, " ").trim();
    if (!t) return;
    if (el.name === "li" && t.length < 40) return;
    if (/^h[2-4]$/.test(el.name)) {
      if (t.length < 90) parts.push(t.endsWith(".") ? t : t + ".");
    } else if (t.length >= 30) parts.push(t);
  });
  const text = [...new Set(parts)]
    .join("\n\n")
    .replace(/\[(?:\d+|[a-z]|citation needed|edit)\]/gi, "")
    .replace(/ {2,}/g, " ");
  return { title: title.replace(/\s+/g, " ").slice(0, 220), author, image, publishedAt, domain, text };
}

async function viaReader(url: string): Promise<Omit<Extracted, "method"> | null> {
  try {
    const { text } = await fetchLimited(`https://r.jina.ai/${url}`, {
      Accept: "text/plain",
      "X-Return-Format": "markdown",
    });
    const title = /^Title:\s*(.+)$/m.exec(text)?.[1]?.trim() ?? "";
    const body = text.split(/Markdown Content:\s*/)[1] ?? text;
    const cleaned = body
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/^#{1,6}\s*/gm, "")
      .replace(/[*_`>]/g, "")
      .split(/\n+/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 40)
      .join("\n\n");
    if (cleaned.length < 300) return null;
    const u = new URL(url);
    return {
      title: title || u.hostname,
      author: null,
      image: null,
      publishedAt: null,
      domain: u.hostname.replace(/^www\./, ""),
      text: cleaned,
    };
  } catch {
    return null;
  }
}

export async function extractFromUrl(raw: string): Promise<Extracted & { url: string }> {
  const pythonResult = await pythonExtract(raw);
  if (pythonResult) return pythonResult;
  const u = await assertPublicUrl(raw);
  const url = u.toString();
  let parsed: Omit<Extracted, "method"> | null = null;
  let htmlError: Error | null = null;
  try {
    const { text, type } = await fetchLimited(url, {
      "User-Agent":
        "Mozilla/5.0 (compatible; WebDigestBot/2.0; +https://webdigest.ai) AppleWebKit/537.36 Chrome/124 Safari/537.36",
      Accept: "text/html,application/xhtml+xml",
      "Accept-Language": "en-US,en;q=0.9",
    });
    if (type && !/html|xml|text/.test(type)) throw new Error("This URL isn't a web page (PDF and media aren't supported yet).");
    parsed = parseHtml(text, url);
  } catch (e) {
    htmlError = e as Error;
  }
  if (parsed && parsed.text.length >= 400) return { ...parsed, method: "html", url };
  // Dynamic / JS-rendered page: use a headless reader proxy
  const rendered = await viaReader(url);
  if (rendered) return { ...rendered, method: "reader", url };
  if (parsed && parsed.text.length >= 150) return { ...parsed, method: "html", url };
  throw new Error(
    htmlError?.message ||
      "Couldn't find enough readable article text on that page. Try the “Paste text” tab instead.",
  );
}
