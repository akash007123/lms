import mongoose from 'mongoose';

const { Schema } = mongoose;

const InstitutionSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true },
    type: { type: String, enum: ['university', 'college', 'k12', 'academy'], default: 'college' },
    city: String,
    country: String,
    status: { type: String, enum: ['active', 'trial', 'suspended'], default: 'active' },
    plan: { type: String, enum: ['enterprise', 'growth', 'starter'], default: 'enterprise' },
    studentCapacity: Number,
    domain: String,
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

const UserSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    institutionId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
      required: true,
      index: true,
    },
    department: String,
    title: String,
    classSection: String,
    status: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active' },
    avatarInitials: String,
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

const RagDocumentSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    institutionId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    fileName: String,
    category: { type: String, default: 'Textbook' },
    subject: String,
    mimeType: String,
    sizeBytes: Number,
    allowedRoles: { type: [String], default: ['admin', 'principal', 'teacher', 'student'] },
    uploadedBy: String,
    uploadedByName: String,
    chunkCount: { type: Number, default: 0 },
    embeddingModel: { type: String, default: 'gemini-embedding-2' },
    status: { type: String, enum: ['indexed', 'processing', 'pending_embeddings'], default: 'indexed' },
    summary: String,
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

const RagChunkSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    documentId: { type: String, required: true, index: true },
    institutionId: { type: String, required: true, index: true },
    documentTitle: String,
    subject: String,
    allowedRoles: { type: [String], default: ['admin', 'principal', 'teacher', 'student'] },
    chunkIndex: { type: Number, required: true },
    content: { type: String, required: true },
    tokenEstimate: Number,
    embedding: { type: [Number], default: [] },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

// Flexible multi-tenant entity collection schema for LMS & ERP operational modules
const GenericEntitySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    institutionId: { type: String, required: true, index: true },
    collection: { type: String, required: true, index: true },
    data: { type: Schema.Types.Mixed, required: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

GenericEntitySchema.index({ institutionId: 1, collection: 1 });

const AuditLogSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    institutionId: { type: String, required: true, index: true },
    actorId: String,
    actorName: String,
    actorRole: String,
    action: { type: String, required: true },
    resource: { type: String, required: true },
    resourceId: String,
    severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'info' },
    metadata: Schema.Types.Mixed,
    ipAddress: String,
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

export const ATLAS_VECTOR_SEARCH_INDEX_DEF = {
  name: process.env.MONGODB_VECTOR_INDEX || 'rag_vector_index',
  type: 'vectorSearch',
  definition: {
    fields: [
      {
        type: 'vector',
        path: 'embedding',
        numDimensions: 768,
        similarity: 'cosine',
      },
      { type: 'filter', path: 'institutionId' },
      { type: 'filter', path: 'allowedRoles' },
      { type: 'filter', path: 'subject' },
    ],
  },
};

export const models = {
  Institution: mongoose.models.Institution || mongoose.model('Institution', InstitutionSchema),
  User: mongoose.models.User || mongoose.model('User', UserSchema),
  RagDocument: mongoose.models.RagDocument || mongoose.model('RagDocument', RagDocumentSchema),
  RagChunk: mongoose.models.RagChunk || mongoose.model('RagChunk', RagChunkSchema),
  Entity: mongoose.models.Entity || mongoose.model('Entity', GenericEntitySchema),
  AuditLog: mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema),
};
