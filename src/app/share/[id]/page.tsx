import { NOTE_COLORS } from "@/lib/palette";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { Mark, Reveal } from "@/components/ui";
import { db } from "@/db";
import { documents } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function SharePage({ params }: { params: Promise<{ id: string }> }) {
  const n = Number((await params).id);
  if (!Number.isInteger(n)) notFound();
  const [d] = await db.select().from(documents).where(and(eq(documents.id, n), eq(documents.shared, true)));
  if (!d) notFound();
  return (
    <div className="min-h-screen">
      <nav className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/app" className="btn btn-primary btn-sm">
            Try WebDigest
          </Link>
        </div>
      </nav>
      <article className="mx-auto max-w-3xl space-y-9 px-5 pb-24 pt-8">
        <header className="space-y-4 border-b border-line pb-7">
          <div className="flex items-center gap-3">
            <span className="stamp -rotate-2 text-xs">{d.category}</span>
            <span className="label">{d.domain}</span>
          </div>
          <h1 className="font-display text-4xl font-semibold leading-[1.03] sm:text-6xl">{d.title}</h1>
          <div className="label">A digest · shared with you</div>
        </header>

        <div>
          <div className="label mb-3 text-accent">The short version</div>
          <p className="font-display text-3xl font-medium leading-[1.3]">
            <Mark tall delay={0.3}>{d.summary.tldr}</Mark>
          </p>
        </div>

        <div>
          <div className="label mb-1 border-b border-line pb-2">Key points</div>
          <ol>
            {d.summary.bullets.map((b, i) => (
              <Reveal as="li" key={i} delay={i * 0.05} y={12} className="flex gap-5 border-b border-dashed border-border py-4">
                <span className="font-display w-9 shrink-0 text-4xl font-semibold leading-none text-accent">{i + 1}</span>
                <p className="text-[16px] leading-relaxed">{b}</p>
              </Reveal>
            ))}
          </ol>
        </div>

        {d.summary.takeaways.length > 0 && (
          <div>
            <div className="label mb-4">Do something with it</div>
            <div className="grid gap-5 sm:grid-cols-2">
              {d.summary.takeaways.map((b, i) => (
                <div
                  key={i}
                  className="rounded-xl p-5 text-[14.5px] font-medium leading-snug text-[#1b1243] shadow-card"
                  style={{ background: NOTE_COLORS[i % NOTE_COLORS.length], transform: `rotate(${i % 2 ? 1.4 : -1.4}deg)` }}
                >
                  {b}
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="label text-center">Cut down by webdigest — the internet is too long.</p>
      </article>
    </div>
  );
}
