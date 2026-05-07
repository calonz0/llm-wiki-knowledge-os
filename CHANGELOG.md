# Changelog

All notable changes to this project will be documented in this file.

## [0.1.0] — 2026-05-07

### Added
- Initial release of LLM Wiki Knowledge OS
- Document ingestion pipeline: PDF, DOCX, XLSX, TXT, CSV support
- Automatic text extraction, chunking (512-word chunks, 64-word overlap), and embedding
- BullMQ-based async processing queue with PostgreSQL job tracking
- LLM wiki generation using Ollama (qwen2.5:7b-instruct-q4_K_M)
- 13 wiki entry types: product_profile, troubleshooting_guide, faq_entry, etc.
- Human review and approval workflow with version history
- Dual Qdrant collections: raw_document_chunks and llm_wiki_entries
- Hybrid RAG chat: wiki entries searched first, raw chunks second
- 7 chat modes: general, customer service, technical support, sales, warranty, compatibility, internal
- Feedback system: helpful, not helpful, wrong source, missing info, correct answer
- Knowledge graph with Cytoscape.js (Obsidian-style visualization)
- Graph auto-updates on document upload, wiki approval, chat, feedback events
- Knowledge gaps auto-detection when retrieval score < 0.35
- Answer quality monitoring with timing metrics
- Training dataset export: JSONL instruction tuning, Q&A pairs, RAG evaluation, preference pairs
- Premium enterprise UI: dark mode, sidebar navigation, status badges, source panels
- Full local deployment: Ollama + Docker Compose (PostgreSQL, Qdrant, Redis)
- No cloud APIs required

### Architecture
- Monorepo: apps/frontend, apps/backend, packages/shared-types
- Backend: Node.js + Express, modular structure (8 feature modules)
- Frontend: React + Vite + TypeScript + Tailwind CSS
- Database: PostgreSQL with 18 tables and automated triggers
- Vector search: Qdrant with cosine similarity, 768-dim embeddings
- Queue: Redis + BullMQ with retry logic

### Fine-tuning Notice
- v0.1.0 collects and prepares training data only
- Actual model fine-tuning is planned for v0.2.0
