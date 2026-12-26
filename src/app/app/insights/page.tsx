import { BarSpark, HBars, Ring, Stat } from "@/components/Charts";
import { PageHead, Reveal } from "@/components/ui";
import { db } from "@/db";
import { documents } from "@/db/schema";
import { getStats } from "@/lib/stats";
import { RAINBOW } from "@/lib/palette";
import { computeProgress } from "@/lib/gamify";
import { BadgeShelf, TrophyTitle } from "@/components/Achievements";

export const dynamic = "force-dynamic";
export const metadata = { title: "Insights" };

export default async function InsightsPage() {
  const s = await getStats();
  const sent = await db.select({ sentiment: documents.sentiment, engine: documents.engine }).from(documents);
  const tone = ["positive", "neutral", "negative"].map((k) => ({ name: k[0].toUpperCase() + k.slice(1), n: sent.filter((x) => x.sentiment === k).length }));
    const progress = computeProgress(s);
  const weekly = s.days.slice(-7).reduce((a, d) => a + d.count, 0);

  return (
    <div className="space-y-10">
      <PageHead eyebrow="The numbers" title="What you've" accent="been reading" desc="A look at your reading habits: how much time you've saved, what topics you keep coming back to, and how often you read." />

      {s.docCount === 0 ? (
        <div className="card px-6 py-20 text-center">
          <h3 className="font-display text-3xl font-semibold">Nothing to count yet.</h3>
          <p className="mt-2 text-sm text-muted">Digest a few articles and your reading analytics will show up here.</p>
        </div>
      ) : (
        <>
          <Reveal>
            <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Stat tone="var(--c-pink)" label="Time reclaimed" value={Math.round(s.minutesSaved)} kind="duration" sub="vs. reading everything" />
              <Stat tone="var(--c-violet)" label="Compression" value={Math.round(s.compression * 100)} kind="percent" sub="average summary reduction" />
              <Stat tone="var(--c-sky)" label="This week" value={weekly} sub="articles digested" />
              <Stat tone="var(--c-orange)" label="Day streak" value={s.streak} sub={s.streak ? "days in a row with a digest" : "digest something today to start one"} />
            </section>
          </Reveal>

          <section className="grid gap-8 lg:grid-cols-3">
            <Reveal className="card p-6 lg:col-span-2">
              <div className="label mb-1">14 days</div>
              <h2 className="font-display mb-5 text-2xl font-semibold">Activity</h2>
              <BarSpark data={s.days} height={180} />
            </Reveal>
            <Reveal delay={0.1} className="card flex flex-col items-center justify-center p-6">
              <Ring value={s.compression} size={160} sub="shorter" />
              <p className="mt-5 text-center text-sm leading-relaxed text-muted">
                You skimmed <b className="text-fg">{s.totalWords.toLocaleString()}</b> words and kept only what mattered.
              </p>
            </Reveal>
          </section>

          <section className="grid gap-8 lg:grid-cols-3">
            <Reveal className="card p-6">
              <h2 className="font-display mb-5 text-2xl font-semibold">Topics</h2>
              <HBars data={s.categories} />
            </Reveal>
            <Reveal delay={0.08} className="card p-6">
              <h2 className="font-display mb-5 text-2xl font-semibold">Tone of sources</h2>
              <HBars data={tone} max={sent.length} />
            </Reveal>
            <Reveal delay={0.16} className="card p-6">
              <h2 className="font-display mb-5 text-2xl font-semibold">Recurring themes</h2>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
                {s.topKeywords.map((k, i) => (
                  <span
                    key={k.name}
                    className={`font-display font-semibold ${i < 3 ? "mark on" : ""}`}
                    style={{ fontSize: `${1 + Math.min(k.n, 5) * 0.16}rem`, ...(i < 3 ? {} : { color: RAINBOW[i % RAINBOW.length] }) }}
                  >
                    {k.name}
                  </span>
                ))}
              </div>
            </Reveal>
          </section>

          <section>
            <Reveal>
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
                <div>
                  <div className="label mb-1">Level {progress.level} · {progress.xp} XP</div>
                  <h2 className="font-display text-3xl font-semibold">Trophy shelf</h2>
                </div>
                <TrophyTitle count={progress.unlockedCount} total={progress.badges.length} />
              </div>
            </Reveal>
            <BadgeShelf badges={progress.badges} />
          </section>
        </>
      )}
    </div>
  );
}
