import { Faq, HeroTitle, LiveTicker, MiniChat, MiniLab, MiniSignal, NoiseDemo } from "@/components/landing";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { Mark, Reveal } from "@/components/ui";
import { RAINBOW } from "@/lib/palette";
import { ArrowDown, ArrowRight, Briefcase, GraduationCap, Microscope } from "lucide-react";
import Link from "next/link";

const TICKER = ["TL;DR", "ELI5", "Cited answers", "Signal view", "Daily brief", "BM25 + TF-IDF", "Reciprocal rank fusion", "Groundedness score", "Works offline", "No ads in your reading"];

const FAQ: [string, string][] = [
  ["Does it work without an AI key?", "Yes. WebDigest ships with an offline engine — TextRank summaries, BM25 + TF-IDF retrieval and extractive cited answers. Add a Gemini key when you want fluent, abstractive writing."],
  ["How do I know an answer isn't made up?", "Every answer carries numbered receipts that open the exact passage it was built from. And the Lab scores retrieval and groundedness on a test set generated from your own library."],
  ["Can it read JavaScript-heavy sites?", "It reads static HTML first and falls back to a rendered-page reader when the page needs JavaScript. If a site blocks bots, paste the text instead."],
  ["Can I organise what I digest?", "Yes. Star favourites, add your own tags, mark digests as read, write notes, and filter the library by topic, tag or read status. Listen to a digest, copy it, print it or export it as Markdown."],
  ["Where does my reading live?", "In your own PostgreSQL database. Nothing is public unless you flip a single article to shared."],
];

