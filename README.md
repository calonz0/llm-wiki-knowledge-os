# LLM Wiki Knowledge OS

**v0.1.0 — Local-first LLM Knowledge Operations Platform**

> Transform raw company documents into a structured, reviewable, versioned, and AI-ready knowledge base. Designed for knowledge-intensive teams who need to operate with local LLMs, no cloud APIs, and full control over their data.

---

## What This Is (and Is Not)

This is **not** a basic RAG chatbot.

This is a **Knowledge Operations Platform** where company knowledge goes through a complete lifecycle:

```
Raw Document
  → Extracted & Indexed Chunks
    → LLM-Generated Wiki Drafts
      → Human Review & Approval
        → Approved Knowledge Base
          → Knowledge Graph
            → Hybrid RAG Chat
              → Feedback & Corrections
                → Training Dataset Export
```

Every stage is visible, measurable, and auditable.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (React)                      │
│         Dashboard · Wiki · Chat · Graph · Lab           │
└──────────────────────┬──────────────────────────────────┘
                       │ HTTP /api/v1
┌──────────────────────▼──────────────────────────────────┐
│                  Backend (Node.js)                       │
│  Documents · Wiki · RAG · Chat · Training · Graph        │
├──────────────┬────────────┬───────────────┬─────────────┤
│  PostgreSQL  │   Qdrant   │     Redis     │   Ollama    │
│  (metadata) │  (vectors)  │ (job queue)   │ (local LLM) │
└──────────────┴────────────┴───────────────┴─────────────┘
```

- **Frontend** never calls Ollama, Qdrant, Redis, or PostgreSQL directly.
- All AI logic lives in the backend.
- All data stays local — no cloud APIs.

---

## Target Hardware

- NVIDIA RTX/GTX 5070 (16 GB VRAM) or similar
- Modern CPU (Ryzen or Intel)
- 32+ GB RAM recommended
- 100+ GB storage for documents and datasets

---

## Quick Start

### Prerequisites

- Node.js 20+
- Docker + Docker Compose
- [Ollama](https://ollama.com) (running on host)

### 1. Clone and install

```bash
git clone <repo-url> llm-wiki-knowledge-os
cd llm-wiki-knowledge-os
npm install
```

### 2. Configure environment

```bash
cp apps/backend/.env.example apps/backend/.env
# Edit apps/backend/.env if needed
```

### 3. Start Docker services (PostgreSQL, Qdrant, Redis)

```bash
docker-compose up -d
```

### 4. Verify Ollama is running

```bash
ollama serve  # if not already running as a service
```

### 5. Pull required local models

```bash
ollama pull nomic-embed-text
ollama pull qwen2.5:7b-instruct-q4_K_M
```

### 6. Run database migrations

```bash
npm run migrate
```

### 7. Start backend

```bash
npm run dev:backend
# Starts on http://localhost:3001
```

### 8. Start frontend

```bash
npm run dev:frontend
# Opens at http://localhost:5173
```

---

## Core Workflows

### Upload a document

1. Go to **Documents** page
2. Drag and drop a PDF, DOCX, XLSX, or TXT file
3. The document is automatically parsed, chunked, embedded and indexed

### Generate Wiki entries

1. Wait for document status to reach `indexed`
2. Click the book icon (Generate Wiki Entries) on any indexed document
3. The local LLM reads chunks and generates structured knowledge entries
4. Entries appear in the **Review Queue** with `needs_review` status

### Review and approve Wiki entries

1. Go to **Review Queue**
2. Expand each entry to see its content, confidence score, and source excerpts
3. Click **Approve & Index** — the entry is embedded and added to the wiki vector store
4. Click **Edit** to modify content before approving
5. Click **Reject** with an optional reason

### View the Knowledge Graph

1. Go to **Knowledge Graph**
2. See documents, wiki entries, gaps, and sessions as connected nodes
3. Click any node to open the detail panel
4. Use filters to focus on specific node types
5. Click **Rebuild Graph** to sync from current database state

### Chat with the knowledge base

1. Go to **Chat**
2. Select a chat mode (Customer Service, Technical Support, etc.)
3. Type your question — the system searches wiki entries first, then raw chunks
4. See sources, timing metrics, and relevance scores alongside every answer
5. Use feedback buttons to rate answers (helpful / not helpful / wrong source)

### Export a training dataset

1. Go to **Training Data Lab**
2. View collected training examples from feedback
3. Choose export format (JSONL, Q&A pairs, RAG evaluation, preference pairs)
4. Click **Export Dataset**
5. Download the file for future fine-tuning workflows

---

## API Reference

All routes are at `http://localhost:3001/api/v1/`

| Route | Method | Description |
|-------|--------|-------------|
| `/health` | GET | System health check |
| `/admin/status` | GET | Full system status |
| `/documents` | GET | List documents |
| `/documents/upload` | POST | Upload document |
| `/documents/:id/generate-wiki` | POST | Generate wiki entries |
| `/wiki` | GET | List wiki entries |
| `/wiki/review-queue` | GET | Pending review entries |
| `/wiki/:id/approve` | POST | Approve and index |
| `/wiki/:id/reject` | POST | Reject with reason |
| `/chat/sessions` | POST | Create chat session |
| `/chat/message` | POST | Send message (RAG query) |
| `/chat/messages/:id/feedback` | POST | Submit feedback |
| `/graph` | GET | Knowledge graph (Cytoscape format) |
| `/graph/rebuild` | POST | Rebuild from DB state |
| `/training/examples` | GET | List training examples |
| `/training/datasets/export` | POST | Export dataset |
| `/gaps` | GET | List knowledge gaps |
| `/quality/summary` | GET | Quality metrics |

---

## Fine-Tuning Notice

> ⚠ **v0.1.0 does not implement model fine-tuning.**

The platform **collects and prepares** training data through:
- Human-approved wiki entries
- Chat feedback (helpful / not helpful)
- Human corrections of answers
- Preference pairs from rejected vs. corrected answers

Actual model fine-tuning, LoRA training, and evaluation pipelines are planned for **v0.2.0+**.

---

## Local Models

| Model | Purpose | VRAM |
|-------|---------|------|
| `qwen2.5:7b-instruct-q4_K_M` | Chat, wiki generation | ~5 GB |
| `nomic-embed-text` | Text embeddings (768-dim) | ~500 MB |

To use a different model, update `LLM_MODEL` in `apps/backend/.env`.

---

## Project Structure

```
llm-wiki-knowledge-os/
├── apps/
│   ├── backend/          Node.js + Express API
│   └── frontend/         React + Vite + Tailwind
├── packages/
│   └── shared-types/     TypeScript definitions
├── docs/                 Full documentation
├── scripts/              Setup and utility scripts
├── storage/              Document uploads and exports
└── docker-compose.yml    PostgreSQL + Qdrant + Redis
```

---

## Contributing

See [docs/02-architecture.md](docs/02-architecture.md) for architectural decisions and [ROADMAP.md](ROADMAP.md) for planned features.
