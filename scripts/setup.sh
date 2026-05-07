#!/usr/bin/env bash
set -e

echo "=== LLM Wiki Knowledge OS — Setup ==="

# 1. Check prerequisites
check_cmd() {
  if ! command -v "$1" &>/dev/null; then
    echo "ERROR: $1 is required but not installed."
    exit 1
  fi
}

check_cmd node
check_cmd npm
check_cmd docker
check_cmd docker-compose
check_cmd ollama

echo "✓ All prerequisites found"

# 2. Create storage directories
mkdir -p storage/uploads storage/processed storage/exports storage/datasets
touch storage/uploads/.gitkeep storage/processed/.gitkeep storage/exports/.gitkeep storage/datasets/.gitkeep
echo "✓ Storage directories created"

# 3. Create backend .env if not exists
if [ ! -f apps/backend/.env ]; then
  cp apps/backend/.env.example apps/backend/.env
  echo "✓ Created apps/backend/.env from example"
else
  echo "  apps/backend/.env already exists, skipping"
fi

# 4. Create frontend .env if not exists
if [ ! -f apps/frontend/.env ]; then
  echo "VITE_API_URL=http://localhost:3001\nVITE_APP_NAME=LLM Wiki Knowledge OS" > apps/frontend/.env
  echo "✓ Created apps/frontend/.env"
else
  echo "  apps/frontend/.env already exists, skipping"
fi

# 5. Install dependencies
echo ""
echo "Installing dependencies..."
npm install
echo "✓ Dependencies installed"

# 6. Start Docker services
echo ""
echo "Starting Docker services (PostgreSQL, Qdrant, Redis)..."
docker-compose up -d
echo "Waiting for services to be ready..."
sleep 8

# 7. Run database migrations
echo ""
echo "Running database migrations..."
npm run migrate
echo "✓ Migrations complete"

# 8. Pull Ollama models
echo ""
echo "Pulling Ollama models (this may take a few minutes)..."
ollama pull nomic-embed-text || echo "WARNING: Failed to pull nomic-embed-text, check Ollama is running"
ollama pull qwen2.5:7b-instruct-q4_K_M || echo "WARNING: Failed to pull qwen model, check Ollama is running"

echo ""
echo "=== Setup complete ==="
echo ""
echo "Start backend:  npm run dev:backend"
echo "Start frontend: npm run dev:frontend"
echo ""
echo "Frontend: http://localhost:5173"
echo "Backend:  http://localhost:3001"
echo "Qdrant:   http://localhost:6333/dashboard"
