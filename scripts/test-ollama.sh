#!/usr/bin/env bash
set -e

OLLAMA_URL="${OLLAMA_URL:-http://localhost:11434}"
LLM_MODEL="${LLM_MODEL:-qwen2.5:7b-instruct-q4_K_M}"
EMB_MODEL="${EMBEDDING_MODEL:-nomic-embed-text}"

echo "Testing Ollama at $OLLAMA_URL..."

# Health check
echo -n "Health: "
curl -s "$OLLAMA_URL/api/tags" | python3 -c "import sys,json; d=json.load(sys.stdin); print(f'OK ({len(d[\"models\"])} models loaded)')" 2>/dev/null || echo "FAILED"

# Embedding test
echo -n "Embedding ($EMB_MODEL): "
RESP=$(curl -s -X POST "$OLLAMA_URL/api/embeddings" \
  -H "Content-Type: application/json" \
  -d "{\"model\":\"$EMB_MODEL\",\"prompt\":\"test embedding\"}")
DIM=$(echo "$RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(len(d.get('embedding',[])))")
echo "OK (dim=$DIM)"

# LLM test
echo -n "LLM ($LLM_MODEL): "
RESP=$(curl -s -X POST "$OLLAMA_URL/api/generate" \
  -H "Content-Type: application/json" \
  -d "{\"model\":\"$LLM_MODEL\",\"prompt\":\"Say HELLO in one word.\",\"stream\":false}")
echo "$RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print('OK: ' + d.get('response','').strip()[:50])"

echo "Ollama tests complete."
