import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export type Summary = {
  tldr: string;
  bullets: string[];
  takeaways: string[];
  eli5: string;
  questions: string[];
  length: "brief" | "standard" | "detailed";
  style: "executive" | "student" | "simple";
};

export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  url: text("url"),
  domain: text("domain"),
  title: text("title").notNull(),
  author: text("author"),
  image: text("image"),
  publishedAt: text("published_at"),
  excerpt: text("excerpt").notNull().default(""),
  content: text("content").notNull(),
  wordCount: integer("word_count").notNull().default(0),
  summaryWords: integer("summary_words").notNull().default(0),
  extraction: text("extraction").notNull().default("html"), // html | reader | paste | sample
  engine: text("engine").notNull().default("local"), // gemini | local
  summary: jsonb("summary").$type<Summary>().notNull(),
  keywords: jsonb("keywords").$type<string[]>().notNull().default([]),
  category: text("category").notNull().default("General"),
  sentiment: text("sentiment").notNull().default("neutral"),
  sentimentScore: real("sentiment_score").notNull().default(0),
  favorite: boolean("favorite").notNull().default(false),
  shared: boolean("shared").notNull().default(false),
  notes: text("notes").notNull().default(""),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const chunks = pgTable(
  "chunks",
  {
    id: serial("id").primaryKey(),
    documentId: integer("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    idx: integer("idx").notNull(),
    text: text("text").notNull(),
    wordCount: integer("word_count").notNull().default(0),
  },
  (t) => [index("chunks_doc_idx").on(t.documentId)],
);

export type Citation = {
  n: number;
  chunkId: number;
  documentId: number;
  title: string;
  text: string;
  score: number;
};

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").references(() => documents.id, {
    onDelete: "cascade",
  }),
  role: text("role").notNull(), // user | assistant
  content: text("content").notNull(),
  citations: jsonb("citations").$type<Citation[]>().notNull().default([]),
  engine: text("engine").notNull().default("local"),
  latencyMs: integer("latency_ms").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type EvalMetrics = {
  retrievers: Record<
    string,
    { hit1: number; hit3: number; hit5: number; mrr: number; p50: number; p95: number }
  >;
  groundedness: number;
  citationPrecision: number;
  answerRate: number;
  avgLatency: number;
};

export type EvalCase = {
  query: string;
  docTitle: string;
  goldChunkId: number;
  rank: Record<string, number | null>;
  grounded: number;
  answer: string;
  latencyMs: number;
};

export const evalRuns = pgTable("eval_runs", {
  id: serial("id").primaryKey(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  queryMode: text("query_mode").notNull(), // llm | synthetic
  answerEngine: text("answer_engine").notNull(),
  caseCount: integer("case_count").notNull(),
  chunkCount: integer("chunk_count").notNull(),
  metrics: jsonb("metrics").$type<EvalMetrics>().notNull(),
  cases: jsonb("cases").$type<EvalCase[]>().notNull(),
});
