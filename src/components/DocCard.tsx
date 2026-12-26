"use client";

import { motion } from "motion/react";
import { ArrowUpRight, CheckCircle2, Star } from "lucide-react";
import Link from "next/link";
import { CAT_COLORS, CAT_EMOJI, chipFor } from "@/lib/palette";

export type DocLite = {
  id: number;
  title: string;
  domain: string | null;
  excerpt: string;
  wordCount: number;
  summaryWords: number;
  category: string;
  sentiment: string;
  keywords: string[];
  favorite: boolean;
  tags?: string[];
  isRead?: boolean;
  engine: string;
  createdAt: Date | string;
};

export { CAT_COLORS, CAT_EMOJI };

export function ago(d: Date | string) {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** A "clipping": slightly crooked, straightens up when you reach for it. */
export default function DocCard({ d, compact = false, index = 0 }: { d: DocLite; compact?: boolean; index?: number }) {
  const saved = Math.max(0, Math.round((d.wordCount - d.summaryWords) / 230));
  const rot = (((d.id * 37) % 7) - 3) * 0.28;
  const taped = d.id % 3 === 0;
  const color = CAT_COLORS[d.category] ?? CAT_COLORS.General;
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, rotate: rot * 3 }}
      whileInView={{ opacity: 1, y: 0, rotate: rot }}
      viewport={{ once: true, margin: "-5% 0px" }}
      transition={{ type: "spring", stiffness: 120, damping: 16, delay: Math.min(index, 6) * 0.06 }}
      whileHover={{ x: -3, y: -5, rotate: 0, transition: { type: "spring", stiffness: 380, damping: 22 } }}
      className="relative h-full"
    >
      {taped && <span className="tape -top-2.5 left-1/2 z-10 -translate-x-1/2 rotate-2" />}
      <Link
        href={`/app/doc/${d.id}`}
        className="card card-tone group flex h-full flex-col gap-3 p-5 pt-6 transition-shadow duration-200 hover:shadow-pop"
        style={{ ["--tone" as string]: color }}
      >
        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em]"
            style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}
          >
            <span aria-hidden>{CAT_EMOJI[d.category] ?? CAT_EMOJI.General}</span> {d.category}
          </span>
          <span className="label ml-auto !text-[10px]">{ago(d.createdAt)}</span>
          {d.isRead ? (
            <span title="Marked as read"><CheckCircle2 className="h-3.5 w-3.5 text-ok" /></span>
          ) : (
            <span title="Unread" className="h-2 w-2 rounded-full bg-accent" />
          )}
          {d.favorite && <Star className="h-3.5 w-3.5 fill-accent text-accent" />}
        </div>
        <h3 className="font-display line-clamp-3 text-[1.35rem] font-semibold leading-[1.12] group-hover:underline group-hover:decoration-accent group-hover:decoration-2 group-hover:underline-offset-4">
          {d.title}
        </h3>
        {!compact && <p className="line-clamp-3 text-sm leading-relaxed text-muted">{d.excerpt}</p>}
        {!!d.tags?.length && (
          <div className="flex flex-wrap gap-1.5">
            {d.tags.slice(0, 3).map((t) => (
              <span key={t} className={`chip ${chipFor(t)} !normal-case`}>#{t}</span>
            ))}
          </div>
        )}
        <div className="mt-auto flex items-center gap-2 border-t border-dashed border-border pt-3">
          <span className="truncate font-mono text-[11px] text-muted">{d.domain}</span>
          <span className="ml-auto whitespace-nowrap font-mono text-[11px] text-muted">{Math.max(1, Math.round(d.wordCount / 230))} min</span>
          {saved > 0 && (
            <span className="-rotate-3 rounded-md bg-hl px-1.5 py-0.5 font-mono text-[11px] font-bold text-on-hl">−{saved}m</span>
          )}
          <ArrowUpRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
        </div>
      </Link>
    </motion.div>
  );
}
