import test from 'node:test';
import assert from 'node:assert/strict';
import { chunkText, cosineSimilarity, lexicalSimilarity, rankChunks, canAccessDocument } from './ragUtils.js';

test('chunkText splits long documents with overlap and estimates tokens', () => {
  const paragraph = 'Quantum mechanics describes nature at the scale of atoms and subatomic particles. '.repeat(22);
  const chunks = chunkText(`${paragraph}\n\n${paragraph}`, { chunkSize: 400, overlap: 80 });
  assert.ok(chunks.length >= 3, 'should create multiple overlapping chunks');
  assert.equal(chunks[0].chunkIndex, 0);
  assert.ok(chunks[0].tokenEstimate > 0);
});

test('cosineSimilarity computes exact vector alignment', () => {
  assert.equal(cosineSimilarity([1, 0, 0], [1, 0, 0]), 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarity([], [1, 0]), 0);
});

test('rankChunks prioritizes higher cosine and lexical relevance', () => {
  const docs = [
    { id: 'c1', content: 'Linear algebra covers eigenvalues and orthogonal matrices.', embedding: [0.1, 0.9, 0.0] },
    { id: 'c2', content: 'Minimum attendance requirement is 75 percent per course.', embedding: [0.95, 0.05, 0.0] },
  ];
  const ranked = rankChunks(docs, 'attendance policy percent', [1, 0, 0], 2);
  assert.equal(ranked[0].id, 'c2');
  assert.equal(ranked[0].retrievalMethod, 'vector_hybrid');
  assert.ok(ranked[0].score > ranked[1].score);
});

test('lexicalSimilarity ignores short stop words', () => {
  const s = lexicalSimilarity('what is the attendance policy', 'Attendance policy requires 75% presence');
  assert.equal(s, 1);
});

test('canAccessDocument enforces tenant isolation and role ACL', () => {
  const doc = { institutionId: 'inst_a', allowedRoles: ['teacher', 'admin'] };
  assert.equal(canAccessDocument(doc, { institutionId: 'inst_a', role: 'teacher' }), true);
  assert.equal(canAccessDocument(doc, { institutionId: 'inst_a', role: 'student' }), false);
  assert.equal(canAccessDocument(doc, { institutionId: 'inst_b', role: 'teacher' }), false);
  assert.equal(canAccessDocument(doc, { institutionId: 'inst_b', role: 'super_admin' }), true);
});
