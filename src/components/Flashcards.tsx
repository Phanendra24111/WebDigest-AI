"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, Layers, RotateCcw, Shuffle, Trophy, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import Confetti from "./Confetti";
import { Seg } from "./ui";
import { CAT_COLORS, CAT_EMOJI } from "@/lib/palette";

export type Card = {
  id: string;
  docId: number;
  title: string;
  category: string;
  kind: "tldr" | "takeaway" | "eli5";
  front: string;
  back: string;
};

const KIND: Record<Card["kind"], { label: string; tone: string }> = {
  tldr: { label: "The big idea", tone: "var(--c-violet)" },
  takeaway: { label: "Takeaway", tone: "var(--c-pink)" },
  eli5: { label: "ELI5", tone: "var(--c-orange)" },
};

const TOTAL_KEY = "wd-recall-total";

function shuffle<T>(a: T[]) {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export default function Flashcards({ cards }: { cards: Card[] }) {
  const cats = useMemo(() => ["All", ...Array.from(new Set(cards.map((c) => c.category)))], [cards]);
  const [cat, setCat] = useState("All");
  const [size, setSize] = useState<"5" | "10" | "20">("10");
  const [deck, setDeck] = useState<Card[] | null>(null);
  const [queue, setQueue] = useState<Card[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [got, setGot] = useState(0);
  const [again, setAgain] = useState(0);
  const [lifetime, setLifetime] = useState(0);

  useEffect(() => {
    try {
      setLifetime(Number(localStorage.getItem(TOTAL_KEY)) || 0);
    } catch {}
  }, []);

  const pool = useMemo(() => cards.filter((c) => cat === "All" || c.category === cat), [cards, cat]);

  const start = () => {
    const d = shuffle(pool).slice(0, Number(size));
    setDeck(d);
    setQueue(d);
    setFlipped(false);
    setGot(0);
    setAgain(0);
  };

  const answer = useCallback(
    (ok: boolean) => {
      setQueue((q) => {
        if (!q.length) return q;
        const [cur, ...rest] = q;
        return ok ? rest : [...rest, cur];
      });
      if (ok) {
        setGot((g) => g + 1);
        setLifetime((t) => {
          const n = t + 1;
          try {
            localStorage.setItem(TOTAL_KEY, String(n));
          } catch {}
          return n;
        });
      } else setAgain((a) => a + 1);
      setFlipped(false);
    },
    [],
  );

  const inSession = deck !== null && queue.length > 0;
  const finished = deck !== null && queue.length === 0;

  // keyboard: space flips, arrows answer
  useEffect(() => {
    if (!inSession) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /input|textarea|select/i.test(t.tagName)) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && e.key === "ArrowRight") answer(true);
      else if (flipped && e.key === "ArrowLeft") answer(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inSession, flipped, answer]);

  /* ------------------------------ empty ------------------------------ */
  if (!cards.length) {
    return (
      <div className="card px-6 py-20 text-center">
        <div className="mb-3 text-5xl">🃏</div>
        <h3 className="font-display text-3xl font-semibold">No flashcards yet.</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">Digest an article and WebDigest will turn its big idea and takeaways into flashcards you can practise here.</p>
        <Link href="/app" className="btn btn-primary mt-6">
          Digest something <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  /* ------------------------------ setup ------------------------------ */
  if (!deck) {
    return (
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="card card-tone p-7 pt-8 lg:col-span-3" style={{ ["--tone" as string]: "var(--c-pink)" }}>
          <div className="label mb-1">Build a session</div>
          <h2 className="font-display text-3xl font-semibold">Ready when you are.</h2>
          <p className="mt-2 max-w-md text-sm text-muted">
            {cards.length} cards are ready from your library. Pick a topic and a session length — then flip, think, and rate yourself honestly.
          </p>

          <div className="label mb-2 mt-6">Topic</div>
          <div className="flex flex-wrap gap-2">
            {cats.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                style={cat === c ? { background: c === "All" ? "var(--ink)" : CAT_COLORS[c] ?? CAT_COLORS.General } : undefined}
                className={`rounded-full border px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider transition-all hover:-translate-y-0.5 ${
                  cat === c ? "border-transparent text-white shadow-card" : "border-line bg-surface text-muted hover:text-fg"
                }`}
              >
                {c !== "All" && <span className="mr-1">{CAT_EMOJI[c] ?? CAT_EMOJI.General}</span>}
                {c}
              </button>
            ))}
          </div>

          <div className="label mb-2 mt-6">Cards per session</div>
          <Seg id="deck-size" options={[["5", "Quick · 5"], ["10", "Normal · 10"], ["20", "Deep · 20"]]} value={size} onChange={setSize} />

          <button className="btn btn-primary mt-8 !px-7 !py-3 !text-base" onClick={start} disabled={!pool.length}>
            <Shuffle className="h-4 w-4" /> Start session ({Math.min(Number(size), pool.length)} cards)
          </button>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="card p-6">
            <div className="label mb-2">All-time</div>
            <div className="font-display text-5xl font-semibold" style={{ color: "var(--c-mint)" }}>{lifetime}</div>
            <div className="mt-1 text-sm text-muted">cards recalled so far. Keep that number climbing.</div>
          </div>
          <div className="card p-6">
            <div className="label mb-3">How it works</div>
            <ol className="space-y-3 text-sm">
              {[
                ["var(--c-violet)", "Read the prompt and answer out loud or in your head."],
                ["var(--c-pink)", "Flip the card (Space) to check yourself."],
                ["var(--c-mint)", "Nailed it → ➜ · Not quite → ⬅. Misses come back round."],
              ].map(([c, t], i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold text-white" style={{ background: c }}>{i + 1}</span>
                  <span className="text-muted">{t}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------ finished ------------------------------ */
  if (finished) {
    const total = got + again;
    const acc = total ? Math.round((got / total) * 100) : 100;
    return (
      <div className="card relative mx-auto max-w-xl overflow-hidden px-6 py-14 text-center">
        <Confetti count={60} />
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-[image:linear-gradient(135deg,var(--c-sun),var(--c-orange))] text-white shadow-pop">
          <Trophy className="h-10 w-10" />
        </div>
        <h2 className="font-display text-4xl font-semibold">Session complete!</h2>
        <p className="mt-2 text-muted">
          You recalled all <b className="text-fg">{deck.length}</b> cards{again ? ` — with ${again} second look${again === 1 ? "" : "s"}` : " first time round"}.
        </p>
        <div className="mx-auto mt-6 grid max-w-sm grid-cols-3 gap-3">
          {[
            ["Cards", String(deck.length), "var(--c-violet)"],
            ["Misses", String(again), "var(--c-orange)"],
            ["Accuracy", `${acc}%`, "var(--c-mint)"],
          ].map(([l, v, c]) => (
            <div key={l} className="rounded-xl border border-line bg-surface-2 p-3">
              <div className="font-display text-3xl font-semibold" style={{ color: c }}>{v}</div>
              <div className="label !text-[9px]">{l}</div>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button className="btn btn-primary" onClick={start}>
            <RotateCcw className="h-4 w-4" /> Another round
          </button>
          <button className="btn" onClick={() => setDeck(null)}>
            Change topic
          </button>
        </div>
      </div>
    );
  }

  /* ------------------------------ session ------------------------------ */
  const cur = queue[0];
  const meta = KIND[cur.kind];
  const catColor = CAT_COLORS[cur.category] ?? CAT_COLORS.General;
  const pct = (got / deck.length) * 100;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center gap-3">
        <button className="btn btn-ghost btn-sm" onClick={() => setDeck(null)} aria-label="End session">
          <X className="h-4 w-4" /> End
        </button>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-line bg-surface-2">
          <motion.div className="h-full rounded-full bg-[image:var(--rainbow)]" animate={{ width: `${Math.max(pct, 3)}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
        </div>
        <span className="font-mono text-xs font-bold text-muted">
          {got}/{deck.length}
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${cur.id}-${got}-${again}`}
          initial={{ opacity: 0, x: 40, rotate: 2 }}
          animate={{ opacity: 1, x: 0, rotate: 0 }}
          exit={{ opacity: 0, x: -40, rotate: -2 }}
          transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
          style={{ perspective: 1400 }}
        >
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="relative block h-[22rem] w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent sm:h-[24rem]"
            aria-label={flipped ? "Show the question" : "Reveal the answer"}
          >
            <motion.div
              className="relative h-full w-full"
              style={{ transformStyle: "preserve-3d" }}
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ type: "spring", stiffness: 140, damping: 18 }}
            >
              {/* front */}
              <div
                className="card card-tone absolute inset-0 flex flex-col p-7 pt-8 shadow-pop"
                style={{ backfaceVisibility: "hidden", ["--tone" as string]: meta.tone }}
              >
                <div className="flex items-center gap-2">
                  <span className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white" style={{ background: meta.tone }}>
                    {meta.label}
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: catColor }}>
                    {CAT_EMOJI[cur.category] ?? CAT_EMOJI.General} {cur.category}
                  </span>
                </div>
                <div className="my-auto">
                  <div className="label mb-2">From “{cur.title.length > 70 ? cur.title.slice(0, 68) + "…" : cur.title}”</div>
                  <h3 className="font-display text-3xl font-semibold leading-[1.1] sm:text-4xl">{cur.front}</h3>
                </div>
                <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-muted">
                  <Layers className="h-3.5 w-3.5" /> Tap or press space to flip
                </div>
              </div>
              {/* back */}
              <div
                className="card absolute inset-0 flex flex-col overflow-y-auto border-transparent p-7 text-white shadow-pop"
                style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)", background: `linear-gradient(145deg, ${meta.tone}, color-mix(in srgb, ${meta.tone} 55%, #1b1243))` }}
              >
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest opacity-80">The answer</div>
                <p className="my-auto text-lg font-medium leading-snug sm:text-xl">{cur.back}</p>
                <Link
                  href={`/app/doc/${cur.docId}`}
                  onClick={(e) => e.stopPropagation()}
                  className="mt-3 inline-flex w-fit items-center gap-1 rounded-full bg-white/20 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest hover:bg-white/30"
                >
                  Open the full digest <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </motion.div>
          </button>
        </motion.div>
      </AnimatePresence>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <button className="btn !py-3 !text-base" disabled={!flipped} onClick={() => answer(false)}>
          <RotateCcw className="h-4 w-4 text-orange" /> Not quite
        </button>
        <button className="btn btn-primary !py-3 !text-base" disabled={!flipped} onClick={() => answer(true)}>
          <Check className="h-4 w-4" /> Nailed it
        </button>
      </div>
      <p className="mt-3 text-center font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
        {queue.length} left · space = flip · ← not quite · → nailed it
      </p>
    </div>
  );
}
