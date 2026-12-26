import { BarSpark, Stat } from "@/components/Charts";
import DailyBrief from "@/components/DailyBrief";
import DigestForm from "@/components/DigestForm";
import DocCard from "@/components/DocCard";
import GettingStarted from "@/components/GettingStarted";
import { Mark, Reveal } from "@/components/ui";
import { getStats } from "@/lib/stats";
import { computeProgress } from "@/lib/gamify";
import { LevelCard } from "@/components/Achievements";
import WeeklyGoal from "@/components/WeeklyGoal";
import { BookOpenCheck, Clock, FileText, Flame, ListChecks, MessageSquareQuote, NotebookPen, Sparkles, Type } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

const WHAT_YOU_GET = [
  [ListChecks, "TL;DR & key points"],
  [NotebookPen, "Takeaways you can act on"],
  [MessageSquareQuote, "Q&A with receipts"],
  [BookOpenCheck, "Signal view of the original"],
] as const;

export default async function Dashboard() {
  const s = await getStats();
  const progress = computeProgress(s);
  const weekly = s.days.slice(-7).reduce((a, d) => a + d.count, 0);
  const hour = new Date().getHours();
  const greet = hour < 5 ? "Burning the midnight oil" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const steps = [
    { key: "digest", title: "Digest a link", hint: "Paste any article above — or tap a sample clipping if you have no link handy.", href: "#digest", cta: "Go to the box", done: s.docCount > 0 },
    { key: "ask", title: "Ask a question", hint: "Chat with what you've read. Every answer links to the exact sentence it came from.", href: "/app/ask", cta: "Open Ask", done: s.questions > 0 },
    { key: "organise", title: "Star or tag a digest", hint: "Keep the good ones close. Stars and tags make your library easy to filter.", href: "/app/library", cta: "Open library", done: s.favCount > 0 || s.tags.length > 0 },
    { key: "note", title: "Jot a note", hint: "Open a digest → “Numbers & notes” and write what you think. It saves itself.", href: "/app/library", cta: "Pick a digest", done: s.withNotes > 0 },
  ];

  return (
    <div className="space-y-12">
      <section className="relative">
        <div className="label mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rotate-45 rounded-[2px] bg-accent" /> {greet}
          </span>
          {s.streak > 0 && (
            <span className="chip chip-warn !normal-case">
              <Flame className="h-3 w-3" /> {s.streak}-day streak
            </span>
          )}
          {s.unreadCount > 0 && (
            <Link href="/app/library?view=unread" className="chip chip-accent !normal-case hover:brightness-95">
              {s.unreadCount} unread digest{s.unreadCount === 1 ? "" : "s"} →
            </Link>
          )}
        </div>
        <h1 className="font-display max-w-4xl text-[clamp(2.8rem,8vw,6rem)] font-semibold leading-[0.95]">
          Drop a link.
          <br />
          Keep <Mark tall delay={0.4}><em className="font-medium">the point.</em></Mark>
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
          Paste any article, blog post or paper. In seconds you get the short version, the key points and a chat you can use to dig deeper — all saved to your library.
        </p>

        <div id="digest" className="relative mt-8 max-w-4xl scroll-mt-28">
          <div className="absolute -right-2 -top-5 z-10 hidden rotate-6 sm:block">
            <span className="stamp bg-bg text-xs">Free of ads</span>
          </div>
          <div className="card p-5 shadow-pop sm:p-7">
            <DigestForm />
          </div>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2.5 text-[13px] font-semibold text-muted">
            <li className="label !text-[10px]">Every digest includes</li>
            {WHAT_YOU_GET.map(([Icon, t]) => (
              <li key={t} className="inline-flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5 text-accent" /> {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <GettingStarted steps={steps} />

      <Reveal>
        <section className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <LevelCard p={progress} />
          </div>
          <WeeklyGoal done={weekly} />
        </section>
      </Reveal>

      <Reveal>
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat tone="var(--c-violet)" icon={<FileText className="h-4 w-4" />} label="Articles digested" value={s.docCount} sub={`${s.chunkCount} searchable passages`} />
          <Stat tone="var(--c-pink)" icon={<Clock className="h-4 w-4" />} label="Time reclaimed" value={Math.round(s.minutesSaved)} kind="duration" sub={`${Math.round(s.compression * 100)}% shorter on average`} />
          <Stat tone="var(--c-orange)" icon={<Type className="h-4 w-4" />} label="Words skimmed" value={s.totalWords} kind="compact" sub="so you didn't have to" />
          <Stat tone="var(--c-mint)" icon={<Sparkles className="h-4 w-4" />} label="Questions asked" value={s.questions} sub="answered with receipts" />
        </section>
      </Reveal>

      <section className="grid gap-6 lg:grid-cols-5">
        <Reveal className="card p-6 lg:col-span-3">
          <div className="mb-5 flex items-start justify-between">
            <div>
              <div className="label mb-1">Last 14 days</div>
              <h2 className="font-display text-2xl font-semibold">Reading rhythm</h2>
              <p className="mt-1 text-xs text-muted">How many articles you digested each day. Hover a bar for details.</p>
            </div>
            <Link href="/app/insights" className="btn btn-ghost btn-sm">
              All insights →
            </Link>
          </div>
          <BarSpark data={s.days} height={150} />
        </Reveal>
        <Reveal className="lg:col-span-2" delay={0.1}>
          <DailyBrief disabled={s.docCount === 0} />
        </Reveal>
      </section>

      <section>
        <div className="mb-6 flex items-end justify-between border-b border-line pb-3">
          <div>
            <div className="label mb-1">Fresh off the press</div>
            <h2 className="font-display text-3xl font-semibold">Latest clippings</h2>
          </div>
          {s.docCount > 0 && (
            <Link href="/app/library" className="btn btn-ghost btn-sm">
              Whole library →
            </Link>
          )}
        </div>
        {s.recent.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {s.recent.map((d, i) => (
              <DocCard key={d.id} d={d} index={i} />
            ))}
          </div>
        ) : (
          <Reveal className="card relative flex flex-col items-center overflow-hidden px-6 py-16 text-center">
            <div className="halftone pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(circle_at_center,#000,transparent_70%)]" />
            <svg width="120" height="96" viewBox="0 0 120 96" fill="none" className="float relative mb-5" style={{ ["--r" as string]: "-3deg" }}>
              <rect x="14" y="12" width="78" height="76" rx="10" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2.5" />
              <rect x="26" y="40" width="54" height="11" rx="3" fill="var(--hl)" />
              <path d="M26 26h40M26 45h48M26 64h30M26 76h44" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" opacity=".6" />
              <path d="M88 10l22 22-8 8-22-22z" fill="var(--accent)" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" />
            </svg>
            <h3 className="font-display relative text-3xl font-semibold">Nothing digested yet.</h3>
            <p className="relative mt-2 max-w-md text-sm text-muted">
              Paste a link above — or tap one of the sample clippings — and your first digest will land right here.
            </p>
          </Reveal>
        )}
      </section>
    </div>
  );
}
