const ollama = require('./ollama.client');
const config = require('../../config');

const WIKI_ENTRY_TYPES = [
  'product_profile', 'technical_spec_summary', 'troubleshooting_guide',
  'faq_entry', 'compatibility_note', 'warranty_policy', 'return_policy',
  'customer_service_script', 'known_issue', 'setup_guide',
  'internal_procedure', 'sales_recommendation', 'comparison_guide',
];

async function getActiveModels() {
  const models = await ollama.listModels();
  return {
    llm: config.ollama.llmModel,
    embedding: config.ollama.embeddingModel,
    available: models.map((m) => m.name),
  };
}

module.exports = { getActiveModels, WIKI_ENTRY_TYPES };
