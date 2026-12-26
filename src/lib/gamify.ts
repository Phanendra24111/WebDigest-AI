import type { getStats } from "./stats";

type Stats = Awaited<ReturnType<typeof getStats>>;

export type BadgeInfo = {
  key: string;
  title: string;
  desc: string;
  emoji: string;
  tone: string;
  progress: number;
  goal: number;
  unlocked: boolean;
};

export type Progress = {
  xp: number;
  level: number; // 1-based
  levelName: string;
  nextName: string | null;
  xpIntoLevel: number;
  xpForLevel: number; // size of the current level band (0 when maxed)
  pct: number; // 0..1 through the current level
  badges: BadgeInfo[];
  unlockedCount: number;
};

export const LEVELS = [
  { name: "Curious Newcomer", xp: 0 },
  { name: "Page Turner", xp: 60 },
  { name: "Skimmer Supreme", xp: 180 },
  { name: "Insight Hunter", xp: 400 },
  { name: "Knowledge Wizard", xp: 800 },
  { name: "Digest Legend", xp: 1500 },
] as const;

export function computeProgress(s: Stats): Progress {
  const xp = Math.round(
    s.docCount * 20 +
      s.readCount * 10 +
      s.questions * 5 +
      s.favCount * 5 +
      s.withNotes * 10 +
      s.sharedCount * 10 +
      s.streak * 15 +
      Math.min(s.minutesSaved, 600) / 6,
  );

  let li = 0;
  for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].xp) li = i;
  const cur = LEVELS[li];
  const next = LEVELS[li + 1] ?? null;
  const xpForLevel = next ? next.xp - cur.xp : 0;
  const xpIntoLevel = xp - cur.xp;

  const mk = (key: string, title: string, desc: string, emoji: string, tone: string, progress: number, goal: number): BadgeInfo => ({
    key,
    title,
    desc,
    emoji,
    tone,
    progress: Math.min(progress, goal),
    goal,
    unlocked: progress >= goal,
  });

  const badges = [
    mk("first", "First Digest", "Digest your very first article.", "🌱", "var(--c-mint)", s.docCount, 1),
    mk("bookworm", "Bookworm", "Keep 10 digests in your library.", "📚", "var(--c-violet)", s.docCount, 10),
    mk("curious", "Curious Mind", "Ask 5 questions in chat.", "🔎", "var(--c-sky)", s.questions, 5),
    mk("roll", "On a Roll", "Reach a 3-day digest streak.", "🔥", "var(--c-orange)", s.streak, 3),
    mk("finisher", "Finisher", "Mark 5 digests as read.", "✅", "var(--c-mint)", s.readCount, 5),
    mk("tidy", "Tidy Shelf", "Star or tag 3 things.", "🏷️", "var(--c-pink)", s.favCount + s.tags.length, 3),
    mk("notes", "Note Taker", "Write notes on 3 digests.", "📝", "var(--c-sun)", s.withNotes, 3),
    mk("time", "Time Lord", "Reclaim 60 minutes of reading.", "⏳", "var(--c-pink)", Math.round(s.minutesSaved), 60),
    mk("poly", "Polymath", "Read across 4 different topics.", "🧠", "var(--c-violet)", s.categories.length, 4),
    mk("share", "Sharer", "Share a digest with a public link.", "💌", "var(--c-sky)", s.sharedCount, 1),
  ];

  return {
    xp,
    level: li + 1,
    levelName: cur.name,
    nextName: next?.name ?? null,
    xpIntoLevel,
    xpForLevel,
    pct: next ? Math.min(1, xpIntoLevel / xpForLevel) : 1,
    badges,
    unlockedCount: badges.filter((b) => b.unlocked).length,
  };
}
