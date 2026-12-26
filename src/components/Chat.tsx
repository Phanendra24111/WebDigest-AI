"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Check, Copy, Quote, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Citation = { n: number; chunkId: number; documentId: number; title: string; text: string; score: number };
type Msg = {
  id: number | string;
  role: string;
  content: string;
  citations: Citation[];
  engine?: string;
  latencyMs?: number;
};

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      className="label inline-flex items-center gap-1 !text-[9px] transition-colors hover:text-accent"
      onClick={() => {
        navigator.clipboard.writeText(text.trim()).catch(() => {});
        setOk(true);
        setTimeout(() => setOk(false), 1600);
      }}
    >
      {ok ? <Check className="h-3 w-3 text-ok" /> : <Copy className="h-3 w-3" />} {ok ? "copied" : "copy"}
    </button>
  );
}

const THINKING = ["Skimming every passage…", "Ranking what's relevant…", "Pulling quotes…", "Drafting with receipts…"];

function Answer({
  m,
  onCite,
  active,
  live,
  onTick,
}: {
  m: Msg;
  onCite: (c: Citation) => void;
  active: number | null;
  live: boolean;
  onTick: () => void;
}) {
  const parts = m.content.split(/(\[\d+\])/g);
  const total = parts.reduce((a, p) => a + (/^\[\d+\]$/.test(p) ? 1 : p.split(/(\s+)/).length), 0);
  const [shown, setShown] = useState(live ? 0 : total);

  useEffect(() => {
    if (!live) return;
    let n = 0;
    const t = setInterval(() => {
      n += 2;
      setShown(n);
      onTick();
      if (n >= total) clearInterval(t);
    }, 22);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);

  let used = 0;
  const out: React.ReactNode[] = [];
  parts.forEach((p, i) => {
    const mt = /^\[(\d+)\]$/.exec(p);
    if (mt) {
      if (used >= shown) return;
      used++;
      const c = m.citations.find((x) => x.n === Number(mt[1]));
      if (!c) return;
      out.push(
        <motion.button
          key={i}
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 14 }}
          className="cite"
          data-active={active === c.chunkId}
          onClick={() => onCite(c)}
          title={c.title}
        >
          {c.n}
        </motion.button>,
      );
      return;
    }
    const toks = p.split(/(\s+)/);
    const room = Math.max(0, shown - used);
    out.push(<span key={i}>{toks.slice(0, room).join("")}</span>);
    used += Math.min(room, toks.length);
  });

  return <p className={`whitespace-pre-wrap text-[15px] leading-relaxed ${live && shown < total ? "caret" : ""}`}>{out}</p>;
}

