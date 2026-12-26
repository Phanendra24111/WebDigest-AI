"use client";

import { LayoutGrid, List, Search, Star, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import DocCard, { CAT_COLORS, CAT_EMOJI, ago, type DocLite } from "./DocCard";
import { PageHead } from "./ui";

type Status = "all" | "unread" | "read";

export default function LibraryView({ docs }: { docs: DocLite[] }) {
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [tag, setTag] = useState<string | null>(null);
  const [fav, setFav] = useState(false);
  const [status, setStatus] = useState<Status>(params.get("view") === "unread" ? "unread" : "all");
  const [sort, setSort] = useState("new");
  const [layout, setLayout] = useState<"grid" | "list">("grid");

  const cats = useMemo(() => ["All", ...Array.from(new Set(docs.map((d) => d.category)))], [docs]);
  const tags = useMemo(() => {
    const m = new Map<string, number>();
    docs.forEach((d) => (d.tags ?? []).forEach((t) => m.set(t, (m.get(t) ?? 0) + 1)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [docs]);
  const unread = docs.filter((d) => !d.isRead).length;

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    let out = docs.filter(
      (d) =>
        (cat === "All" || d.category === cat) &&
        (!tag || (d.tags ?? []).includes(tag)) &&
        (!fav || d.favorite) &&
        (status === "all" || (status === "read" ? d.isRead : !d.isRead)) &&
        (!t ||
          d.title.toLowerCase().includes(t) ||
          d.excerpt.toLowerCase().includes(t) ||
          (d.domain ?? "").toLowerCase().includes(t) ||
          (d.tags ?? []).some((x) => x.includes(t)) ||
          d.keywords.some((k) => k.toLowerCase().includes(t))),
    );
    if (sort === "long") out = [...out].sort((a, b) => b.wordCount - a.wordCount);
    if (sort === "short") out = [...out].sort((a, b) => a.wordCount - b.wordCount);
    return out;
  }, [docs, q, cat, tag, fav, status, sort]);

  const filtered = q || cat !== "All" || tag || fav || status !== "all";
  const reset = () => {
    setQ("");
    setCat("All");
    setTag(null);
    setFav(false);
    setStatus("all");
  };

  return (
    <div className="space-y-7">
      <PageHead
        eyebrow={`${docs.length} digest${docs.length === 1 ? "" : "s"} on file · ${unread} unread`}
        title="Your"
        accent="library"
        desc="Everything you've digested, in one place. Search, filter by topic or tag, and keep track of what you've finished reading."
      >
        <Link href="/app" className="btn btn-primary">
          + Digest something new
        </Link>
      </PageHead>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="input !py-3 !pl-11" placeholder="Search titles, topics, tags, keywords…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="inline-flex rounded-xl border border-line bg-surface-2 p-0.5">
          {(
            [
              ["all", `All ${docs.length}`],
              ["unread", `Unread ${unread}`],
              ["read", `Read ${docs.length - unread}`],
            ] as [Status, string][]
          ).map(([v, l]) => (
            <button key={v} onClick={() => setStatus(v)} className={`tab !px-3 !py-1.5 ${status === v ? "!bg-surface !text-fg shadow-card" : ""}`}>
              {l}
            </button>
          ))}
        </div>
        <button className={`btn ${fav ? "!border-accent !bg-accent-soft !text-accent" : ""}`} onClick={() => setFav(!fav)}>
          <Star className={`h-4 w-4 ${fav ? "fill-accent text-accent" : ""}`} /> Starred
        </button>
        <select className="input !w-auto !py-2.5" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="new">Newest first</option>
          <option value="long">Longest first</option>
          <option value="short">Shortest first</option>
        </select>
        <div className="inline-flex rounded-xl border border-line bg-surface-2 p-0.5">
          <button aria-label="Grid view" onClick={() => setLayout("grid")} className={`tab !px-2.5 !py-1.5 ${layout === "grid" ? "!bg-surface !text-fg shadow-card" : ""}`}>
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button aria-label="List view" onClick={() => setLayout("list")} className={`tab !px-2.5 !py-1.5 ${layout === "list" ? "!bg-surface !text-fg shadow-card" : ""}`}>
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {cats.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            style={cat === c ? { background: c === "All" ? "var(--ink)" : CAT_COLORS[c] ?? CAT_COLORS.General } : undefined}
            className={`rounded-full border px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider transition-all hover:-translate-y-0.5 ${
              cat === c ? "border-transparent text-white shadow-card" : "border-line bg-surface text-muted hover:text-fg"
            }`}
          >
            {c !== "All" && <span className="mr-1" aria-hidden>{CAT_EMOJI[c] ?? CAT_EMOJI.General}</span>}
            {c}
          </button>
        ))}
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="label mr-1">Tags</span>
          {tags.map(([t, n]) => (
            <button
              key={t}
              onClick={() => setTag(tag === t ? null : t)}
              className={`chip cursor-pointer !normal-case transition-colors ${tag === t ? "!bg-accent !text-accent-fg" : "hover:!bg-accent-soft hover:!text-accent"}`}
            >
              #{t} <span className="opacity-60">{n}</span>
            </button>
          ))}
        </div>
      )}

      {filtered && (
        <div className="flex items-center gap-3 text-sm text-muted">
          Showing <b className="text-fg">{list.length}</b> of {docs.length}
          <button onClick={reset} className="inline-flex items-center gap-1 font-semibold text-accent hover:underline">
            <X className="h-3.5 w-3.5" /> clear filters
          </button>
        </div>
      )}

      {list.length ? (
        layout === "grid" ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((d, i) => (
              <DocCard key={d.id} d={d} index={i} />
            ))}
          </div>
        ) : (
          <div className="card divide-y divide-border overflow-hidden">
            {list.map((d) => (
              <Link key={d.id} href={`/app/doc/${d.id}`} className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface-2">
                <span className={`h-2 w-2 shrink-0 rounded-full ${d.isRead ? "bg-ok/50" : "bg-accent"}`} title={d.isRead ? "Read" : "Unread"} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold group-hover:text-accent">{d.title}</div>
                  <div className="truncate font-mono text-[11px] text-muted">
                    {d.domain} · {Math.max(1, Math.round(d.wordCount / 230))} min · {ago(d.createdAt)}
                  </div>
                </div>
                {(d.tags ?? []).slice(0, 2).map((t) => (
                  <span key={t} className="chip chip-accent hidden !normal-case sm:inline-flex">#{t}</span>
                ))}
                <span className="label hidden !text-[10px] md:block" style={{ color: CAT_COLORS[d.category] ?? CAT_COLORS.General }}>
                  ■ {d.category}
                </span>
                {d.favorite && <Star className="h-4 w-4 fill-accent text-accent" />}
              </Link>
            ))}
          </div>
        )
      ) : (
        <div className="card px-6 py-20 text-center">
          <h3 className="font-display text-3xl font-semibold">{docs.length ? "Nothing matches that." : "Nothing filed yet."}</h3>
          <p className="mt-2 text-sm text-muted">{docs.length ? "Try a different search or clear a filter." : "Digest your first article to start your library."}</p>
          {docs.length > 0 ? (
            <button onClick={reset} className="btn mt-5">Clear filters</button>
          ) : (
            <Link href="/app" className="btn btn-primary mt-5">Digest your first link</Link>
          )}
        </div>
      )}
    </div>
  );
}
