export type Sample = {
  id: string;
  title: string;
  source: string;
  author: string;
  blurb: string;
  text: string;
};

export const SAMPLES: Sample[] = [
  {
    id: "rag-production",
    title: "Why Retrieval-Augmented Generation Became the Default Architecture for Enterprise AI",
    source: "Sample · AI Engineering Weekly",
    author: "Priya Raman",
    blurb: "How RAG grounds language models in company data.",
    text: `Retrieval-augmented generation, usually shortened to RAG, has quietly become the default architecture for enterprise AI products. The idea is simple: instead of asking a large language model to answer from memory, the system first searches a private knowledge base and hands the most relevant passages to the model along with the question. The model then writes an answer that is grounded in those passages.

The main reason companies adopt RAG is hallucination. Language models produce fluent text even when they do not know the answer, and in regulated industries such as banking and healthcare a confident wrong answer is worse than no answer at all. By forcing the model to cite the passages it used, teams can trace every claim back to a source document and let users verify it with one click.

A second driver is freshness. Fine-tuning a model on company data is expensive and the knowledge is frozen the moment training ends. A retrieval index can be updated in minutes. When a policy document changes on Monday, the assistant can quote the new policy on Tuesday without any retraining. Teams also like that access control can be enforced at retrieval time, so an employee only receives passages they are allowed to see.

Most production systems follow the same pipeline. Documents are cleaned and split into chunks of roughly one hundred to three hundred words, often with a small overlap so that sentences are not cut in half. Each chunk is indexed twice: once with a keyword algorithm such as BM25 and once as a dense embedding vector. At query time both indexes return candidates, and the results are merged with a technique called reciprocal rank fusion. This hybrid approach consistently beats either method alone, because keyword search handles exact names and error codes while embeddings handle paraphrases.

Chunking turns out to be the most underrated decision. Chunks that are too small lose context, and chunks that are too large dilute the relevant sentence with noise, which lowers retrieval precision and wastes the context window. Many teams now evaluate chunk size the same way they evaluate any model parameter, by measuring hit rate at five and mean reciprocal rank on a labelled set of questions.

Evaluation is where mature teams separate themselves from demos. A serious RAG evaluation measures retrieval and generation separately. Retrieval is scored with hit rate and mean reciprocal rank, while generation is scored for groundedness, meaning the fraction of answer statements that are supported by the cited passages. Without these numbers, a team cannot tell whether a change to the prompt or the chunker actually helped.

The remaining challenges are real. Multi-hop questions that need facts from several documents still trip up simple retrievers, and tables and scanned PDFs are difficult to chunk well. Still, most analysts expect RAG to remain the backbone of enterprise assistants for years, with agents and tool use layered on top rather than replacing it.`,
  },
  {
    id: "remote-work",
    title: "The Four-Day Work Week Is Moving From Experiment to Policy",
    source: "Sample · Business Review",
    author: "Daniel Okafor",
    blurb: "What the latest pilots reveal about productivity and retention.",
    text: `After years of pilots, the four-day work week is moving from a headline-grabbing experiment to an ordinary company policy. A coordinated trial across sixty-one companies reported that revenue stayed roughly flat while employee burnout fell sharply, and more than ninety percent of participating firms chose to keep the shorter schedule once the trial ended.

The economic argument rests on focus. Employees in the pilots reported fewer unnecessary meetings and less context switching, because everyone knew there was less time to waste. Managers described a cultural shift in which status updates moved from live calls to short written notes. Several firms discovered that a large share of the old five-day schedule had been consumed by coordination rather than real work.

Retention is the second benefit. Companies that adopted the shorter week saw resignations drop by more than a third, and recruiters say job postings that mention a four-day schedule receive significantly more applicants. In a tight labour market for engineers and designers, that advantage is worth real money, since replacing a skilled employee can cost half of their annual salary.

Not every industry can follow. Hospitals, retail stores and manufacturing lines must be staffed across the whole week, and for them a shorter week usually means hiring more people or staggering shifts. Critics also warn that in some firms the model simply compresses forty hours into four longer days, which does little for wellbeing and can increase fatigue. The most successful pilots reduced actual hours to thirty-two without reducing pay.

Governments are paying attention. Several countries have launched national trials, and a handful of regional authorities already run a four-day week for public employees. Economists remain cautious, noting that early adopters tend to be knowledge-work companies that were already productive and well managed, so the results may not generalise to every sector.

The practical advice from firms that made the switch is consistent. Start with a time-limited trial, measure output rather than hours, cut meetings before cutting days, and communicate clearly with customers about availability. Leaders who treat the change as a redesign of work, instead of a perk, report the best outcomes.`,
  },
  {
    id: "sleep-science",
    title: "What New Research Says About Sleep, Memory and Learning",
    source: "Sample · Science Digest",
    author: "Dr. Helena Voss",
    blurb: "Why a good night's sleep may beat an extra hour of studying.",
    text: `New research is strengthening the case that sleep is not downtime for the brain but an active period of learning. In a study of two hundred university students, those who slept at least seven hours after studying recalled about forty percent more material the next day than students who stayed up late to review it again.

Scientists believe the effect comes from memory consolidation. During deep sleep, the hippocampus replays the events of the day and gradually transfers them to the cortex, where they are stored as long-term memories. Brain recordings show bursts of activity called sleep spindles that become more frequent after intensive learning, and the number of spindles predicts how well a person remembers the material.

Rapid eye movement sleep seems to play a different role. It appears to help the brain connect new information with what it already knows, which may explain why people sometimes wake up with a solution to a problem they could not solve the night before. In one experiment, volunteers who were allowed a full night of sleep were almost three times more likely to discover a hidden rule in a puzzle than those who stayed awake.

The findings have practical consequences for students and professionals. Researchers recommend studying in several shorter sessions spread over days, rather than a single late-night cram, and going to bed on a regular schedule. Even a twenty-minute nap after learning can produce a measurable improvement in recall, though a nap cannot fully replace a poor night.

There are caveats. Most studies are small and conducted on healthy young adults, so the results may differ for children, older people or those with sleep disorders. Caffeine, alcohol and bright screens in the evening all reduce deep sleep and may blunt the benefits. Researchers also stress that correlation is not causation, and that large long-term trials are still needed.

For now the advice is simple and inexpensive. Protect seven to nine hours of sleep, avoid late caffeine, and treat rest as part of the study plan instead of a competitor to it.`,
  },
];
