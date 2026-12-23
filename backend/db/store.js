import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { env, hasMongoUri } from '../config/env.js';
import { models, ATLAS_VECTOR_SEARCH_INDEX_DEF } from '../models/schemas.js';
import { buildSeedData } from '../seed/seedData.js';
import { buildOakridgeSeed } from '../seed/oakridgeSeed.js';
import { makeId } from '../utils/security.js';
import { canAccessDocument, rankChunks } from '../services/ragUtils.js';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'scholaris_store.json');

let mode = 'local'; // 'mongo' | 'local'
let localState = null;

function ensureOakridgeBackfill(state) {
  const hasOak = state.entities.some((e) => e.institutionId === 'inst_oakridge');
  if (!hasOak) {
    const oak = buildOakridgeSeed();
    state.entities.push(...oak.entities);
    state.ragDocuments.push(...oak.ragDocuments);
    state.ragChunks.push(...oak.ragChunks);
    return true;
  }
  return false;
}

function ensureLocalLoaded() {
  if (localState) return localState;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.entities)) {
        localState = parsed;
        if (ensureOakridgeBackfill(localState)) persistLocal();
        return localState;
      }
    }
  } catch {
    // Re-seed if local file is corrupt or unreadable
  }
  localState = buildSeedData();
  ensureOakridgeBackfill(localState);
  persistLocal();
  return localState;
}

function persistLocal() {
  if (!localState) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(localState), 'utf8');
  } catch (err) {
    console.warn('[DB] Unable to persist local store snapshot:', err.message);
  }
}

export async function initDatabase() {
  if (hasMongoUri()) {
    try {
      await mongoose.connect(env.MONGODB_URI, {
        dbName: env.MONGODB_DB_NAME,
        serverSelectionTimeoutMS: 6000,
      });
      mode = 'mongo';
      console.log(`[DB] Connected to MongoDB Atlas (${env.MONGODB_DB_NAME})`);
      await seedMongoIfEmpty();
      return { mode: 'mongo', database: env.MONGODB_DB_NAME };
    } catch (err) {
      console.warn(`[DB] MongoDB connection failed (${err.message}). Falling back to local document store.`);
    }
  }

  mode = 'local';
  ensureLocalLoaded();
  console.log('[DB] Running on built-in document engine with cosine vector search (.data/scholaris_store.json)');
  return { mode: 'local', database: 'scholaris_local_engine' };
}

async function seedMongoIfEmpty() {
  const count = await models.Institution.countDocuments();
  if (count > 0) return;
  const seed = buildSeedData();
  await models.Institution.insertMany(seed.institutions);
  await models.User.insertMany(seed.users);
  await models.RagDocument.insertMany(seed.ragDocuments);
  await models.RagChunk.insertMany(seed.ragChunks);
  await models.Entity.insertMany(seed.entities);
  await models.AuditLog.insertMany(seed.auditLogs);
  console.log('[DB] Seeded initial multi-tenant dataset into MongoDB Atlas');
}

export function getDatabaseInfo() {
  return {
    mode,
    database: mode === 'mongo' ? env.MONGODB_DB_NAME : 'scholaris_local_engine',
    vectorSearchMode: mode === 'mongo' ? 'MongoDB Atlas $vectorSearch' : 'In-process hybrid cosine + lexical index',
    vectorIndexName: env.MONGODB_VECTOR_INDEX,
    vectorIndexDefinition: ATLAS_VECTOR_SEARCH_INDEX_DEF,
    mongoUriConfigured: hasMongoUri(),
  };
}

// -------- Institutions --------
export async function listInstitutions() {
  if (mode === 'mongo') {
    return models.Institution.find({}).sort({ createdAt: -1 }).lean();
  }
  return [...ensureLocalLoaded().institutions];
}

export async function createInstitution(data) {
  const doc = {
    id: makeId('inst'),
    name: data.name,
    code: data.code || data.name.slice(0, 3).toUpperCase() + '-' + new Date().getFullYear(),
    type: data.type || 'college',
    city: data.city || '',
    country: data.country || '',
    status: data.status || 'active',
    plan: data.plan || 'enterprise',
    studentCapacity: Number(data.studentCapacity || 1000),
    domain: data.domain || '',
    activeStudents: Number(data.activeStudents || 0),
    facultyCount: Number(data.facultyCount || 0),
    createdAt: new Date().toISOString(),
  };
  if (mode === 'mongo') {
    return (await models.Institution.create(doc)).toObject();
  }
  ensureLocalLoaded().institutions.unshift(doc);
  persistLocal();
  return doc;
}

// -------- Users --------
export async function findUserByEmail(email) {
  const normalized = String(email || '').trim().toLowerCase();
  if (mode === 'mongo') {
    return models.User.findOne({ email: normalized }).lean();
  }
  return ensureLocalLoaded().users.find((u) => u.email.toLowerCase() === normalized) || null;
}

