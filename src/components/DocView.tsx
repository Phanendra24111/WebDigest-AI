"use client";

import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { ArrowLeft, Check, CheckCircle2, Circle, Clock, Copy, Crosshair, Download, ExternalLink, Link2, Plus, Printer, RefreshCw, Square, Star, Trash2, User, Volume2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { Summary } from "@/db/schema";
import { buildSignal } from "@/lib/signal";
import Chat from "./Chat";
import { Ring } from "./Charts";
import { CAT_COLORS } from "./DocCard";
import { NOTE_COLORS } from "@/lib/palette";
import { CountUp, Mark, Reveal, Seg } from "./ui";

type Doc = {
  id: number;
  url: string | null;
  domain: string | null;
  title: string;
  author: string | null;
  excerpt: string;
  content: string;
  wordCount: number;
  summaryWords: number;
  extraction: string;
  engine: string;
  summary: Summary;
  keywords: string[];
  category: string;
  sentiment: string;
  sentimentScore: number;
  favorite: boolean;
  shared: boolean;
  notes: string;
  tags: string[];
  isRead: boolean;
  createdAt: string;
};

type Tab = "digest" | "original" | "numbers";
type View = "plain" | "signal" | "strike";

const SENT: Record<string, string> = { positive: "chip-ok", negative: "chip-bad", neutral: "" };

export default function DocView({ doc: initial }: { doc: Doc }) {
  const router = useRouter();
  const [doc, setDoc] = useState(initial);
  const [tab, setTab] = useState<Tab>("digest");
  const [view, setView] = useState<View>("signal");
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [length, setLength] = useState(doc.summary.length);
  const [style, setStyle] = useState(doc.summary.style);
  const [notes, setNotes] = useState(doc.notes);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [focusId, setFocusId] = useState<number | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [copiedDigest, setCopiedDigest] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.001 });

  useEffect(() => () => {
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  }, []);

  const digestText = () =>
    [doc.title, "", doc.summary.tldr, "", ...doc.summary.bullets.map((b, i) => `${i + 1}. ${b}`), "", ...(doc.summary.takeaways.length ? ["Takeaways:", ...doc.summary.takeaways.map((t) => `- ${t}`)] : [])].join("\n");

  function listen() {
    const synth = window.speechSynthesis;
    if (!synth) return;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance([doc.title, doc.summary.tldr, ...doc.summary.bullets].join(". "));
    u.rate = 1.02;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    synth.cancel();
    synth.speak(u);
    setSpeaking(true);
  }

  async function copyDigest() {
    await navigator.clipboard.writeText(digestText()).catch(() => {});
    setCopiedDigest(true);
    setTimeout(() => setCopiedDigest(false), 2000);
  }

  function addTag(raw: string) {
    const t = raw.trim().toLowerCase().replace(/^#/, "").slice(0, 24);
    if (!t || doc.tags.includes(t)) return setTagInput("");
    setTagInput("");
    patch({ tags: [...doc.tags, t] });
  }

  const minutes = Math.max(1, Math.round(doc.wordCount / 230));
  const saveMin = Math.max(0, Math.round((doc.wordCount - doc.summaryWords) / 230));
  const compression = doc.wordCount ? 1 - doc.summaryWords / doc.wordCount : 0;
  const color = CAT_COLORS[doc.category] ?? CAT_COLORS.General;

  const signal = useMemo(() => {
    const items: Record<string, string> = { tldr: doc.summary.tldr };
    doc.summary.bullets.forEach((b, i) => (items[`b${i}`] = b));
    doc.summary.takeaways.forEach((b, i) => (items[`t${i}`] = b));
    return buildSignal(doc.content, items);
  }, [doc.content, doc.summary]);

  // re-arm the highlighter every time the original is shown or the mode changes
  useEffect(() => {
    setArmed(false);
    if (tab !== "original") return;
    const t = setTimeout(() => setArmed(true), 280);
    return () => clearTimeout(t);
  }, [tab, view, doc.summary]);

  async function patch(body: object) {
    const res = await fetch(`/api/documents/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (res.ok) setDoc((d) => ({ ...d, ...data.document }));
    return res.ok;
  }

  async function resummarize() {
    setBusy(true);
    await patch({ resummarize: { length, style } });
    setBusy(false);
  }

  async function remove() {
    if (!confirm("Delete this digest and its chat history?")) return;
    await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
    router.push("/app/library");
    router.refresh();
  }

  async function share() {
    if (!doc.shared) await patch({ shared: true });
    await navigator.clipboard.writeText(`${window.location.origin}/share/${doc.id}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function locate(key: string) {
    const id = signal.sources[key]?.[0];
    if (id === undefined) return;
    setView("signal");
    setTab("original");
    setFocusId(null);
    setTimeout(() => {
      setFocusId(id);
      document.getElementById(`s-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 420);
  }

  const Locate = ({ k }: { k: string }) =>
    signal.sources[k] ? (
      <button onClick={() => locate(k)} className="label ml-2 inline-flex items-center gap-1 align-middle !text-[10px] transition-colors hover:text-accent" title="Show where this came from in the original">
        <Crosshair className="h-3 w-3" /> in the original
      </button>
    ) : null;

  const TABS: [Tab, string][] = [
    ["digest", "The digest"],
    ["original", "Original · signal view"],
    ["numbers", "Numbers & notes"],
  ];

  return (
    <div className="space-y-8">
      <motion.div className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-[image:var(--rainbow)] print:hidden" style={{ scaleX: progress }} />
      <Link href="/app/library" className="label inline-flex items-center gap-1.5 hover:text-fg print:hidden">
        <ArrowLeft className="h-3.5 w-3.5" /> back to library
      </Link>

      <header className="space-y-5 border-b border-line pb-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="stamp -rotate-2 text-xs" style={{ color, borderColor: color }}>
            {doc.category}
          </span>
          <span className={`chip ${SENT[doc.sentiment]}`}>{doc.sentiment} tone</span>
          <span className="chip">{doc.engine === "gemini" ? "written by gemini" : "offline engine"}</span>
          {doc.extraction === "reader" && <span className="chip chip-warn">dynamic page · rendered</span>}
        </div>
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
          className="font-display max-w-5xl text-[clamp(2rem,5.5vw,4.2rem)] font-semibold leading-[1.02]"
        >
          {doc.title}
        </motion.h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs text-muted">
          <span className="font-bold text-fg">{doc.domain}</span>
          {doc.author && (
            <span className="inline-flex items-center gap-1">
              <User className="h-3.5 w-3.5" /> {doc.author}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> {minutes} min read · {doc.wordCount.toLocaleString()} words
          </span>
          {doc.url && !doc.url.startsWith("sample:") && (
            <a href={doc.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-accent">
              <ExternalLink className="h-3.5 w-3.5" /> original
            </a>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            className={`btn btn-sm ${doc.isRead ? "!border-ok/40 !bg-ok-soft !text-ok" : "btn-primary"}`}
            onClick={() => patch({ isRead: !doc.isRead })}
            title={doc.isRead ? "Move back to unread" : "Done with this one? Mark it as read"}
          >
            {doc.isRead ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />} {doc.isRead ? "Read" : "Mark as read"}
          </button>
          <button className="btn btn-sm" onClick={() => patch({ favorite: !doc.favorite })}>
            <Star className={`h-3.5 w-3.5 ${doc.favorite ? "fill-accent text-accent" : ""}`} /> {doc.favorite ? "Starred" : "Star"}
          </button>
          <button className="btn btn-sm" onClick={listen} title="Have your browser read the short version aloud">
            {speaking ? <Square className="h-3.5 w-3.5 fill-current" /> : <Volume2 className="h-3.5 w-3.5" />} {speaking ? "Stop" : "Listen"}
          </button>
          <button className="btn btn-sm" onClick={copyDigest} title="Copy the TL;DR, key points and takeaways as plain text">
            {copiedDigest ? <Check className="h-3.5 w-3.5 text-ok" /> : <Copy className="h-3.5 w-3.5" />} {copiedDigest ? "Copied" : "Copy digest"}
          </button>
          <button className="btn btn-sm" onClick={share} title="Creates a public read-only link to this digest">
            {copied ? <Check className="h-3.5 w-3.5 text-ok" /> : <Link2 className="h-3.5 w-3.5" />} {copied ? "Link copied" : doc.shared ? "Copy share link" : "Share"}
          </button>
          <a className="btn btn-sm" href={`/api/documents/${doc.id}/export`}>
            <Download className="h-3.5 w-3.5" /> Export .md
          </a>
          <button className="btn btn-sm hidden sm:inline-flex" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </button>
          <button className="btn btn-ghost btn-sm !text-bad sm:ml-auto" onClick={remove}>
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <span className="label mr-1">Tags</span>
          {doc.tags.map((t) => (
            <span key={t} className="chip chip-accent !normal-case">
              #{t}
              <button aria-label={`Remove tag ${t}`} onClick={() => patch({ tags: doc.tags.filter((x) => x !== t) })} className="opacity-60 hover:opacity-100">
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          <form
            className="inline-flex items-center"
            onSubmit={(e) => {
              e.preventDefault();
              addTag(tagInput);
            }}
          >
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value.replace(",", ""))}
              onBlur={() => tagInput && addTag(tagInput)}
              placeholder="add a tag…"
              className="w-28 rounded-full border border-dashed border-line bg-transparent px-3 py-1 text-xs outline-none transition-all placeholder:text-muted focus:w-40 focus:border-accent focus:bg-surface"
            />
          </form>
          {doc.keywords
            .filter((k) => !doc.tags.includes(k.toLowerCase()) && k.length < 20)
            .slice(0, 3)
            .map((k) => (
              <button key={k} onClick={() => addTag(k)} className="chip cursor-pointer !normal-case hover:!bg-accent-soft hover:!text-accent" title="Add as tag">
                <Plus className="h-3 w-3" /> {k.toLowerCase()}
              </button>
            ))}
        </div>
      </header>

      <div className="grid gap-8 xl:grid-cols-5">
        <div className="min-w-0 space-y-6 xl:col-span-3">
          <div className="flex flex-wrap items-center gap-3">
            <Seg id="doc-tab" value={tab} onChange={setTab} options={TABS} />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              {tab === "digest" && (
                <div className={`space-y-8 transition-opacity ${busy ? "pointer-events-none opacity-40" : ""}`}>
                  {/* how much was cut */}
                  <div className="card p-5">
                    <div className="flex flex-wrap items-baseline gap-x-3">
                      <span className="font-display text-4xl font-semibold leading-none">
                        <CountUp value={doc.wordCount} kind="int" />
                      </span>
                      <span className="font-mono text-xs text-muted">words in</span>
                      <span className="font-display text-2xl text-accent">→</span>
                      <span className="font-display text-4xl font-semibold leading-none">
                        <Mark tall>
                          <CountUp value={doc.summaryWords} kind="int" />
                        </Mark>
                      </span>
                      <span className="font-mono text-xs text-muted">words out</span>
                      <span className="ml-auto -rotate-2 rounded-sm bg-ink px-2 py-1 font-mono text-xs font-bold text-bg">−{saveMin} MIN</span>
                    </div>
                    <div className="relative mt-4 h-3 overflow-hidden rounded-[3px] border border-line bg-surface-2">
                      <motion.div
                        className="h-full bg-hl"
                        style={{ borderRight: "2px solid var(--accent)" }}
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.max(2, (1 - compression) * 100)}%` }}
                        transition={{ duration: 1.2, delay: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
                      />
                    </div>
                  </div>

                  {/* TL;DR */}
                  <div className="relative">
                    <div className="label mb-3 text-accent">The short version</div>
                    <p className="font-display text-[1.7rem] font-medium leading-[1.3] sm:text-[2rem]">
                      <Mark tall delay={0.35}>{doc.summary.tldr}</Mark>
                      <Locate k="tldr" />
                    </p>
                  </div>

                  {/* key points */}
                  <div>
                    <div className="label mb-1 border-b border-line pb-2">Key points</div>
                    <ol>
                      {doc.summary.bullets.map((b, i) => (
                        <Reveal as="li" key={`${b}-${i}`} delay={i * 0.05} y={14} className="group flex gap-5 border-b border-dashed border-border py-4">
                          <span className="font-display w-9 shrink-0 text-4xl font-semibold leading-none text-accent transition-transform group-hover:-rotate-6">{i + 1}</span>
                          <p className="text-[16px] leading-relaxed">
                            {b}
                            <Locate k={`b${i}`} />
                          </p>
                        </Reveal>
                      ))}
                    </ol>
                  </div>

                  {/* takeaways as sticky notes */}
                  {doc.summary.takeaways.length > 0 && (
                    <div>
                      <div className="label mb-4">Do something with it</div>
                      <div className="grid gap-5 sm:grid-cols-2">
                        {doc.summary.takeaways.map((b, i) => (
                          <motion.div
                            key={`${b}-${i}`}
                            initial={{ opacity: 0, y: 20, rotate: 0 }}
                            whileInView={{ opacity: 1, y: 0, rotate: i % 2 ? 1.6 : -1.6 }}
                            viewport={{ once: true }}
                            whileHover={{ rotate: 0, y: -4, scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 200, damping: 16, delay: i * 0.08 }}
                            className="relative rounded-xl p-5 pt-6 text-[14.5px] font-medium leading-snug text-[#1b1243] shadow-card"
                            style={{ background: NOTE_COLORS[i % NOTE_COLORS.length] }}
                          >
                            <span className="absolute left-1/2 top-1.5 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-accent shadow-[0_1px_0_rgba(0,0,0,0.3)]" />
                            {b}
                            <Locate k={`t${i}`} />
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}

                  {doc.summary.eli5 && (
                    <Reveal className="relative rounded-xl border border-dashed border-line p-6">
                      <span className="absolute -top-3 left-5 bg-bg px-2 font-display text-lg font-semibold italic">
                        <span className="squiggle">for a curious ten-year-old</span>
                      </span>
                      <p className="font-display text-lg leading-relaxed text-fg/90">{doc.summary.eli5}</p>
                    </Reveal>
                  )}

                  <div className="card-flat flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
                    <span className="label">Rewrite it</span>
                    <Seg id="re-len" small value={length} onChange={setLength} options={[["brief", "Gist"], ["standard", "Standard"], ["detailed", "Detailed"]]} />
                    <Seg id="re-sty" small value={style} onChange={setStyle} options={[["executive", "Exec"], ["student", "Student"], ["simple", "Plain"]]} />
                    <button className="btn btn-sm btn-primary ml-auto" onClick={resummarize} disabled={busy}>
                      <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} /> {busy ? "Rewriting…" : "Apply"}
                    </button>
                  </div>
                </div>
              )}

              {tab === "original" && (
                <div className="card overflow-clip print:shadow-none">
                  <div className="sticky top-[3.7rem] z-10 flex flex-wrap items-center gap-3 border-b border-line bg-surface-2/95 px-5 py-3 backdrop-blur">
                    <Seg
                      id="view"
                      small
                      value={view}
                      onChange={setView}
                      options={[["plain", "Plain"], ["signal", "Signal"], ["strike", "Strike the noise"]]}
                    />
                    <span className="label ml-auto !text-[10px]">
                      <b className="text-accent">{signal.signalCount}</b> of {signal.total} sentences carry the argument
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-border bg-surface px-5 py-2.5 text-xs text-muted">
                    <span className="label !text-[10px]">How to read this</span>
                    {view === "plain" && <span>Plain view — the article exactly as published.</span>}
                    {view === "signal" && (
                      <>
                        <span><span className="mark on font-semibold text-fg">Highlighted</span> = the sentences your digest is built from</span>
                        <span><span className="opacity-40">Faded</span> = context and filler</span>
                      </>
                    )}
                    {view === "strike" && <span><span className="strike on">Struck through</span> = noise you can safely skip</span>}
                    <span className="hidden sm:inline">· Click <Crosshair className="inline h-3 w-3" /> “in the original” on the digest tab to jump to a source line.</span>
                  </div>
                  <div className="reader px-6 py-8 sm:px-12 sm:py-12">
                    <div className="mx-auto max-w-2xl font-display text-[1.12rem] font-normal leading-[1.85]">
                      {signal.paras.map((p, pi) =>
                        p.heading ? (
                          <h3 key={pi} className="!mb-3 !mt-10 font-display text-2xl font-semibold leading-tight">
                            {p.sents.map((s) => s.text).join(" ")}
                          </h3>
                        ) : (
                          <p key={pi}>
                            {p.sents.map((s) => {
                              const isSig = s.signal;
                              const cls = [
                                "rounded-sm transition-opacity duration-500",
                                isSig && view !== "plain" ? "mark" : "",
                                isSig && view !== "plain" && armed ? "on" : "",
                                !isSig && view === "signal" ? "opacity-[0.38]" : "",
                                !isSig && view === "strike" ? "strike" : "",
                                !isSig && view === "strike" && armed ? "on" : "",
                                focusId === s.id ? "flash" : "",
                              ].join(" ");
                              return (
                                <span
                                  key={s.id}
                                  id={`s-${s.id}`}
                                  className={cls}
                                  style={{ ["--mark-delay" as string]: `${Math.min(s.id * 0.02, 1.2)}s`, ["--strike-delay" as string]: `${Math.min(s.id * 0.015, 1)}s` }}
                                >
                                  {s.text}{" "}
                                </span>
                              );
                            })}
                          </p>
                        ),
                      )}
                    </div>
                  </div>
                </div>
              )}

              {tab === "numbers" && (
                <div className="space-y-6">
                  <div className="grid gap-5 sm:grid-cols-3">
                    <div className="card flex flex-col items-center p-5 text-center">
                      <Ring value={compression} sub="shorter" />
                      <div className="font-display mt-3 text-lg font-semibold">Compression</div>
                      <div className="font-mono text-[11px] text-muted">{doc.wordCount} → {doc.summaryWords} words</div>
                    </div>
                    <div className="card flex flex-col items-center justify-center p-5 text-center">
                      <div className="font-display text-6xl font-semibold leading-none">
                        <Mark tall><CountUp value={saveMin} suffix="m" /></Mark>
                      </div>
                      <div className="font-display mt-3 text-lg font-semibold">Time reclaimed</div>
                      <div className="font-mono text-[11px] text-muted">{minutes}m for the full read</div>
                    </div>
                    <div className="card flex flex-col items-center justify-center p-5 text-center">
                      <div className="font-display text-6xl font-semibold leading-none">{doc.sentiment === "positive" ? "+" : doc.sentiment === "negative" ? "−" : "±"}</div>
                      <div className="font-display mt-3 text-lg font-semibold capitalize">{doc.sentiment} tone</div>
                      <div className="font-mono text-[11px] text-muted">score {doc.sentimentScore}</div>
                    </div>
                  </div>
                  <div className="card p-6">
                    <div className="label mb-3">Topics & entities</div>
                    <div className="flex flex-wrap gap-2">
                      {doc.keywords.map((k, i) => (
                        <motion.span key={k} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.04, type: "spring" }} className="rounded-lg border border-line bg-surface px-2.5 py-1 text-sm font-semibold">
                          {k}
                        </motion.span>
                      ))}
                    </div>
                  </div>
                  <div className="card p-6">
                    <div className="label mb-3">Your notes</div>
                    <textarea
                      className="input min-h-36 !rounded-xl !leading-[28px]"
                      style={{ backgroundImage: "repeating-linear-gradient(transparent 0 27px, color-mix(in srgb, var(--ink) 10%, transparent) 27px 28px)", backgroundPositionY: "10px" }}
                      placeholder="Scribble your own thoughts here — it saves itself."
                      value={notes}
                      onChange={(e) => {
                        setNotes(e.target.value);
                        setSaved(false);
                      }}
                      onBlur={async () => {
                        if (notes !== doc.notes && (await patch({ notes }))) setSaved(true);
                      }}
                    />
                    <div className="mt-1.5 h-4 font-mono text-[11px] font-semibold text-ok">{saved && "✓ saved"}</div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="xl:col-span-2 print:hidden">
          <div className="xl:sticky xl:top-24">
            <Chat documentId={doc.id} suggestions={doc.summary.questions} height="h-[640px]" />
          </div>
        </div>
      </div>
    </div>
  );
}
