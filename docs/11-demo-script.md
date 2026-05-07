# Demo Script — LLM Wiki Knowledge OS

## Prerequisites

All services must be running before starting the demo.

## Step 1 — Start Infrastructure

```bash
# Start Docker services
docker-compose up -d

# Verify services
docker-compose ps
```

Expected: postgres, qdrant, redis all show "Up"

## Step 2 — Start Ollama

```bash
# If Ollama is not running as a service:
ollama serve

# Verify models are available
ollama list
```

Expected: nomic-embed-text and qwen2.5:7b-instruct-q4_K_M shown

## Step 3 — Pull Models (first time only)

```bash
ollama pull nomic-embed-text
ollama pull qwen2.5:7b-instruct-q4_K_M
```

## Step 4 — Run Migrations

```bash
npm run migrate
```

Expected: "All migrations completed successfully."

## Step 5 — Start Backend

```bash
npm run dev:backend
```

Expected:
```
INFO Qdrant collections ready
INFO Ingestion worker started
INFO Server running on http://localhost:3001
INFO LLM Model: qwen2.5:7b-instruct-q4_K_M
INFO Embedding Model: nomic-embed-text
```

## Step 6 — Start Frontend

```bash
npm run dev:frontend
```

Open: http://localhost:5173

Expected: Dashboard loads showing "All systems online" in header

## Step 7 — Upload a Product Manual

1. Navigate to **Documents** page
2. Drag and drop a PDF product manual (or any PDF)
3. Watch the status change: `uploaded → queued → processing → indexed`
4. Check the chunk count once indexed

**What's happening:** The document is being parsed, chunked into ~512-word segments, each segment embedded with nomic-embed-text, and stored in Qdrant's `raw_document_chunks` collection.

## Step 8 — Generate Wiki Entries

1. On the Documents page, click the book icon on your indexed document
2. A loading indicator shows generation progress
3. Wait for the completion toast: "Generated X wiki entries (Ys)"

**What's happening:** The backend sends document chunks to the local qwen2.5 model, which extracts structured knowledge entries as JSON. Each entry is validated and saved as `needs_review`.

**Expected timing:** 30 seconds to several minutes depending on document length and GPU.

## Step 9 — Approve a Troubleshooting Entry

1. Navigate to **Review Queue** (or Wiki → Review Queue)
2. Find a troubleshooting_guide entry
3. Expand it to see:
   - Full content and confidence score
   - Source excerpts from the original document
   - Structured JSON content
4. Click **Approve & Index**

**What's happening:** The wiki entry is embedded with nomic-embed-text and stored in Qdrant's `llm_wiki_entries` collection. The knowledge graph is updated with a new `approved_from` edge.

## Step 10 — View the Knowledge Graph

1. Navigate to **Knowledge Graph**
2. You should see:
   - A blue rectangle node for your document
   - A purple ellipse node for each wiki entry
   - Edges labeled `derived_from` connecting them
3. Click a wiki entry node to open its detail panel
4. Use the filter to show only `wiki_entry` nodes

If the graph is empty, click **Rebuild Graph**.

## Step 11 — Ask a Chat Question

1. Navigate to **Chat**
2. Create a new session (click **New Chat**)
3. Select mode: "Technical Support"
4. Ask: "What are the troubleshooting steps for [product from your document]?"

**Expected response format:**
- Answer grounded in the wiki entry
- Wiki Sources panel showing the matched entry
- Document Sources panel (if raw chunk was also used)
- Timing metrics: Embedding / Retrieval / Generation / Total

## Step 12 — View Sources and Timing

In the chat response:
- Expand the **Wiki Sources** section — shows the matched wiki entry with relevance score
- Expand the **Document Sources** section — shows the raw chunk excerpt
- Check timing badges at the bottom of the message

## Step 13 — Give Feedback

1. Click the **thumbs up** if the answer was helpful
2. Click the **thumbs down** if not helpful
3. Click the **!** icon to report a wrong source
4. Click the **book** icon to save as training example

**What's happening:** Feedback creates `quality_events` and `training_examples` records. The training dataset automatically grows.

## Step 14 — Create a Knowledge Gap

Ask a question about something NOT in your documents:
- "What is the warranty period for [product you don't have docs for]?"

The system will detect low retrieval confidence (< 35%) and automatically create a knowledge gap entry.

1. Navigate to **Knowledge Gaps**
2. See the question logged as an open gap
3. Set suggested action: "Upload Document"
4. The gap is also visible as a diamond node in the Knowledge Graph

## Step 15 — Export a Training Dataset

1. Navigate to **Training Data Lab**
2. Check the training examples collected from feedback
3. Set dataset name: "Demo Dataset v1"
4. Select format: "JSONL Instruction Tuning"
5. Click **Export Dataset**
6. Download the `.jsonl` file

Open the file — each line is a JSON object with `instruction`, `input`, and `output` fields ready for SFT pipelines.

---

## Demo Talking Points

**"Why is this different from a RAG chatbot?"**
> Because the knowledge goes through a review process. Every answer comes from human-approved structured wiki entries first. Raw document search is a fallback. The training data layer means the system gets better over time, not just more documents.

**"What happens with the training data?"**
> Right now we collect it. In v0.2, we'll use it to fine-tune the local model with LoRA. But even now, having 500 human-validated Q&A pairs with corrections is more valuable than raw documents for improving future answers.

**"Why local? Why not use OpenAI?"**
> Full data control. These are internal documents — product manuals, procedures, policies. They don't leave the building. The RTX 5070 handles qwen2.5:7b comfortably. The quality is sufficient for structured knowledge retrieval.
