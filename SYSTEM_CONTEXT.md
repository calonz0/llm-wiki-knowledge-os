# System Context

## What problem does this solve?

Most teams using LLMs for internal knowledge management end up with one of two bad solutions:

1. **Basic RAG chatbots** — documents are chunked and searched, but the knowledge is unstructured, unreviewed, and untraceable
2. **Manual wikis** — carefully written but require constant maintenance and can't be searched semantically

LLM Wiki Knowledge OS is neither. It combines the **automation of AI** with the **accuracy of human review** to create a living, structured, versioned knowledge base that:

- Stays local (no cloud, no data leakage)
- Is continuously improved by human reviewers
- Tracks every piece of knowledge back to its source document
- Collects data for future fine-tuning as the team corrects and improves answers

## Design Philosophy

### Human review is non-negotiable

Generated wiki entries are **always drafts** until a human approves them. Unapproved entries are stored but never used in chat retrieval. This prevents hallucinated policies, prices, or procedures from reaching users.

### Every answer must show its source

The chat system returns not just answers but:
- Which wiki entry was used
- Which raw document chunk supported the answer
- Relevance scores
- Generation timing

This builds trust and makes it easy to catch and correct errors.

### The graph is the long-term memory

The knowledge graph tracks how information flows through the system over time. A document uploaded today creates nodes and edges that connect to wiki entries generated from it, answers given using those entries, feedback submitted on those answers, and training examples created from that feedback.

### Training data is a side effect, not an afterthought

Every approval, rejection, correction, and piece of feedback is stored in a structured format ready for fine-tuning. The team doesn't need to do anything special — the training dataset builds itself as the team uses the platform.

## Architecture Decisions

- **PostgreSQL** for all structured metadata (documents, wiki entries, chat, training)
- **Qdrant** for vector search (separate collections for raw chunks and approved wiki entries)
- **Redis + BullMQ** for async document processing jobs
- **Ollama** for local inference (LLM + embeddings, no cloud dependency)
- **Cytoscape.js** for the knowledge graph visualization (Obsidian-style)
- **React Query** for server state management (no Redux)
- **Zustand** for minimal UI state

## What this is NOT

- Not a general-purpose chatbot
- Not a document management system
- Not a fine-tuning pipeline (yet — planned for v0.2.0)
- Not a cloud service
- Not a replacement for a dedicated vector database management tool
