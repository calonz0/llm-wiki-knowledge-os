#!/usr/bin/env bash
set -e

BACKUP_DIR="./backups/$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

echo "=== LLM Wiki Backup ==="

# PostgreSQL dump
echo "Backing up PostgreSQL..."
docker exec llmwiki_postgres pg_dump -U raguser llmwiki > "$BACKUP_DIR/postgres.sql"
echo "✓ PostgreSQL dump saved"

# Qdrant snapshot
echo "Creating Qdrant snapshot..."
for col in raw_document_chunks llm_wiki_entries; do
  curl -s -X POST "http://localhost:6333/collections/$col/snapshots" | python3 -c \
    "import sys,json; d=json.load(sys.stdin); print(f'  Snapshot: {d[\"result\"][\"name\"]}')" 2>/dev/null || echo "  Qdrant snapshot failed for $col"
done

# Config backup
cp .env "$BACKUP_DIR/.env.bak" 2>/dev/null || true
cp apps/backend/.env "$BACKUP_DIR/backend.env.bak" 2>/dev/null || true

echo ""
echo "Backup saved to: $BACKUP_DIR"
