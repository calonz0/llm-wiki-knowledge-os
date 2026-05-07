# Roadmap

## v0.1.0 — Foundation (Current)

- [x] Document ingestion pipeline (PDF, DOCX, XLSX, TXT, CSV)
- [x] Automatic chunking, embedding, and vector indexing (Qdrant)
- [x] LLM wiki generation from indexed documents
- [x] Human review and approval workflow
- [x] Hybrid RAG chat (wiki entries + raw chunks)
- [x] Knowledge graph (Cytoscape.js, Obsidian-style)
- [x] Training data collection (feedback, corrections)
- [x] Dataset export (JSONL, Q&A, RAG eval, preference pairs)
- [x] Knowledge gaps detection
- [x] Answer quality monitoring
- [x] Premium enterprise UI (dark mode, sidebar, status badges)
- [x] Full local deployment (Ollama + Docker Compose)

## v0.2.0 — Training Pipeline

- [ ] LoRA fine-tuning integration (Unsloth or HuggingFace PEFT)
- [ ] Training job management UI
- [ ] Model evaluation dashboard
- [ ] A/B testing between base model and fine-tuned model
- [ ] Automatic training trigger when dataset size exceeds threshold
- [ ] GGUF export for deployment via Ollama

## v0.3.0 — Advanced RAG

- [ ] Re-ranking with cross-encoder models (local)
- [ ] Query expansion and HyDE (Hypothetical Document Embeddings)
- [ ] Semantic similarity graph edges (embedding-based)
- [ ] Multi-hop retrieval for complex questions
- [ ] Citation verification
- [ ] Answer confidence scoring

## v0.4.0 — Collaboration & Governance

- [ ] Multi-user support with roles (admin, reviewer, viewer)
- [ ] Approval workflows with notifications
- [ ] Wiki entry change notifications
- [ ] Audit log for all changes
- [ ] Document versioning with diff view
- [ ] Scheduled re-indexing

## v0.5.0 — Automation

- [ ] Scheduled document ingestion from file watch directories
- [ ] Webhook support for external document sources
- [ ] Auto-categorization of uploaded documents
- [ ] Smart chunking (semantic boundaries)
- [ ] Active learning: surface the most uncertain answers for review

## Future Considerations

- Cloud deployment mode (optional, for teams that need it)
- Multi-language support
- Voice interface for chat
- Slack/Teams integration for Q&A
- API key authentication for production deployments