export async function findUserById(id) {
  if (mode === 'mongo') {
    return models.User.findOne({ id }).lean();
  }
  return ensureLocalLoaded().users.find((u) => u.id === id) || null;
}

export async function findDemoUserByRole(role) {
  if (mode === 'mongo') {
    return models.User.findOne({ role }).lean();
  }
  return ensureLocalLoaded().users.find((u) => u.role === role) || null;
}

export async function createUser(user) {
  const doc = {
    id: user.id || makeId('usr'),
    institutionId: user.institutionId || 'inst_meridian',
    name: user.name,
    email: String(user.email).trim().toLowerCase(),
    passwordHash: user.passwordHash,
    role: user.role || 'student',
    department: user.department || 'General Studies',
    title: user.title || '',
    classSection: user.classSection || '',
    status: 'active',
    avatarInitials: user.name
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join(''),
    createdAt: new Date().toISOString(),
  };
  if (mode === 'mongo') {
    return (await models.User.create(doc)).toObject();
  }
  ensureLocalLoaded().users.push(doc);
  persistLocal();
  return doc;
}

// -------- Generic Multi-Tenant Entities --------
export async function listEntities(collection, institutionId, { search, status, limit = 100, offset = 0 } = {}) {
  let rows = [];
  if (mode === 'mongo') {
    const filter = institutionId === '*' ? { collection } : { collection, institutionId };
    const docs = await models.Entity.find(filter).sort({ updatedAt: -1 }).lean();
    rows = docs.map((d) => ({ id: d.id, institutionId: d.institutionId, ...d.data, createdAt: d.createdAt, updatedAt: d.updatedAt }));
  } else {
    rows = ensureLocalLoaded().entities
      .filter((e) => e.collection === collection && (institutionId === '*' || e.institutionId === institutionId))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .map((d) => ({ id: d.id, institutionId: d.institutionId, ...d.data, createdAt: d.createdAt, updatedAt: d.updatedAt }));
  }

  if (status && status !== 'all') {
    const s = String(status).toLowerCase();
    rows = rows.filter((r) => String(r.status || '').toLowerCase() === s);
  }
  if (search) {
    const q = String(search).toLowerCase();
    rows = rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
  }

  const total = rows.length;
  const items = rows.slice(Number(offset), Number(offset) + Number(limit));
  return { items, total };
}

export async function createEntity(collection, institutionId, data) {
  const id = data.id || makeId(collection.slice(0, 3));
  const now = new Date().toISOString();
  const cleanData = { ...data, id };
  if (mode === 'mongo') {
    await models.Entity.create({ id, institutionId, collection, data: cleanData, createdAt: now, updatedAt: now });
  } else {
    ensureLocalLoaded().entities.unshift({ id, institutionId, collection, data: cleanData, createdAt: now, updatedAt: now });
    persistLocal();
  }
  return { ...cleanData, institutionId, createdAt: now, updatedAt: now };
}

export async function updateEntity(collection, institutionId, id, patch) {
  const now = new Date().toISOString();
  if (mode === 'mongo') {
    const filter = institutionId === '*' ? { id, collection } : { id, collection, institutionId };
    const existing = await models.Entity.findOne(filter).lean();
    if (!existing) return null;
    const merged = { ...existing.data, ...patch, id };
    await models.Entity.updateOne(filter, { $set: { data: merged, updatedAt: now } });
    return { ...merged, institutionId: existing.institutionId, updatedAt: now };
  }
  const db = ensureLocalLoaded();
  const idx = db.entities.findIndex(
    (e) => e.id === id && e.collection === collection && (institutionId === '*' || e.institutionId === institutionId)
  );
  if (idx === -1) return null;
  db.entities[idx].data = { ...db.entities[idx].data, ...patch, id };
  db.entities[idx].updatedAt = now;
  persistLocal();
  return { ...db.entities[idx].data, institutionId: db.entities[idx].institutionId, updatedAt: now };
}

export async function deleteEntity(collection, institutionId, id) {
  if (mode === 'mongo') {
    const filter = institutionId === '*' ? { id, collection } : { id, collection, institutionId };
    const res = await models.Entity.deleteOne(filter);
    return res.deletedCount > 0;
  }
  const db = ensureLocalLoaded();
  const idx = db.entities.findIndex(
    (e) => e.id === id && e.collection === collection && (institutionId === '*' || e.institutionId === institutionId)
  );
  if (idx === -1) return false;
  db.entities.splice(idx, 1);
  persistLocal();
  return true;
}

