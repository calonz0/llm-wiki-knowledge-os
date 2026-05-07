const config = require('../../config');

function splitIntoChunks(text, maxSize, overlap) {
  const size = maxSize || config.chunking.maxChunkSize;
  const ovlp = overlap || config.chunking.chunkOverlap;

  // Split on double newlines first (paragraphs), then sentences
  const paragraphs = text
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks = [];
  let current = '';
  let wordCount = 0;

  for (const para of paragraphs) {
    const paraWords = para.split(/\s+/).length;

    if (wordCount + paraWords > size && current.length > 0) {
      chunks.push(current.trim());

      // Create overlap by keeping the last `ovlp` words
      const words = current.split(/\s+/);
      const overlapWords = words.slice(-ovlp);
      current = overlapWords.join(' ') + '\n\n' + para;
      wordCount = overlapWords.length + paraWords;
    } else {
      current = current ? current + '\n\n' + para : para;
      wordCount += paraWords;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  // If no paragraphs, fall back to word-based chunking
  if (chunks.length === 0 && text.trim()) {
    const words = text.split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length; i += size - ovlp) {
      chunks.push(words.slice(i, i + size).join(' '));
    }
  }

  return chunks.filter((c) => c.length > 10);
}

module.exports = { splitIntoChunks };
