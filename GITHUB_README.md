# WebDigest AI

### Digest the web. Keep the ideas. Ask better questions.

WebDigest AI turns long articles into structured, searchable notes. Paste a URL or text, save the digest to a personal research library, then ask questions and inspect the source passages behind the answer.

**Project type:** Full-stack AI research app · **Status:** Portfolio project

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-App_Router-black)](https://nextjs.org/)
[![Python](https://img.shields.io/badge/Python-3.10%2B-blue)](https://www.python.org/)

<!-- PRODUCT SCREENSHOTS
Save screenshots under docs/images/ and replace the placeholder below.
Suggested files: dashboard.png, digest-view.png, cited-answer.png, evaluation.png.
![WebDigest AI dashboard](docs/images/dashboard.png)
-->

> **Product preview:** Screenshots and the walkthrough video will be added here.
> See the comments in this file for exact image paths and embed syntax.

## Why I built it

Reading long articles takes time, but a short summary alone can hide where a claim came from. WebDigest AI combines quick summaries with a searchable source library and cited answers, so readers can move from **skim** to **verify** to **explore** in one place.

## Product workflow

```mermaid
flowchart LR
    A[Paste URL, text, or choose sample] --> B[Extract readable article]
    B --> C[Generate structured digest]
    C --> D[Save article and chunks]
    D --> E[Browse library and insights]
    D --> F[Ask a question]
    F --> G[Retrieve relevant passages]
    G --> H[Answer with citations]
```

### 1. Ingest an article

The reader can submit a URL, paste text, or choose one of the built-in samples. URL input is validated before extraction. The Python service uses Beautiful Soup 4 to clean article content and metadata. If the structural extraction finds too little useful content, LangChain `WebBaseLoader` is tried as a fallback. If the Python service is unavailable, the Next.js side has its own Cheerio extraction path and reader fallback.

### 2. Create a digest

The app creates a TL;DR, key points, takeaways, ELI5 explanation, and suggested follow-up questions. Readers can choose brief, standard, or detailed output and an executive, student, or simple writing style.

- With the Python service and a Gemini key configured, LangChain calls Google Gemini for structured summaries.
- If Gemini is unavailable, the TypeScript NLP engine uses TextRank to select representative source sentences.
- The result is saved alongside the article, category, keywords, sentiment, and extraction method.

### 3. Store searchable passages

Article text is split at sentence boundaries into chunks of about 110 words, with a small sentence overlap to preserve nearby context. PostgreSQL stores each article and its chunks, so the app can retrieve source material later instead of asking a model to answer from an article summary alone.

### 4. Retrieve and answer

```mermaid
sequenceDiagram
    actor Reader
    participant UI as Next.js UI
    participant API as Chat API
    participant Search as BM25 + TF-IDF
    participant AI as LangChain + Gemini / local QA
    participant DB as PostgreSQL

    Reader->>UI: Ask a question
    UI->>API: Send question and optional article scope
    API->>DB: Load saved chunks and chat history
    API->>Search: Rank chunks with BM25 and TF-IDF
    Search-->>API: Return fused top passages
    API->>AI: Send question with numbered passages
    AI-->>API: Return answer and passage references
    API->>DB: Save user and assistant messages
    API-->>UI: Return answer with clickable citations
```

The app runs two lexical retrieval methods over saved chunks:

1. **BM25** ranks passages using query term frequency and passage length normalization.
2. **TF-IDF cosine similarity** compares the query's weighted terms with each passage vector.
3. **Reciprocal Rank Fusion (RRF)** combines the ranked lists so passages that perform well across both methods rise together.

The top passages are numbered and sent to Gemini through LangChain when available. The prompt asks the model to use those passages and cite its claims. Without Gemini, the local answerer selects sentences from the retrieved passages and attaches their passage numbers. Retrieval stays the same in both modes; the generation step changes.

## Features

- URL, pasted-text, and sample-article digestion
- Multiple summary lengths and writing styles
- Gemini generation with local TextRank and extractive fallbacks
- Article-scoped and library-wide question answering with citations
- BM25, TF-IDF, and hybrid retrieval modes
- Library organization with tags, favorites, notes, categories, and read status
- Cross-article daily brief
- Markdown export and shareable digest pages
- Flashcard-style active recall
- Reading insights, streaks, goals, and achievements
- Evaluation dashboard for retrieval and answer-grounding measurements

## Architecture

```mermaid
flowchart TB
    subgraph Client[Browser]
        UI[Next.js pages and React components]
    end
    subgraph Web[Next.js application]
        Routes[API routes]
        Digest[Digest orchestration]
        Retrieve[BM25 + TF-IDF + RRF]
        Local[TextRank + extractive QA]
    end
    subgraph Python[Optional Python AI service]
        Extract[Beautiful Soup 4]
        Loader[LangChain WebBaseLoader fallback]
        Chain[LangChain prompts and Gemini integration]
    end
    DB[(PostgreSQL via Drizzle)]
    Gemini[Google Gemini API]

    UI <--> Routes
    Routes --> Digest
    Routes --> Retrieve
    Digest --> Extract
    Extract -. fallback .-> Loader
    Digest --> Chain
    Retrieve --> Chain
    Chain --> Gemini
    Retrieve --> Local
    Digest --> DB
    Routes --> DB
    DB --> Retrieve
```

### Main technologies

| Layer | Technologies | Role |
| --- | --- | --- |
| Web app | Next.js App Router, React, TypeScript | UI, server-rendered pages, and API routes |
| Styling | Tailwind CSS, Motion, Lucide | Layout, interaction, and icons |
| Python service | Python, FastAPI, LangChain | Extraction fallback and Gemini-backed generation |
| Extraction | Beautiful Soup 4, LangChain `WebBaseLoader`, Cheerio | Clean and extract article text |
| LLM | Google Gemini API | Structured summaries and passage-grounded answers |
| Retrieval | BM25, TF-IDF, Reciprocal Rank Fusion | Rank the saved article chunks for a question |
| Database | PostgreSQL, Drizzle ORM | Persist documents, chunks, chat, and evaluation runs |

The integration uses Gemini, not the older PaLM API. The model is configurable with `GEMINI_MODEL` (default: `gemini-4-hydrogen`).

## Engineering choices

### A local fallback makes the core flow usable without a model key

TextRank summaries and extractive answers are generated from the source text. This lets the app keep working without an external LLM request and provides a useful comparison point for model-generated responses.

### Hybrid retrieval combines two ranking signals

BM25 and TF-IDF are both lexical methods, but their scoring approaches differ. RRF combines their ranked results without requiring their raw scores to have the same scale. This project uses TF-IDF vectors; it does not currently use dense embedding vectors or a vector database.

### Citations keep answers inspectable

Retrieved passages are numbered before generation. The returned references map back to stored chunks, allowing the UI to show the source text and article behind an answer.

### PostgreSQL keeps reading state persistent

Documents, chunks, messages, and evaluation runs are stored as separate tables. Deleting a document also removes its chunks and associated document-scoped messages through database relationships.

## Evaluation approach

The evaluation screen reports:

- **Hit@1, Hit@3, Hit@5:** whether the known source chunk appears in the top results.
- **MRR:** how highly the known source chunk ranks, averaged across cases.
- **P50/P95 retrieval latency:** time taken by each retriever in the local run.
- **Groundedness:** lexical overlap between answer sentences and the cited passages.
- **Answer rate:** the fraction of evaluation cases that produce an answer.
- **Citation precision:** how often cited chunks match the gold chunk in the generated evaluation cases.

Cases are sampled from the current saved library. Questions are generated through keyword dropout or Gemini, depending on configuration. These metrics are useful for comparing changes on that library; they are not a general accuracy guarantee. This repository does not claim 90% accuracy, 1,000+ URL scale, or a 40% retrieval speed improvement without a reproducible benchmark supporting those numbers.

## How the implementation is organized

The application separates the main workflow into modules so each stage has a clear job:

1. **Route handlers** validate requests and connect the UI to server-side logic.
2. **Extraction** returns article metadata and readable text from a URL.
3. **Digest logic** chooses Gemini or local summarization, calculates article metadata, and persists the digest.
4. **Chunking and retrieval** prepare article passages and find relevant evidence for questions.
5. **Answer generation** uses retrieved passages as context, or returns extractive sentences in local mode.
6. **Evaluation and insights** report retrieval, grounding, and reading activity from persisted data.

## Repository structure

```text
ai_service/
  main.py                 FastAPI extraction, summary, and answer endpoints
  requirements.txt        Python service dependencies
src/
  app/                    Landing page, app screens, and API routes
  components/             Dashboard, digest, library, chat, and insight UI
  db/                     PostgreSQL connection and Drizzle schema
  lib/                    Extraction, summaries, retrieval, RAG, and evaluation
docs/
  images/                 Product screenshots and video thumbnail
  videos/                 Optional video assets kept in the repository
```

## Run locally

### Requirements

- Node.js 20.9 or newer
- Python 3.10 or newer
- PostgreSQL 14 or newer, or Docker Desktop

### 1. Install and configure

```bash
git clone <repository-url>
cd <repository-folder>
npm install
```

Copy `.env.example` to `.env.local`. In PowerShell:

```powershell
Copy-Item .env.example .env.local
```

### 2. Start PostgreSQL

With Docker Desktop running:

```bash
docker run -d --name webdigest-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=webdigest -p 5432:5432 -v webdigest-pgdata:/var/lib/postgresql/data postgres:16
```

If the container already exists, run `docker start webdigest-postgres`. Then create or update the database tables:

```bash
npm run db:push
```

### 3. Start the Python service

From the repository root, in PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r ai_service\requirements.txt
uvicorn main:app --app-dir ai_service --host 127.0.0.1 --port 8001
```

On macOS or Linux, activate the virtual environment with `source .venv/bin/activate` and install from `ai_service/requirements.txt`.

### 4. Start Next.js

Open another terminal in the repository root:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Gemini key

Add `GEMINI_API_KEY` to `.env.local` to enable Gemini-backed summaries and answers. The Python service loads `.env.local` when started from the repository root. Without the key, the app uses local summary and Q&A fallbacks. Never commit `.env.local` or expose the key in browser code.

## Configuration

| Variable | Purpose | Required? |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `PYTHON_AI_SERVICE_URL` | Python service URL, usually `http://127.0.0.1:8001` | Optional |
| `GEMINI_API_KEY` | Gemini API key | Optional |
| `GOOGLE_API_KEY` | Alternate key name accepted by the Gemini clients | Optional |
| `GEMINI_MODEL` | Model ID; defaults to `gemini-4-hydrogen` | Optional |

## API overview

| Endpoint | Methods | Purpose |
| --- | --- | --- |
| `/api/digest` | `POST` | Create a digest from a URL, pasted text, or sample |
| `/api/documents` | `GET` | List saved documents |
| `/api/documents/[id]` | `GET`, `PATCH`, `DELETE` | Read, update, resummarize, or delete a document |
| `/api/documents/[id]/export` | `GET` | Export a Markdown digest |
| `/api/chat` | `GET`, `POST`, `DELETE` | Read, ask, or clear chat history |
| `/api/brief` | `POST` | Create a cross-article briefing |
| `/api/eval` | `GET`, `POST` | List or create evaluation runs |
| `/api/health` | `GET` | Check PostgreSQL connectivity |

## Product media: where to add it

### Screenshots

Save clean, cropped screenshots in `docs/images/`. Good first images for a portfolio repository:

1. `docs/images/dashboard.png` — dashboard and digest form
2. `docs/images/digest-view.png` — summary, source, and signal view
3. `docs/images/cited-answer.png` — question and clickable citations
4. `docs/images/evaluation.png` — retrieval comparison and metrics

After adding an image, enable the matching Markdown line in the **Product preview** comments near the top. For example:

```markdown
![WebDigest AI dashboard](docs/images/dashboard.png)
```

### Video

The simplest option is to upload the walkthrough to YouTube or Loom and link it from this README. For a more visual link, save a thumbnail to `docs/images/demo-thumbnail.png` and link the image to the video:

```markdown
[![Watch the WebDigest AI walkthrough](docs/images/demo-thumbnail.png)](YOUR_VIDEO_URL)
```

The `docs/videos/` folder is available for a small downloadable MP4, but a video link plus thumbnail keeps the GitHub repository lighter.

## Before a public multi-user launch

This project is currently suitable for a local portfolio demo. The API routes do not yet authenticate users or apply rate limits, and `/api/reset` deletes all saved data. A public multi-user version needs authentication, per-user data separation, rate limiting, and protection for destructive actions.

## Resume-ready summary

- Built a Next.js and Python article digestion app using Beautiful Soup 4, LangChain `WebBaseLoader`, and Gemini-powered structured summaries.
- Implemented RAG-based Q&A with hybrid BM25 and TF-IDF retrieval, cited answers, and a local extractive fallback.
- Created a research library and evaluation dashboard reporting Hit@k, MRR, latency, groundedness, and citation precision.

## Author

**Tanala Phanendra**  
[tanalaphanendra@gmail.com](mailto:tanalaphanendra@gmail.com)

## License

This project is licensed under the [MIT License](LICENSE).
