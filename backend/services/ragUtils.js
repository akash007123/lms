/**
 * Pure RAG text chunking, cosine similarity, keyword fallback scoring,
 * and citation formatting utilities.
 */

export function chunkText(text, options = {}) {
  const chunkSize = Math.max(120, Number(options.chunkSize || 700));
  const overlap = Math.max(0, Math.min(chunkSize - 20, Number(options.overlap || 120)));
  const normalized = String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();

  if (!normalized) return [];

  const paragraphs = normalized.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const chunks = [];
  let current = '';

  for (const para of paragraphs) {
    if (current && current.length + para.length + 2 > chunkSize) {
      chunks.push(current.trim());
      const tail = overlap > 0 ? current.slice(-overlap).trim() : '';
      current = tail ? `${tail}\n\n${para}` : para;
    } else {
      current = current ? `${current}\n\n${para}` : para;
    }

    while (current.length > chunkSize * 1.4) {
      const slicePoint = findBreakPoint(current, chunkSize);
      chunks.push(current.slice(0, slicePoint).trim());
      const nextStart = Math.max(0, slicePoint - overlap);
      current = current.slice(nextStart).trim();
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks.map((content, index) => ({
    chunkIndex: index,
    content,
    tokenEstimate: Math.ceil(content.length / 4),
  }));
}

function findBreakPoint(text, target) {
  const windowEnd = Math.min(text.length, target + 80);
  const windowStart = Math.max(0, target - 100);
  const segment = text.slice(windowStart, windowEnd);
  const periodIdx = segment.lastIndexOf('. ');
  if (periodIdx !== -1) return windowStart + periodIdx + 1;
  const newlineIdx = segment.lastIndexOf('\n');
  if (newlineIdx !== -1) return windowStart + newlineIdx;
  const spaceIdx = segment.lastIndexOf(' ');
  if (spaceIdx !== -1) return windowStart + spaceIdx;
  return Math.min(text.length, target);
}

export function cosineSimilarity(vecA, vecB) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecA.length !== vecB.length) {
    return 0;
  }
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < vecA.length; i++) {
    const a = Number(vecA[i]) || 0;
    const b = Number(vecB[i]) || 0;
    dot += a * b;
    magA += a * a;
    magB += b * b;
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

export function lexicalSimilarity(query, content) {
  const qTokens = tokenize(query);
  if (qTokens.length === 0) return 0;
  const docTokens = new Set(tokenize(content));
  let hits = 0;
  for (const t of qTokens) {
    if (docTokens.has(t)) hits++;
  }
  return hits / qTokens.length;
}

function tokenize(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was',
  'one', 'our', 'out', 'has', 'have', 'this', 'that', 'with', 'from', 'they', 'what',
  'when', 'where', 'which', 'about', 'into', 'than', 'then', 'them', 'these', 'those',
]);

export function rankChunks(chunks, query, queryEmbedding = null, topK = 5) {
  const scored = chunks.map((chunk) => {
    const lex = lexicalSimilarity(query, chunk.content);
    const vec = queryEmbedding && Array.isArray(chunk.embedding) && chunk.embedding.length === queryEmbedding.length
      ? cosineSimilarity(queryEmbedding, chunk.embedding)
      : null;
    const score = vec !== null ? vec * 0.78 + lex * 0.22 : lex;
    return {
      ...chunk,
      score: Number(score.toFixed(4)),
      retrievalMethod: vec !== null ? 'vector_hybrid' : 'lexical_index',
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, Math.max(1, topK));
}

export function canAccessDocument(doc, user) {
  if (!doc || !user) return false;
  if (user.role === 'super_admin') return true;
  if (doc.institutionId !== user.institutionId) return false;
  if (!Array.isArray(doc.allowedRoles) || doc.allowedRoles.length === 0) return true;
  return doc.allowedRoles.includes(user.role);
}
