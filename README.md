# ApexDocs AI — Enterprise Knowledge Base & RAG Support Portal

![Next.js 15](https://img.shields.io/badge/Next.js-15.5-black?logo=next.js)
![React 19](https://img.shields.io/badge/React-19.1-149eca?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5_Strict-3178c6?logo=typescript)
![Sanity CMS](https://img.shields.io/badge/Sanity-v4_Embedded-f03e2f?logo=sanity)
![Supabase pgvector](https://img.shields.io/badge/Supabase-pgvector-3ecf8e?logo=supabase)
![Vercel AI SDK](https://img.shields.io/badge/Vercel_AI_SDK-v7-000000)
[![License: MIT](https://img.shields.io/badge/License-MIT-green)](LICENSE)

An enterprise technical documentation portal and conversational **Retrieval-Augmented Generation (RAG)** support engine built with the modern **US Industry Tech Stack** (Next.js 15 App Router, TypeScript strict mode, Sanity Schema-as-Code, Supabase `pgvector`, and Vercel AI SDK streaming).

Designed as a production-ready **Software Engineering & S2 Information Technology** portfolio flagship demonstrating full-stack type safety, event-driven vector indexing, Hybrid Search fusion, and deterministic `< 0.70` anti-hallucination guardrails.

---

## Architecture Overview

```mermaid
flowchart LR
    subgraph CMS["1. Headless CMS & Ingestion Pipeline"]
        STUDIO["Sanity Studio (/studio)<br/>Schema-as-Code TS"] -->|Publish Webhook POST| WH["/api/webhooks/sanity<br/>HMAC + Zod Validation"]
        WH --> CHUNK["Token Chunker<br/>500-800 tokens + 100 overlap"]
        CHUNK --> EMBED["embedMany()<br/>1536-dim Embeddings"]
        EMBED --> PG[("Supabase PostgreSQL<br/>pgvector HNSW + tsvector GIN")]
        WH -->|revalidateTag + revalidatePath| ISR["Next.js 15 ISR Cache"]
    end

    subgraph RAG["2. Guarded Streaming RAG Flow"]
        USER["User Query (AIChatDrawer)"] --> API["POST /api/chat"]
        API --> SEARCH["Hybrid Search (75% Cosine + 25% Keyword)"]
        PG <--> SEARCH
        SEARCH --> GATE{"Top Score >= 0.70?"}
        GATE -->|No| REFUSE["Guardrail Refusal + Escalation"]
        GATE -->|Yes| STREAM["Vercel AI SDK streamText()<br/>UIMessage + Citation Cards"]
    end
```

---

## Screenshots

### 1. Enterprise Knowledge Base Homepage
![Homepage](screenshots/01-homepage.png)

### 2. 3-Column Technical Documentation Reader
![3-Column Docs Reader](screenshots/02-docs-3column.png)

### 3. Streaming AI Assistant with Inline Citations
![AI Assistant Citations](screenshots/03-ai-assistant-citations.png)

### 4. Interactive Hybrid Search & RAG Playground
![RAG Playground](screenshots/04-rag-playground.png)

---

## Core Engineering Highlights

- **3-Column Editorial Docs Reader (`/docs/[slug]`):** Collapsible category sidebar, syntax-highlighted Markdown/Portable Text renderer with one-click copy code buttons, author attribution, and live scroll-spy Table of Contents.
- **Event-Driven Vector Sync (`/api/webhooks/sanity`):** Timing-safe webhook authentication (`crypto.timingSafeEqual`), structural Markdown/Portable Text chunking (`500–800` tokens, `100`-token overlap), batch embeddings via `embedMany()`, PostgreSQL upsert, and On-Demand ISR cache revalidation (`revalidateTag('docs')`).
- **Hybrid Search (`supabase/schema.sql` & `src/lib/rag/retriever.ts`):** Fuses `75%` dense cosine similarity (`vector(1536)`) with `25%` PostgreSQL `tsvector` keyword ranking so conceptual queries and exact error symbols both rank accurately.
- **Anti-Hallucination Guardrail (`< 0.70`):** Requests scoring below `0.70` bypass open-ended LLM generation, display an explicit guardrail notice, and steer users toward verified topics or human support.
- **Interactive RAG Playground (`/architecture`):** Live retrieval diagnostic inspector revealing semantic similarity, keyword score, latency (`ms`), and guardrail decisions for any query.
- **Zero-Config Local Hybrid Mode:** Works immediately out of the box across **12 seeded architectural guides** and **8 FAQ snippets** without requiring cloud keys; seamlessly upgrades to live Sanity Studio + Supabase `pgvector` + Gemini/OpenAI once `.env.local` is populated.

---

## Tech Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Framework** | Next.js 15 (App Router) & React 19 | RSC pages, On-Demand ISR, Streaming Route Handlers |
| **Language** | TypeScript 5 (`strict: true`) | End-to-end static safety from CMS schemas to AI streams |
| **Headless CMS** | Sanity CMS v4 + `@portabletext/react` | Embedded Studio (`/studio`), Schema-as-Code, GROQ queries |
| **UI System** | Tailwind CSS v4 + Shadcn UI (`@base-ui/react`) | Accessible components, Dark/Light mode, `Cmd+K` search |
| **Vector Store** | Supabase PostgreSQL + `pgvector` | HNSW cosine index + GIN `tsvector` hybrid RPC |
| **AI & Streaming** | Vercel AI SDK (`ai` v7, `@ai-sdk/react`, Gemini/OpenAI) | Typed `UIMessage` streams with persistent `data-citations` |
| **Testing & CI** | Vitest + Playwright + GitHub Actions | Automated unit, typecheck, lint, build, and E2E pipeline |

---

## Project Structure

```text
ai-knowledge-base/
├── .github/workflows/ci.yml      # GitHub Actions: tsc, lint, Vitest, build, Playwright E2E
├── supabase/schema.sql           # pgvector extension, doc_chunks table & match_doc_chunks RPC
├── src/
│   ├── app/
│   │   ├── (docs)/docs/          # 3-column Documentation Portal & ISR article routes
│   │   ├── architecture/         # Interactive Hybrid Search & Guardrail Playground
│   │   ├── studio/[[...tool]]/   # Embedded Sanity Studio & Webhook Simulator
│   │   └── api/
│   │       ├── chat/             # Streaming RAG endpoint (Vercel AI SDK UIMessageStream)
│   │       ├── rag/inspect/      # Retrieval telemetry diagnostics API
│   │       ├── search/           # Cmd+K instant search API
│   │       └── webhooks/sanity/  # Ingestion, chunking, pgvector upsert & ISR revalidation
│   ├── components/               # Navbar, AppShell, DocRenderer, AIChatDrawer, CommandSearch
│   ├── lib/
│   │   ├── content/              # Unified repository + 12 rich technical seed articles
│   │   ├── rag/                  # Chunker (500-800 tokens), Embeddings, Hybrid Retriever
│   │   ├── sanity/               # Sanity client & GROQ queries
│   │   └── supabase/             # Supabase admin vector store operations
│   └── sanity/                   # Schema-as-Code (docArticle, category, author, faqSnippet)
└── tests/
    ├── unit/                     # Vitest chunking & guardrail tests
    └── e2e/                      # Playwright full browser verification suite
```

---

## Getting Started Locally

### 1. Install Dependencies & Run Immediately (Zero-Config Mode)

```bash
npm install
npm run dev
```

Open **`http://localhost:3000`** to explore the Documentation Reader, **`Cmd+K`** Instant Search, **`Cmd+I`** RAG Assistant Drawer, **`/architecture`** RAG Playground, and **`/studio`** CMS Schema Inspector.

### 2. Optional: Enable Live Sanity CMS, Supabase & LLM Keys

Copy `.env.example` to `.env.local` and supply your credentials:

```bash
cp .env.example .env.local
```

Run `supabase/schema.sql` inside your Supabase SQL Editor to create the `doc_chunks` table and `match_doc_chunks` Hybrid Search RPC function.

### 3. Verification Suite

```bash
npm run typecheck    # Strict TypeScript validation
npm run lint         # ESLint Next.js & React checks
npm run test:unit    # Vitest chunking & < 0.70 guardrail tests
npm run build        # Production Next.js build
npm run test:e2e     # Playwright Chromium End-to-End tests
```

---

## Environment Variables (`.env.example`)

When omitted, the application runs cleanly in **Zero-Config Hybrid Demo Mode**. Populate `.env.local` to enable live external services:

| Variable | Default / Example | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | *(empty)* | Sanity project ID from `sanity.io/manage` |
| `NEXT_PUBLIC_SANITY_DATASET` | `production` | Sanity dataset name |
| `NEXT_PUBLIC_SANITY_API_VERSION` | `2025-10-01` | Sanity API version date |
| `SANITY_API_READ_TOKEN` | *(empty)* | Read token for authenticated Sanity GROQ queries |
| `SANITY_WEBHOOK_SECRET` | *(empty)* | HMAC secret for validating `/api/webhooks/sanity` requests |
| `NEXT_PUBLIC_SUPABASE_URL` | *(empty)* | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | *(empty)* | Supabase service role key for vector upsert & RPC |
| `GOOGLE_GENERATIVE_AI_API_KEY` | *(empty)* | Google Gemini API key (provide at least one AI provider) |
| `OPENAI_API_KEY` | *(empty)* | OpenAI API key (alternative AI provider) |

---

## License

Released under the [MIT License](LICENSE) © 2026 Dedy Saputra.

---

## Author

**Dedy Saputra** — Master of Information Technology (S2 TI) & Software Engineer
GitHub: [@dedyputra2024](https://github.com/dedyputra2024)
