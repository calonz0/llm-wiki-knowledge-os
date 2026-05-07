const ollama = require('./ollama.client');
const config = require('../../config');

async function generateJSON(prompt, model) {
  const systemPrompt = 'You are a JSON generator. Return only valid JSON, no markdown, no explanations.';
  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: prompt },
  ];

  const result = await ollama.generateChat(messages, model || config.ollama.llmModel, {
    temperature: 0.1,
    maxTokens: 4096,
  });

  let text = result.text.trim();
  // Strip markdown code fences if present
  text = text.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/i, '').trim();

  return { text, elapsed_ms: result.elapsed_ms };
}

async function generateAnswer(systemPrompt, userPrompt, model) {
  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];
  return ollama.generateChat(messages, model || config.ollama.llmModel, {
    temperature: 0.3,
    maxTokens: 1024,
  });
}

module.exports = { generateJSON, generateAnswer };
