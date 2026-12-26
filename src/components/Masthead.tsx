"use client";

import { motion } from "motion/react";
import { BarChart3, Brain, FlaskConical, Library, MessageSquareText, PenLine, Search, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import CommandPalette from "./CommandPalette";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import { CountUp } from "./ui";

const NAV = [
  { href: "/app", label: "Home", hint: "Digest something new", icon: PenLine, exact: true },
  { href: "/app/library", label: "Library", hint: "Everything you've digested", icon: Library },
  { href: "/app/ask", label: "Ask", hint: "Chat with everything you've read", icon: MessageSquareText },
  { href: "/app/review", label: "Recall", hint: "Flashcards from what you've read", icon: Brain },
  { href: "/app/evals", label: "Lab", hint: "Test how accurate the answers are", icon: FlaskConical },
  { href: "/app/insights", label: "Insights", hint: "Your reading stats", icon: BarChart3 },
  { href: "/app/settings", label: "Engine", hint: "AI engine & workspace", icon: Settings },
];

export default function Masthead({
  engine,
  model,
  dateline,
  minutesSaved,
}: {
  engine: "gemini" | "local";
  model: string;
  dateline: string;
  minutesSaved: number;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (n: (typeof NAV)[number]) => (n.exact ? path === n.href : path.startsWith(n.href));

  return (
    <>
      <div className="rainbow-bar print:hidden" />
      <div className="border-b border-border bg-night print:hidden text-[#d9d0ff]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] sm:px-8">
          <span className="truncate">{dateline}</span>
          <span className="hidden items-center gap-4 sm:flex">
            <span className="flex items-center gap-1.5">
              <span className="live-dot !h-1.5 !w-1.5" />
              {engine === "gemini" ? `Gemini · ${model}` : "Offline engine"}
            </span>
            <span className="opacity-60">|</span>
            <span>
              Reclaimed <b className="text-[#ffe14d]"><CountUp value={minutesSaved} kind="duration" duration={2} /></b> of your life
            </span>
          </span>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3 sm:px-8">
          <Logo href="/app" />
          <nav className="ml-4 hidden items-center gap-0.5 lg:flex">
            {NAV.map((n) => {
              const on = isActive(n);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  title={n.hint}
                  className={`relative rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors ${on ? "text-on-hl" : "text-muted hover:text-fg"}`}
                >
                  {on && (
                    <motion.span
                      layoutId="nav-marker"
                      className="absolute inset-0 -rotate-1 rounded-lg bg-hl"
                      transition={{ type: "spring", stiffness: 480, damping: 34 }}
                    />
                  )}
                  <span className="relative">{n.label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={() => setOpen(true)} className="btn btn-sm !h-9 gap-2 !pl-3 !pr-2 text-muted" aria-label="Open command palette">
              <Search className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Search or paste a link</span>
              <kbd className="label rounded-lg border border-border bg-surface-2 px-1.5 py-0.5 !text-[10px]">⌘K</kbd>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* mobile dock */}
      <nav className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-7 rounded-2xl border border-line bg-surface/95 p-1 shadow-pop backdrop-blur lg:hidden print:hidden">
        {NAV.map((n) => {
          const on = isActive(n);
          return (
            <Link key={n.href} href={n.href} title={n.hint} className={`relative flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[10px] font-bold ${on ? "text-on-hl" : "text-muted"}`}>
              {on && <motion.span layoutId="dock-marker" className="absolute inset-0 rounded-lg bg-hl" transition={{ type: "spring", stiffness: 480, damping: 34 }} />}
              <n.icon className="relative h-[18px] w-[18px]" />
              <span className="relative">{n.label}</span>
            </Link>
          );
        })}
      </nav>

      <CommandPalette open={open} setOpen={setOpen} />
    </>
  );
}
