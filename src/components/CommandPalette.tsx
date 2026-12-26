"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, BarChart3, Brain, CornerDownLeft, FileText, FlaskConical, Globe, Library, MessageSquareText, Moon, Search, Settings, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

type Item = { id: string; label: string; hint?: string; icon: React.ReactNode; run: () => void; group: string };
type Doc = { id: number; title: string; domain: string | null };

const looksLikeUrl = (s: string) => /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i.test(s.trim());

export default function CommandPalette({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [cursor, setCursor] = useState(0);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === "/" && !typing && !open) {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) return;
    setQ("");
    setCursor(0);
    setErr("");
    setTimeout(() => inputRef.current?.focus(), 30);
    fetch("/api/documents")
      .then((r) => r.json())
      .then((d) => setDocs(d.documents ?? []))
      .catch(() => {});
  }, [open]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const items = useMemo<Item[]>(() => {
    const t = q.trim().toLowerCase();
    const list: Item[] = [];
    if (looksLikeUrl(q)) {
      list.push({
        id: "digest-url",
        group: "Action",
        label: `Digest ${q.trim().replace(/^https?:\/\//, "").slice(0, 52)}`,
        hint: "Fetch, cut the noise, keep the point",
        icon: <Sparkles className="h-4 w-4" />,
        run: async () => {
          setBusy(true);
          setErr("");
          try {
            const res = await fetch("/api/digest", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ url: q.trim(), length: "standard", style: "executive" }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setOpen(false);
            router.push(`/app/doc/${data.id}`);
          } catch (e) {
            setErr(e instanceof Error ? e.message : "Couldn't digest that link.");
          }
          setBusy(false);
        },
      });
    }
    const pages: Item[] = [
      { id: "p-home", group: "Go to", label: "Today", hint: "Digest something new", icon: <Globe className="h-4 w-4" />, run: () => go("/app") },
      { id: "p-lib", group: "Go to", label: "Library", hint: "Everything you've digested", icon: <Library className="h-4 w-4" />, run: () => go("/app/library") },
      { id: "p-ask", group: "Go to", label: "Ask", hint: "Interrogate your reading", icon: <MessageSquareText className="h-4 w-4" />, run: () => go("/app/ask") },
      { id: "p-recall", group: "Go to", label: "Recall", hint: "Flashcards from your digests", icon: <Brain className="h-4 w-4" />, run: () => go("/app/review") },
      { id: "p-eval", group: "Go to", label: "Lab", hint: "RAG evaluation suite", icon: <FlaskConical className="h-4 w-4" />, run: () => go("/app/evals") },
      { id: "p-ins", group: "Go to", label: "Insights", hint: "Reading analytics", icon: <BarChart3 className="h-4 w-4" />, run: () => go("/app/insights") },
      { id: "p-set", group: "Go to", label: "Settings", hint: "Engine & data", icon: <Settings className="h-4 w-4" />, run: () => go("/app/settings") },
      {
        id: "a-theme",
        group: "Action",
        label: "Toggle night edition",
        icon: <Moon className="h-4 w-4" />,
        run: () => {
          const d = !document.documentElement.classList.contains("dark");
          document.documentElement.classList.toggle("dark", d);
          try {
            localStorage.setItem("wd-theme", d ? "dark" : "light");
          } catch {}
          setOpen(false);
        },
      },
    ];
    const docItems: Item[] = docs.map((d) => ({
      id: `d-${d.id}`,
      group: "Library",
      label: d.title,
      hint: d.domain ?? undefined,
      icon: <FileText className="h-4 w-4" />,
      run: () => go(`/app/doc/${d.id}`),
    }));
    const all = [...pages, ...docItems];
    const filtered = t ? all.filter((i) => (i.label + " " + (i.hint ?? "")).toLowerCase().includes(t)) : [...pages, ...docItems.slice(0, 4)];
    if (t && !looksLikeUrl(q)) {
      filtered.push({
        id: "ask",
        group: "Ask",
        label: `Ask: “${q.trim().slice(0, 60)}”`,
        hint: "Search across everything you've read",
        icon: <MessageSquareText className="h-4 w-4" />,
        run: () => go(`/app/ask?q=${encodeURIComponent(q.trim())}`),
      });
    }
    return [...list, ...filtered];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, docs]);

  useEffect(() => setCursor(0), [q]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor((c) => Math.min(c + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      items[cursor]?.run();
    }
  };

  let lastGroup = "";
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-start justify-center bg-night/50 px-4 pt-[14vh] backdrop-blur-[3px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <motion.div
            className="card w-full max-w-xl overflow-hidden shadow-pop"
            initial={{ y: -24, scale: 0.96, opacity: 0, rotate: -0.6 }}
            animate={{ y: 0, scale: 1, opacity: 1, rotate: 0 }}
            exit={{ y: -12, scale: 0.97, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
              <Search className="h-4 w-4 text-muted" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Paste a link, search your library, or jump anywhere…"
                className="flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
              />
              <kbd className="label rounded-lg border border-border px-1.5 py-0.5 !text-[10px]">esc</kbd>
            </div>
            <div className="scroll-thin max-h-[52vh] overflow-y-auto p-2">
              {items.map((it, i) => {
                const head = it.group !== lastGroup;
                lastGroup = it.group;
                return (
                  <div key={it.id}>
                    {head && <div className="label px-3 pb-1 pt-3 !text-[10px]">{it.group}</div>}
                    <button
                      onMouseEnter={() => setCursor(i)}
                      onClick={it.run}
                      disabled={busy}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                        cursor === i ? "bg-hl text-on-hl" : ""
                      }`}
                    >
                      <span className={cursor === i ? "" : "text-muted"}>{it.icon}</span>
                      <span className="min-w-0 flex-1 truncate font-semibold">{it.label}</span>
                      {it.hint && <span className={`hidden truncate text-xs sm:block ${cursor === i ? "opacity-70" : "text-muted"}`}>{it.hint}</span>}
                      {cursor === i && <CornerDownLeft className="h-3.5 w-3.5 opacity-60" />}
                    </button>
                  </div>
                );
              })}
              {!items.length && <div className="px-3 py-8 text-center text-sm text-muted">Nothing matches. Try pasting a link.</div>}
            </div>
            {(busy || err) && (
              <div className={`flex items-center gap-2 border-t border-border px-4 py-2.5 text-xs ${err ? "text-bad" : "text-muted"}`}>
                {busy ? (
                  <>
                    <span className="dot" /> <span className="dot" /> <span className="dot" /> Reading the page…
                  </>
                ) : (
                  err
                )}
              </div>
            )}
            <div className="flex items-center justify-between border-t border-border bg-surface-2 px-4 py-2 text-[11px] text-muted">
              <span className="flex items-center gap-1">
                <ArrowRight className="h-3 w-3" /> ↑↓ to move · ↵ to select
              </span>
              <span>Press / anywhere to open</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