// -------- RAG Documents & Vector Search --------
export async function listRagDocuments(user) {
  let docs;
  if (mode === 'mongo') {
    const filter = user.role === 'super_admin' ? {} : { institutionId: user.institutionId };
    docs = await models.RagDocument.find(filter).sort({ createdAt: -1 }).lean();
  } else {
    docs = [...ensureLocalLoaded().ragDocuments];
  }
  return docs.filter((d) => canAccessDocument(d, user));
}

export async function saveRagDocumentWithChunks(doc, chunks) {
  if (mode === 'mongo') {
    await models.RagDocument.create(doc);
    if (chunks.length > 0) await models.RagChunk.insertMany(chunks);
    return doc;
  }
  const db = ensureLocalLoaded();
  db.ragDocuments.unshift(doc);
  db.ragChunks.push(...chunks);
  persistLocal();
  return doc;
}

export async function deleteRagDocument(docId, user) {
  let doc = null;
  if (mode === 'mongo') {
    doc = await models.RagDocument.findOne({ id: docId }).lean();
    if (!doc || !canAccessDocument(doc, user)) return false;
    await models.RagDocument.deleteOne({ id: docId });
    await models.RagChunk.deleteMany({ documentId: docId });
    return true;
  }
  const db = ensureLocalLoaded();
  const idx = db.ragDocuments.findIndex((d) => d.id === docId);
  if (idx === -1) return false;
  doc = db.ragDocuments[idx];
  if (!canAccessDocument(doc, user)) return false;
  db.ragDocuments.splice(idx, 1);
  db.ragChunks = db.ragChunks.filter((c) => c.documentId !== docId);
  persistLocal();
  return true;
}

export async function searchRagChunks({ query, queryEmbedding, user, topK = 5, subject }) {
  // Attempt native MongoDB Atlas $vectorSearch when connected with real embeddings
  if (mode === 'mongo' && Array.isArray(queryEmbedding) && queryEmbedding.length > 0) {
    try {
      const filter = {};
      if (user.role !== 'super_admin') {
        filter.institutionId = { $eq: user.institutionId };
        filter.allowedRoles = { $eq: user.role };
      }
      if (subject && subject !== 'All') {
        filter.subject = { $eq: subject };
      }
      const pipeline = [
        {
          $vectorSearch: {
            index: env.MONGODB_VECTOR_INDEX,
            path: 'embedding',
            queryVector: queryEmbedding,
            numCandidates: Math.max(40, topK * 10),
            limit: topK,
            ...(Object.keys(filter).length > 0 ? { filter } : {}),
          },
        },
        {
          $project: {
            id: 1,
            documentId: 1,
            documentTitle: 1,
            subject: 1,
            chunkIndex: 1,
            content: 1,
            tokenEstimate: 1,
            score: { $meta: 'vectorSearchScore' },
          },
        },
      ];
      const results = await models.RagChunk.aggregate(pipeline);
      if (results.length > 0) {
        return results.map((r) => ({ ...r, retrievalMethod: 'atlas_vector_search' }));
      }
    } catch (err) {
      console.warn('[RAG] Atlas $vectorSearch unavailable, falling back to hybrid ranking:', err.message);
    }
  }

  let candidateChunks = [];
  if (mode === 'mongo') {
    const filter = user.role === 'super_admin' ? {} : { institutionId: user.institutionId };
    candidateChunks = await models.RagChunk.find(filter).lean();
  } else {
    candidateChunks = ensureLocalLoaded().ragChunks;
  }

  const accessible = candidateChunks.filter((c) => {
    if (!canAccessDocument(c, user)) return false;
    if (subject && subject !== 'All' && c.subject !== subject) return false;
    return true;
  });

  return rankChunks(accessible, query, queryEmbedding, topK);
}

// -------- Audit Logs --------
export async function addAuditLog(entry) {
  const doc = {
    id: makeId('aud'),
    institutionId: entry.institutionId || 'inst_meridian',
    actorId: entry.actorId || 'system',
    actorName: entry.actorName || 'System',
    actorRole: entry.actorRole || 'system',
    action: entry.action,
    resource: entry.resource,
    resourceId: entry.resourceId || '',
    severity: entry.severity || 'info',
    metadata: entry.metadata || {},
    ipAddress: entry.ipAddress || '',
    createdAt: new Date().toISOString(),
  };
  if (mode === 'mongo') {
    await models.AuditLog.create(doc);
    return doc;
  }
  const db = ensureLocalLoaded();
  db.auditLogs.unshift(doc);
  if (db.auditLogs.length > 500) db.auditLogs.length = 500;
  persistLocal();
  return doc;
}

export async function listAuditLogs(user, limit = 100) {
  if (mode === 'mongo') {
    const filter = user.role === 'super_admin' ? {} : { institutionId: user.institutionId };
    return models.AuditLog.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
  }
  return ensureLocalLoaded()
    .auditLogs.filter((a) => user.role === 'super_admin' || a.institutionId === user.institutionId)
    .slice(0, limit);
}
