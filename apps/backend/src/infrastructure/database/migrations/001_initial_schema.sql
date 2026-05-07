-- LLM Wiki Knowledge OS - Initial Schema
-- Migration 001

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'reviewer',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO users (email, name, role) VALUES ('admin@llmwiki.local', 'System Admin', 'admin')
ON CONFLICT (email) DO NOTHING;

-- ============================================================
-- DOCUMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  original_filename VARCHAR(1000) NOT NULL,
  stored_filename VARCHAR(1000) NOT NULL,
  mime_type VARCHAR(255) NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  status VARCHAR(50) NOT NULL DEFAULT 'uploaded',
  category VARCHAR(255),
  version VARCHAR(50) NOT NULL DEFAULT '1.0',
  uploaded_by UUID REFERENCES users(id),
  error_message TEXT,
  page_count INTEGER,
  word_count INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
CREATE INDEX IF NOT EXISTS idx_documents_category ON documents(category);
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON documents(created_at DESC);

-- Document statuses: uploaded, queued, processing, parsed, chunked, embedded, indexed, failed, archived

-- ============================================================
-- DOCUMENT CHUNKS
-- ============================================================
CREATE TABLE IF NOT EXISTS document_chunks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  content TEXT NOT NULL,
  token_count INTEGER,
  qdrant_point_id UUID,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_document_chunks_document_id ON document_chunks(document_id);
CREATE INDEX IF NOT EXISTS idx_document_chunks_qdrant_point_id ON document_chunks(qdrant_point_id);

-- ============================================================
-- INGESTION JOBS
-- ============================================================
CREATE TABLE IF NOT EXISTS ingestion_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  job_type VARCHAR(100) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  bullmq_job_id VARCHAR(255),
  progress INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  timing_ms JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ingestion_jobs_document_id ON ingestion_jobs(document_id);
CREATE INDEX IF NOT EXISTS idx_ingestion_jobs_status ON ingestion_jobs(status);

-- ============================================================
-- WIKI ENTRIES
-- ============================================================
CREATE TABLE IF NOT EXISTS wiki_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type VARCHAR(100) NOT NULL,
  title VARCHAR(1000) NOT NULL,
  summary TEXT,
  content JSONB DEFAULT '{}',
  plain_text TEXT,
  product_name VARCHAR(500),
  brand VARCHAR(255),
  category VARCHAR(255),
  status VARCHAR(50) NOT NULL DEFAULT 'draft',
  version INTEGER NOT NULL DEFAULT 1,
  confidence FLOAT DEFAULT 0.0,
  qdrant_point_id UUID,
  created_by UUID REFERENCES users(id),
  reviewed_by UUID REFERENCES users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wiki_entries_status ON wiki_entries(status);