export default function Chat({
  documentId,
  suggestions = [],
  height = "h-[560px]",
  showDocLinks = false,
  autoAsk,
}: {
  documentId?: number;
  suggestions?: string[];
  height?: string;
  showDocLinks?: boolean;
  autoAsk?: string;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [think, setThink] = useState(0);
  const [fresh, setFresh] = useState<number | string | null>(null);
  const [open, setOpen] = useState<{ msg: number | string; c: Citation } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const asked = useRef(false);

  const toBottom = () => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  };

  useEffect(() => {
    fetch(`/api/chat${documentId ? `?documentId=${documentId}` : ""}`)
      .then((r) => r.json())
      .then((d) => {
        setMsgs(d.messages ?? []);
        setLoaded(true);
        setTimeout(() => scroller.current?.scrollTo({ top: scroller.current.scrollHeight }), 30);
      });
  }, [documentId]);

  useEffect(() => {
    toBottom();
  }, [msgs.length, busy, open]);

  useEffect(() => {
    if (!busy) return;
    setThink(0);
    const t = setInterval(() => setThink((x) => (x + 1) % THINKING.length), 1300);
    return () => clearInterval(t);
  }, [busy]);

  async function ask(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    setInput("");
    setBusy(true);
    setOpen(null);
    setMsgs((m) => [...m, { id: "tmp-" + Date.now(), role: "user", content: question, citations: [] }]);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, documentId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setFresh(data.assistant.id);
      setMsgs((m) => [...m.filter((x) => !String(x.id).startsWith("tmp-")), data.user, data.assistant]);
    } catch (e) {
      setMsgs((m) => [
        ...m,
        { id: "err-" + Date.now(), role: "assistant", content: e instanceof Error ? e.message : "Something went wrong.", citations: [] },
      ]);
    }
    setBusy(false);
  }

  useEffect(() => {
    if (autoAsk && loaded && !asked.current) {
      asked.current = true;
      ask(autoAsk);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, autoAsk]);

  async function clear() {
    await fetch(`/api/chat${documentId ? `?documentId=${documentId}` : ""}`, { method: "DELETE" });
    setMsgs([]);
    setOpen(null);
  }

  const toggle = (id: number | string, c: Citation) => setOpen(open?.c.chunkId === c.chunkId && open.msg === id ? null : { msg: id, c });

  return (
    <div className={`card flex flex-col overflow-hidden ${height}`}>
      <div className="flex items-center gap-3 border-b border-line bg-surface-2 px-5 py-3">
        <div>
          <div className="label !text-[10px]">{documentId ? "Margin notes" : "The archive answers"}</div>
          <div className="font-display text-lg font-semibold leading-tight">{documentId ? "Ask this article" : "Ask everything you've read"}</div>
        </div>
        <span className="chip chip-accent ml-auto hidden sm:inline-flex">receipts included</span>
        {msgs.length > 0 && (
          <button onClick={clear} className="btn btn-ghost btn-sm" title="Clear conversation">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div ref={scroller} className="scroll-thin flex-1 space-y-6 overflow-y-auto px-5 py-5">
        {loaded && msgs.length === 0 && !busy && (
          <div className="flex h-full flex-col justify-center">
            <p className="font-display text-2xl font-semibold leading-tight">
              Go on, <em className="text-accent">grill it.</em>
            </p>
            <p className="mt-1.5 max-w-xs text-sm text-muted">Every answer is stitched from your own saved passages, and every claim links back to the line it came from.</p>
            <div className="mt-5 flex flex-col gap-2.5">
              {suggestions.slice(0, 4).map((s, i) => (
                <motion.button
                  key={s}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.08 }}
                  whileHover={{ x: 5, rotate: 0 }}
                  onClick={() => ask(s)}
                  style={{ rotate: i % 2 ? 0.5 : -0.5 }}
                  className="flex items-start gap-3 rounded-lg border border-dashed border-line bg-surface px-3.5 py-2.5 text-left text-[13px] font-semibold leading-snug"
                >
                  <span className="font-mono text-accent">{String(i + 1).padStart(2, "0")}</span>
                  {s}
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {msgs.map((m) =>
          m.role === "user" ? (
            <motion.div key={m.id} initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="flex justify-end">
              <div className="max-w-[85%] rounded-lg rounded-br-none bg-accent px-4 py-2.5 text-sm font-medium text-accent-fg shadow-card">{m.content}</div>
            </motion.div>
          ) : (
            <motion.div key={m.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-accent-2 font-display text-sm font-bold text-white">w</span>
              <div className="min-w-0 flex-1">
                <Answer m={m} live={fresh === m.id} onTick={toBottom} active={open?.msg === m.id ? open.c.chunkId : null} onCite={(c) => toggle(m.id, c)} />
                {m.citations.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="label !text-[10px]">receipts</span>
                    {m.citations.map((c) => (
                      <button
                        key={c.chunkId}
                        onClick={() => toggle(m.id, c)}
                        className={`chip cursor-pointer transition-colors hover:!bg-hl hover:!text-on-hl ${open?.c.chunkId === c.chunkId && open.msg === m.id ? "!bg-hl !text-on-hl" : ""}`}
                      >
                        [{c.n}] {c.title.slice(0, 22)}
                        {c.title.length > 22 ? "…" : ""}
                      </button>
                    ))}
                  </div>
                )}
                <AnimatePresence initial={false}>
                  {open?.msg === m.id && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="relative mt-3 rounded-lg border border-line bg-surface-2 p-4 pl-5">
                        <Quote className="absolute right-3 top-3 h-5 w-5 text-accent/50" />
                        <div className="label mb-2 flex flex-wrap items-center gap-2 !text-[10px]">
                          <span className="text-accent">Source [{open.c.n}]</span> · relevance {open.c.score}
                          {showDocLinks && (
                            <Link href={`/app/doc/${open.c.documentId}`} className="ml-auto underline">
                              {open.c.title.slice(0, 40)}
                            </Link>
                          )}
                        </div>
                        <p className="font-display text-[15px] italic leading-relaxed">
                          <span className="mark on">“{open.c.text}”</span>
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <div className="mt-2 flex items-center gap-3">
                  {m.latencyMs ? <span className="label !text-[9px] opacity-70">{(m.latencyMs / 1000).toFixed(1)}s · {m.engine === "gemini" ? "gemini" : "offline"}</span> : null}
                  <CopyBtn text={m.content.replace(/\[\d+\]/g, "")} />
                </div>
              </div>
            </motion.div>
          ),
        )}

        {busy && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-accent-2 font-display text-sm font-bold text-white">w</span>
            <span className="flex items-center gap-2 text-xs font-semibold text-muted">
              <span className="dot" /> <span className="dot" /> <span className="dot" />
              <AnimatePresence mode="wait">
                <motion.span key={think} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                  {THINKING[think]}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.div>
        )}
      </div>

      <form
        className="border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        <div className="relative">
          <input
            className="input !py-3 !pr-14"
            placeholder={documentId ? "Ask anything about this article…" : "Ask across everything you've saved…"}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={busy}
          />
          <button
            className="btn btn-primary absolute right-1.5 top-1/2 !h-9 !w-9 -translate-y-1/2 !p-0"
            disabled={busy || !input.trim()}
            aria-label="Send"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
