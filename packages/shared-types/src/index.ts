export type DocumentStatus =
  | 'uploaded' | 'queued' | 'processing' | 'parsed' | 'chunked'
  | 'embedded' | 'indexed' | 'failed' | 'archived'

export type WikiStatus = 'draft' | 'needs_review' | 'approved' | 'rejected' | 'archived'

export type WikiEntryType =
  | 'product_profile' | 'technical_spec_summary' | 'troubleshooting_guide'
  | 'faq_entry' | 'compatibility_note' | 'warranty_policy' | 'return_policy'
  | 'customer_service_script' | 'known_issue' | 'setup_guide'
  | 'internal_procedure' | 'sales_recommendation' | 'comparison_guide'

export type GapStatus = 'open' | 'in_review' | 'resolved' | 'ignored'

export type DatasetFormat = 'jsonl_instruction' | 'qa_pairs' | 'rag_evaluation' | 'preference_pairs'

export type GraphRelationship =
  | 'derived_from' | 'related_to' | 'applies_to' | 'belongs_to'
  | 'generated_from' | 'approved_from' | 'used_in_chat'
  | 'converted_to_training_example' | 'improves' | 'answers'
  | 'mentions' | 'supports'

export interface Document {
  id: string
  original_filename: string
  stored_filename: string
  mime_type: string
  file_size: number
  status: DocumentStatus
  category?: string
  version: string
  chunk_count?: number
  error_message?: string
  created_at: string
  updated_at: string
}

export interface WikiEntry {
  id: string
  type: WikiEntryType
  title: string
  summary?: string
  content?: Record<string, unknown>
  plain_text?: string
  product_name?: string
  brand?: string
  category?: string
  status: WikiStatus
  version: number
  confidence: number
  qdrant_point_id?: string
  created_at: string
  updated_at: string
}

export interface ChatMessage {
  id: string
  session_id: string
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
  timing_metrics?: TimingMetrics
  created_at: string
}

export interface Source {
  type: 'wiki' | 'document'
  id: string
  title?: string
  filename?: string
  content?: string
  summary?: string
  score: number
}

export interface TimingMetrics {
  embedding_ms?: number
  wiki_retrieval_ms?: number
  document_retrieval_ms?: number
  retrieval_ms?: number
  generation_ms?: number
  total_ms?: number
}

export interface KnowledgeGap {
  id: string
  question: string
  status: GapStatus
  retrieval_score?: number
  product_name?: string
  category?: string
  suggested_action?: string
  created_at: string
}

export interface TrainingExample {
  id: string
  source_type: string
  input_question?: string
  retrieved_context?: string
  original_answer?: string
  corrected_answer?: string
  ideal_answer?: string
  feedback_label?: string
  created_at: string
}

export interface GraphNode {
  id: string
  entity_type: string
  entity_id: string
  label: string
  category?: string
  status?: string
  metadata?: Record<string, unknown>
  created_at: string
}
