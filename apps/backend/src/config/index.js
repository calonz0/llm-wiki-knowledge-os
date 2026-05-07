require('dotenv').config();

const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isDev: process.env.NODE_ENV !== 'production',

  database: {
    url: process.env.DATABASE_URL || 'postgresql://raguser:ragpass@localhost:5432/llmwiki',
  },

  qdrant: {
    url: process.env.QDRANT_URL || 'http://localhost:6333',
    collections: {
      rawChunks: process.env.RAW_QDRANT_COLLECTION || 'raw_document_chunks',
      wikiEntries: process.env.WIKI_QDRANT_COLLECTION || 'llm_wiki_entries',
    },
  },

  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },

  ollama: {
    url: process.env.OLLAMA_URL || 'http://localhost:11434',
    llmModel: process.env.LLM_MODEL || 'qwen2.5:7b-instruct-q4_K_M',
    embeddingModel: process.env.EMBEDDING_MODEL || 'nomic-embed-text',
  },

  storage: {
    uploadDir: process.env.UPLOAD_DIR || './storage/uploads',
    processedDir: process.env.PROCESSED_DIR || './storage/processed',
    datasetExportDir: process.env.DATASET_EXPORT_DIR || './storage/datasets',
  },

  chunking: {
    maxChunkSize: parseInt(process.env.MAX_CHUNK_SIZE || '512', 10),
    chunkOverlap: parseInt(process.env.CHUNK_OVERLAP || '64', 10),
  },

  rag: {
    topKWikiResults: parseInt(process.env.TOP_K_WIKI_RESULTS || '5', 10),
    topKDocumentResults: parseInt(process.env.TOP_K_DOCUMENT_RESULTS || '5', 10),
  },

  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
};

module.exports = config;