CREATE INDEX IF NOT EXISTS idx_wiki_entries_type ON wiki_entries(type);
CREATE INDEX IF NOT EXISTS idx_wiki_entries_category ON wiki_entries(category);
CREATE INDEX IF NOT EXISTS idx_wiki_entries_product_name ON wiki_entries(product_name);
CREATE INDEX IF NOT EXISTS idx_wiki_entries_created_at ON wiki_entries(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wiki_entries_title_trgm ON wiki_entries USING GIN(title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_wiki_entries_plain_text_trgm ON wiki_entries USING GIN(plain_text gin_trgm_ops);

-- Wiki statuses: draft, needs_review, approved, rejected, archived

-- ============================================================
-- WIKI ENTRY SOURCES
-- ============================================================
CREATE TABLE IF NOT EXISTS wiki_entry_sources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  wiki_entry_id UUID NOT NULL REFERENCES wiki_entries(id) ON DELETE CASCADE,
  document_id UUID REFERENCES documents(id),
  chunk_id UUID REFERENCES document_chunks(id),
  source_text TEXT,
  relevance_score FLOAT DEFAULT 0.0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wiki_entry_sources_wiki_entry_id ON wiki_entry_sources(wiki_entry_id);
CREATE INDEX IF NOT EXISTS idx_wiki_entry_sources_document_id ON wiki_entry_sources(document_id);

-- ============================================================
-- WIKI ENTRY VERSIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS wiki_entry_versions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  wiki_entry_id UUID NOT NULL REFERENCES wiki_entries(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  content_snapshot JSONB NOT NULL,
  changed_by UUID REFERENCES users(id),
  change_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wiki_entry_versions_wiki_entry_id ON wiki_entry_versions(wiki_entry_id);

-- ============================================================
-- WIKI REVIEW EVENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS wiki_review_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  wiki_entry_id UUID NOT NULL REFERENCES wiki_entries(id) ON DELETE CASCADE,
  event_type VARCHAR(100) NOT NULL,
  reviewer_id UUID REFERENCES users(id),
  notes TEXT,
  previous_status VARCHAR(50),
  new_status VARCHAR(50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wiki_review_events_wiki_entry_id ON wiki_review_events(wiki_entry_id);

-- ============================================================
-- CHAT SESSIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS chat_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(1000),
  mode VARCHAR(100) DEFAULT 'general',
  user_id UUID REFERENCES users(id),
  message_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_sessions_created_at ON chat_sessions(created_at DESC);

-- ============================================================
-- CHAT MESSAGES
-- ============================================================
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  role VARCHAR(50) NOT NULL,
  content TEXT NOT NULL,
  sources JSONB DEFAULT '[]',
  timing_metrics JSONB DEFAULT '{}',
  model_used VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_session_id ON chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at DESC);

-- ============================================================
-- MESSAGE SOURCES
-- ============================================================
CREATE TABLE IF NOT EXISTS message_sources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
  source_type VARCHAR(50) NOT NULL,
  entity_id UUID,
  title VARCHAR(1000),
  excerpt TEXT,
  relevance_score FLOAT DEFAULT 0.0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_message_sources_message_id ON message_sources(message_id);

-- ============================================================
-- FEEDBACK EVENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS feedback_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID REFERENCES chat_messages(id),
  session_id UUID REFERENCES chat_sessions(id),
  feedback_type VARCHAR(100) NOT NULL,
  label VARCHAR(100),
  corrected_answer TEXT,
  notes TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_feedback_events_message_id ON feedback_events(message_id);
CREATE INDEX IF NOT EXISTS idx_feedback_events_feedback_type ON feedback_events(feedback_type);
CREATE INDEX IF NOT EXISTS idx_feedback_events_label ON feedback_events(label);

-- ============================================================
-- TRAINING EXAMPLES
-- ============================================================
CREATE TABLE IF NOT EXISTS training_examples (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source_type VARCHAR(100) NOT NULL,
  input_question TEXT NOT NULL,
  retrieved_context TEXT,
  original_answer TEXT,
  corrected_answer TEXT,
  ideal_answer TEXT,
  feedback_label VARCHAR(100),
  metadata JSONB DEFAULT '{}',
  included_in_dataset BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_training_examples_source_type ON training_examples(source_type);
CREATE INDEX IF NOT EXISTS idx_training_examples_feedback_label ON training_examples(feedback_label);
CREATE INDEX IF NOT EXISTS idx_training_examples_created_at ON training_examples(created_at DESC);

-- ============================================================
-- TRAINING DATASETS
-- ============================================================
CREATE TABLE IF NOT EXISTS training_datasets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(500) NOT NULL,
  description TEXT,
  format VARCHAR(100) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  file_path TEXT,
  example_count INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- EVALUATION RUNS
-- ============================================================
CREATE TABLE IF NOT EXISTS evaluation_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(500) NOT NULL,
  dataset_id UUID REFERENCES training_datasets(id),
  model_name VARCHAR(255),
  results JSONB DEFAULT '{}',
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- KNOWLEDGE GRAPH
-- ============================================================
CREATE TABLE IF NOT EXISTS knowledge_graph_nodes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  entity_type VARCHAR(100) NOT NULL,
  entity_id UUID NOT NULL,
  label VARCHAR(1000) NOT NULL,
  category VARCHAR(255),
  status VARCHAR(50),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(entity_type, entity_id)
);

CREATE INDEX IF NOT EXISTS idx_graph_nodes_entity_type ON knowledge_graph_nodes(entity_type);
CREATE INDEX IF NOT EXISTS idx_graph_nodes_entity_id ON knowledge_graph_nodes(entity_id);
CREATE INDEX IF NOT EXISTS idx_graph_nodes_category ON knowledge_graph_nodes(category);

CREATE TABLE IF NOT EXISTS knowledge_graph_edges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source_node_id UUID NOT NULL REFERENCES knowledge_graph_nodes(id) ON DELETE CASCADE,
  target_node_id UUID NOT NULL REFERENCES knowledge_graph_nodes(id) ON DELETE CASCADE,
  relationship_type VARCHAR(100) NOT NULL,
  weight FLOAT DEFAULT 1.0,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(source_node_id, target_node_id, relationship_type)
);

CREATE INDEX IF NOT EXISTS idx_graph_edges_source ON knowledge_graph_edges(source_node_id);
CREATE INDEX IF NOT EXISTS idx_graph_edges_target ON knowledge_graph_edges(target_node_id);
CREATE INDEX IF NOT EXISTS idx_graph_edges_relationship ON knowledge_graph_edges(relationship_type);

-- ============================================================
-- KNOWLEDGE GAPS
-- ============================================================
CREATE TABLE IF NOT EXISTS knowledge_gaps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  question TEXT NOT NULL,
  session_id UUID REFERENCES chat_sessions(id),
  message_id UUID REFERENCES chat_messages(id),
  product_name VARCHAR(500),
  category VARCHAR(255),
  status VARCHAR(50) NOT NULL DEFAULT 'open',
  suggested_action VARCHAR(255),
  retrieval_score FLOAT,
  notes TEXT,
  resolved_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_knowledge_gaps_status ON knowledge_gaps(status);
CREATE INDEX IF NOT EXISTS idx_knowledge_gaps_created_at ON knowledge_gaps(created_at DESC);

-- ============================================================
-- QUALITY EVENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS quality_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_type VARCHAR(100) NOT NULL,
  message_id UUID REFERENCES chat_messages(id),
  session_id UUID REFERENCES chat_sessions(id),
  question TEXT,
  answer TEXT,
  feedback_label VARCHAR(100),
  retrieval_score FLOAT,
  generation_ms INTEGER,
  retrieval_ms INTEGER,
  total_ms INTEGER,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quality_events_event_type ON quality_events(event_type);
CREATE INDEX IF NOT EXISTS idx_quality_events_created_at ON quality_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quality_events_feedback_label ON quality_events(feedback_label);

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users', 'documents', 'ingestion_jobs', 'wiki_entries',
    'chat_sessions', 'training_datasets', 'evaluation_runs',
    'knowledge_graph_nodes', 'knowledge_gaps'
  ]
  LOOP
    EXECUTE format(
      'DROP TRIGGER IF EXISTS set_updated_at ON %I;
       CREATE TRIGGER set_updated_at BEFORE UPDATE ON %I
       FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();',
      t, t
    );
  END LOOP;
END;
$$;