function Band({ reverse = false }: { reverse?: boolean }) {
  const row = (
    <div className="flex shrink-0 items-center gap-8 pr-8">
      {TICKER.map((t, i) => (
        <span key={t} className="flex items-center gap-8 whitespace-nowrap font-mono text-sm font-bold uppercase tracking-[0.18em]">
          {t} <span className="text-lg leading-none" style={{ color: ["#ffe14d", "#ffffff", "#ffb0d6", "#b9ffe6", "#bfeaff"][i % 5] }}>✱</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className="overflow-hidden border-y border-line py-3">
      <div className={`flex w-max ${reverse ? "animate-marquee-rev" : "animate-marquee"}`}>
        {row}
        {row}
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <div className="overflow-x-clip">
      {/* nav */}
      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-3 sm:px-8">
          <Logo />
          <nav className="ml-6 hidden items-center gap-6 text-sm font-semibold md:flex">
            <a href="#how" className="text-muted transition-colors hover:text-fg">How it works</a>
            <a href="#tools" className="text-muted transition-colors hover:text-fg">What&apos;s inside</a>
            <a href="#faq" className="text-muted transition-colors hover:text-fg">Questions</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Link href="/app" className="btn btn-primary btn-sm !h-9">
              Open the app <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* hero */}
      <section className="relative">
        <div className="halftone pointer-events-none absolute right-0 top-0 h-[34rem] w-[34rem] opacity-50 [mask-image:radial-gradient(circle_at_top_right,#000,transparent_65%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-12 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:pt-20">
          <div>
            <div className="label mb-6 flex items-center gap-2">
              <span className="inline-block h-2 w-2 rotate-45 rounded-[2px] bg-accent" /> A reading tool for people with too many tabs
            </div>
            <HeroTitle />
            <Reveal delay={0.9}>
              <p className="mt-8 max-w-lg text-lg leading-relaxed text-muted">
                Paste a link. WebDigest cuts the <Mark delay={1.6}>20-minute read</Mark> down to the 40 seconds that matter — then shows you, sentence by sentence, exactly what it threw away.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link href="/app" className="btn btn-primary !px-7 !py-4 !text-base">
                  Digest something <ArrowRight className="h-4 w-4" />
                </Link>
                <a href="#how" className="btn !px-6 !py-4 !text-base">
                  See how it works <ArrowDown className="h-4 w-4" />
                </a>
              </div>
              <div className="mt-8">
                <LiveTicker />
              </div>
            </Reveal>
          </div>
          <NoiseDemo />
        </div>
      </section>

      {/* crossed bands */}
      <div className="relative my-6 h-36 sm:h-40">
        <div className="absolute inset-x-[-5%] top-4 -rotate-[1.6deg] bg-[image:linear-gradient(90deg,var(--c-violet),var(--c-pink))] text-accent-fg">
          <Band />
        </div>
        <div className="absolute inset-x-[-5%] top-14 rotate-[1.2deg] bg-ink text-bg">
          <Band reverse />
        </div>
      </div>

      {/* how it works */}
      <section id="how" className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <Reveal>
          <div className="label mb-3">How it works</div>
          <h2 className="font-display max-w-3xl text-5xl font-semibold leading-[0.98] sm:text-7xl">
            Three moves. <Mark tall><em className="font-medium">No tutorial.</em></Mark>
          </h2>
        </Reveal>

        <div className="mt-16 grid gap-10 md:grid-cols-3">
          {[
            {
              n: "01",
              t: "Paste",
              d: "Any article, post or paper. Behind a JavaScript wall? It renders the page. Blocked? Paste the text.",
              v: (
                <div className="rounded-lg border border-line bg-bg px-3 py-2.5 font-mono text-xs">
                  <span className="text-muted">https://</span>blog.dev/why-we-rewrote-everything<span className="caret" />
                </div>
              ),
            },
            {
              n: "02",
              t: "Cut",
              d: "Noise gets struck out. What's left is a TL;DR, key points, takeaways and an explain-it-simply version.",
              v: (
                <div className="space-y-2">
                  {[88, 70, 94].map((w, i) => (
                    <div key={i} className="relative h-2.5 rounded-sm bg-ink/20" style={{ width: `${w}%` }}>
                      {i !== 1 ? <span className="absolute inset-y-0 left-0 w-full bg-accent/0" /> : <span className="absolute -inset-y-1 inset-x-0 bg-hl mix-blend-multiply" />}
                      {i !== 1 && <span className="absolute left-0 top-1/2 h-0.5 w-full bg-accent" />}
                    </div>
                  ))}
                </div>
              ),
            },
            {
              n: "03",
              t: "Interrogate",
              d: "Ask follow-ups across everything you've ever digested. Each answer links to the line it came from.",
              v: (
                <div className="flex items-center gap-2 rounded-lg border border-line bg-bg px-3 py-2.5 text-xs">
                  <span className="flex-1 font-medium">What were the risks?</span>
                  <span className="cite">1</span>
                  <span className="cite">3</span>
                </div>
              ),
            },
          ].map((s, i) => (
            <Reveal key={s.n} delay={i * 0.12} className="group relative">
              <div className="font-display text-[8rem] font-semibold leading-[0.8] text-transparent transition-all duration-500 group-hover:!text-hl" style={{ WebkitTextStroke: `1.5px ${RAINBOW[i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 2]}` }}>{s.n}</div>
              <div className="-mt-4 rounded-xl border border-line bg-surface p-6 transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:rotate-[-0.6deg]">
                <h3 className="font-display text-3xl font-semibold">{s.t}</h3>
                <p className="mb-5 mt-2 text-sm leading-relaxed text-muted">{s.d}</p>
                {s.v}
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* who it's for */}
      <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        <Reveal>
          <div className="label mb-3">Who it&apos;s for</div>
          <h2 className="font-display max-w-3xl text-4xl font-semibold leading-[1] sm:text-6xl">
            Anyone whose reading list is <Mark tall><em className="font-medium">longer than their day.</em></Mark>
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[
            { Icon: Briefcase, t: "Busy professionals", d: "Triage newsletters, reports and industry news in the gaps between meetings. Executive voice gives you the decision, not the backstory." },
            { Icon: GraduationCap, t: "Students", d: "Turn dense articles into key points plus a plain-English explanation, then quiz the source with follow-up questions." },
            { Icon: Microscope, t: "Researchers", d: "Build a searchable library, ask questions across every paper you've saved, and check each claim against the exact passage." },
          ].map(({ Icon, t, d }, i) => (
            <Reveal key={t} delay={i * 0.1} className="card card-hover p-7">
              <span className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: `color-mix(in srgb, ${RAINBOW[i + 1]} 16%, transparent)`, color: RAINBOW[i + 1] }}>
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="font-display text-2xl font-semibold">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* bento */}
      <section id="tools" className="border-y border-line bg-surface-2/60 py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <Reveal>
            <div className="label mb-3">What&apos;s inside</div>
            <h2 className="font-display max-w-3xl text-5xl font-semibold leading-[0.98] sm:text-7xl">
              Not just another <em className="text-accent">summariser.</em>
            </h2>
          </Reveal>

          <div className="mt-14 grid gap-6 md:grid-cols-6">
            <Reveal className="relative overflow-hidden rounded-xl border border-line bg-surface p-7 md:col-span-4">
              <div className="label mb-2 text-accent">Signal view</div>
              <h3 className="font-display text-4xl font-semibold leading-none">See exactly what was cut.</h3>
              <p className="mb-6 mt-3 max-w-md text-sm text-muted">Every point in your digest is traced back to the sentence it came from. Flip the original into signal view — the argument lights up, the filler fades or gets struck.</p>
              <MiniSignal />
            </Reveal>

            <Reveal delay={0.08} className="rounded-xl border border-line bg-night p-7 text-[#e8eefb] [--hl:#34e8c1] [--on-hl:#04241e] md:col-span-2">
              <div className="label mb-2 !text-[#5eead4]">Receipts</div>
              <h3 className="font-display text-3xl font-semibold leading-none">Answers with citations, not vibes.</h3>
              <div className="mt-6">
                <MiniChat />
              </div>
            </Reveal>

            <Reveal delay={0.04} className="relative overflow-hidden rounded-xl border border-line bg-hl p-7 text-on-hl md:col-span-2">
              <div className="label mb-2 !text-on-hl/70">The Brief</div>
              <h3 className="font-display text-3xl font-semibold leading-none">A front page for your week.</h3>
              <p className="mt-3 text-sm opacity-80">One cross-article briefing, grouped by theme. Catch up on seven days of reading in a minute.</p>
              <div className="font-display pointer-events-none absolute -bottom-6 -right-2 text-[7rem] font-semibold italic leading-none opacity-15">№1</div>
            </Reveal>

            <Reveal delay={0.12} className="rounded-xl border border-line bg-surface p-7 md:col-span-2">
              <div className="label mb-2 text-accent">The Lab</div>
              <h3 className="font-display mb-5 text-3xl font-semibold leading-none">Measured, not assumed.</h3>
              <MiniLab />
            </Reveal>

            <Reveal delay={0.2} className="rounded-xl border border-dashed border-line bg-bg p-7 md:col-span-2">
              <div className="label mb-2">Offline first</div>
              <h3 className="font-display text-3xl font-semibold leading-none">No key? No problem.</h3>
              <p className="mt-3 text-sm text-muted">TextRank, BM25 and extractive answers run right inside the server. Plug Gemini in later for prose that flows.</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["TextRank", "BM25", "TF-IDF", "RRF"].map((t, i) => (
                  <span key={t} className={`chip ${["chip-accent", "chip-pink", "chip-orange", "chip-sky"][i]}`}>{t}</span>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* faq */}
      <section id="faq" className="mx-auto grid max-w-6xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[0.8fr_1.4fr]">
        <Reveal>
          <div className="label mb-3">Questions</div>
          <h2 className="font-display text-5xl font-semibold leading-[0.98] sm:text-6xl">
            Fair <Mark tall><em className="font-medium">questions.</em></Mark>
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <Faq items={FAQ} />
        </Reveal>
      </section>

      {/* closing */}
      <section className="px-5 pb-16 sm:px-8">
        <Reveal className="relative mx-auto max-w-6xl overflow-hidden rounded-xl border border-line bg-night px-6 py-20 text-center text-[#e8eefb] [--hl:#34e8c1] [--on-hl:#04241e] sm:py-28">
          <div className="halftone pointer-events-none absolute inset-0 opacity-20" />
          <h2 className="font-display relative text-[clamp(2.6rem,8vw,6.5rem)] font-semibold leading-[0.92]">
            Stop skimming.
            <br />
            <span className="mark on !text-[#04241e]"><em className="font-medium">Start knowing.</em></span>
          </h2>
          <Link href="/app" className="btn btn-primary relative mt-10 !border-bg !bg-accent !px-8 !py-4 !text-base !shadow-[3px_3px_0_var(--bg)]">
            Digest your first link <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
        <footer className="mx-auto mt-10 flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <Logo />
          <p className="label !text-[10px]">Set in Fraunces, Bricolage Grotesque &amp; JetBrains Mono · printed on recycled pixels</p>
        </footer>
      </section>
    </div>
  );
}
