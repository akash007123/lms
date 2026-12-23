import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import {
  generateText,
  generateJson,
  generateEmbeddings,
  extractPdfTextWithGemini,
  synthesizeSpeech,
  transcribeAudio,
} from '../services/geminiService.js';
import { chunkText } from '../services/ragUtils.js';
import {
  listRagDocuments,
  saveRagDocumentWithChunks,
  deleteRagDocument,
  searchRagChunks,
  addAuditLog,
  listEntities,
} from '../db/store.js';
import { makeId } from '../utils/security.js';
import { hasGeminiKey } from '../config/env.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.use(requireAuth);

// ---- 1. AI Student Tutor & Teacher Assistant ----
router.post('/tutor', async (req, res, next) => {
  try {
    const schema = z.object({
      prompt: z.string().min(2).max(4000),
      subject: z.string().max(80).optional(),
      mode: z.enum(['student_tutor', 'teacher_assistant', 'executive_advisor']).default('student_tutor'),
      history: z
        .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string() }))
        .max(12)
        .optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please provide a valid question.' });

    const { prompt, subject = 'General Academics', mode, history = [] } = parsed.data;

    const systemMap = {
      student_tutor: `You are an expert university tutor in ${subject}. Explain difficult concepts clearly using step-by-step intuition, worked examples, and brief check-for-understanding questions. Format cleanly with headings and bullet points.`,
      teacher_assistant: `You are an experienced pedagogical coach and teaching assistant for ${subject}. Provide practical classroom strategies, differentiated instruction tips, rubric ideas, and curriculum alignment recommendations.`,
      executive_advisor: `You are an institutional academic strategist advising a school principal or university dean. Give concise, data-oriented recommendations focusing on retention, attendance, faculty workload, and measurable learning outcomes.`,
    };

    const transcript = history
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
      .join('\n\n');
    const fullPrompt = transcript ? `${transcript}\n\nUser: ${prompt}` : prompt;

    const text = await generateText({
      prompt: fullPrompt,
      systemInstruction: systemMap[mode],
      thinkingLevel: 'low',
    });

    res.json({ reply: text, mode, subject });
  } catch (err) {
    next(err);
  }
});

// ---- 2. AI Content Generation Studio ----
router.post('/studio', requireRoles('super_admin', 'admin', 'principal', 'teacher', 'student'), async (req, res, next) => {
  try {
    const schema = z.object({
      contentType: z.enum([
        'lesson_plan',
        'notes',
        'summary',
        'presentation',
        'assignment',
        'teaching_recommendations',
        'management_report',
        'study_plan',
        'performance_analysis',
      ]),
      topic: z.string().min(2).max(300),
      subject: z.string().max(100).default('General'),
      level: z.string().max(80).default('Undergraduate'),
      details: z.string().max(2000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please provide a valid topic and content type.' });

    const { contentType, topic, subject, level, details = '' } = parsed.data;

    // Enrich institutional executive reports with real DB counts
    let contextBlock = '';
    if (contentType === 'management_report' || contentType === 'performance_analysis') {
      const [students, courses, fees] = await Promise.all([
        listEntities('students', req.institutionScope, { limit: 200 }),
        listEntities('courses', req.institutionScope, { limit: 100 }),
        listEntities('fees', req.institutionScope, { limit: 200 }),
      ]);
      const avgAtt = students.items.length
        ? (students.items.reduce((a, s) => a + Number(s.attendance || 0), 0) / students.items.length).toFixed(1)
        : '0';
      const atRisk = students.items.filter((s) => s.riskLevel === 'High').length;
      const feeCollected = fees.items.reduce((a, f) => a + Number(f.paid || 0), 0);
      contextBlock = `\nReal institutional snapshot: ${students.total} students tracked, avg attendance ${avgAtt}%, ${atRisk} high-risk students, ${courses.total} active courses, $${feeCollected.toLocaleString()} fee revenue collected.`;
    }

    const prompts = {
      lesson_plan: `Create a structured 60-minute lesson plan on "${topic}" for ${level} ${subject}. Include Learning Objectives, Warm-Up, Core Instruction timeline, Guided Practice, Assessment Check, and Differentiation Notes.`,
      notes: `Generate comprehensive, well-structured revision notes on "${topic}" (${level} ${subject}) with key definitions, core principles, formulas or frameworks, common misconceptions, and a quick recap.`,
      summary: `Create a crisp executive study summary of "${topic}" (${subject}, ${level}) highlighting the 5 most essential takeaways, key terms, and practical applications.`,
      presentation: `Design a 10-slide academic presentation outline for "${topic}" (${subject}, ${level}). For each slide give: Slide Title, 3–4 concise bullet points, Visual/Diagram suggestion, and Brief Speaker Note.`,
      assignment: `Create a graded academic assignment on "${topic}" (${subject}, ${level}) including Task Overview, 3 progressive problems/deliverables, Submission Guidelines, and a clear 100-point Evaluation Rubric.`,
      teaching_recommendations: `Provide actionable, evidence-based teaching recommendations for helping ${level} students master "${topic}" in ${subject}, including formative assessment checkpoints and intervention ideas for struggling learners.`,
      management_report: `Write a formal Executive Institutional Academic Report focusing on "${topic}". Use the following live metrics to ground your findings, risks, and 90-day strategic action plan:${contextBlock}`,
      study_plan: `Build a personalized 14-day study plan for mastering "${topic}" (${subject}, ${level}). Organize by week and daily focus blocks with active recall tasks, practice milestones, and review checkpoints.`,
      performance_analysis: `Analyze student learning performance and risk factors around "${topic}" (${subject}). Ground observations in the institutional context and propose concrete early-intervention steps:${contextBlock}`,
    };

    const output = await generateText({
      prompt: `${prompts[contentType]}${details ? `\nAdditional instructions: ${details}` : ''}`,
      systemInstruction: 'You are an expert enterprise education content architect. Write crisp, accurate, cleanly formatted Markdown ready for classroom or leadership use.',
    });

    await addAuditLog({
      institutionId: req.user.institutionId,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'ai.studio.generated',
      resource: contentType,
      metadata: { topic, subject },
    });

    res.json({ contentType, topic, subject, output });
  } catch (err) {
    next(err);
  }
});

// ---- 3. AI Question Paper Generator (Structured JSON) ----
router.post('/question-paper', requireRoles('super_admin', 'admin', 'principal', 'teacher'), async (req, res, next) => {
  try {
    const schema = z.object({
      subject: z.string().min(2).max(100),
      topic: z.string().min(2).max(200),
      difficulty: z.enum(['Easy', 'Medium', 'Hard', 'Balanced']).default('Balanced'),
      totalMarks: z.number().min(10).max(200).default(50),
      questionCount: z.number().min(3).max(20).default(8),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid question paper parameters.' });

    const { subject, topic, difficulty, totalMarks, questionCount } = parsed.data;
    const paper = await generateJson({
      prompt: `Generate a formal academic question paper for ${subject} covering "${topic}". Difficulty: ${difficulty}. Total marks: ${totalMarks}. Number of questions: ${questionCount}. Mix MCQs, short-answer, and analytical long-answer questions so their marks sum exactly to ${totalMarks}.`,
      systemInstruction: 'You are a university examination board controller producing balanced, unambiguous question papers with accurate answer keys.',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          subject: { type: 'string' },
          durationMinutes: { type: 'integer' },
          totalMarks: { type: 'integer' },
          instructions: { type: 'array', items: { type: 'string' } },
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                number: { type: 'integer' },
                type: { type: 'string' },
                difficulty: { type: 'string' },
                marks: { type: 'integer' },
                prompt: { type: 'string' },
                options: { type: 'array', items: { type: 'string' } },
                answerKey: { type: 'string' },
              },
              required: ['number', 'type', 'difficulty', 'marks', 'prompt', 'answerKey'],
            },
          },
        },
        required: ['title', 'subject', 'durationMinutes', 'totalMarks', 'instructions', 'questions'],
      },
    });
    res.json(paper);
  } catch (err) {
    next(err);
  }
});

// ---- 4. AI Quiz & Flashcard Generator (Structured JSON) ----
router.post('/quiz-flashcards', async (req, res, next) => {
  try {
    const schema = z.object({
      topic: z.string().min(2).max(200),
      subject: z.string().max(100).default('General'),
      mode: z.enum(['quiz', 'flashcards']).default('quiz'),
      count: z.number().min(3).max(12).default(5),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid quiz or flashcard parameters.' });

    const { topic, subject, mode, count } = parsed.data;
    if (mode === 'quiz') {
      const data = await generateJson({
        prompt: `Create ${count} multiple-choice practice questions on "${topic}" (${subject}) with 4 options each, the exact correct option text, and a brief clear explanation.`,
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctAnswer: { type: 'string' },
                  explanation: { type: 'string' },
                },
                required: ['question', 'options', 'correctAnswer', 'explanation'],
              },
            },
          },
          required: ['title', 'items'],
        },
      });
      return res.json({ mode, ...data });
    }

    const data = await generateJson({
      prompt: `Create ${count} concise active-recall study flashcards on "${topic}" (${subject}). Each flashcard needs a crisp front question/term and a clear back explanation/definition.`,
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          cards: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                front: { type: 'string' },
                back: { type: 'string' },
                hint: { type: 'string' },
              },
              required: ['front', 'back'],
            },
          },
        },
        required: ['title', 'cards'],
      },
    });
    res.json({ mode, ...data });
  } catch (err) {
    next(err);
  }
});

// ---- 5. AI Answer Evaluation Assistant ----
router.post('/evaluate-answer', requireRoles('super_admin', 'admin', 'principal', 'teacher'), async (req, res, next) => {
  try {
    const schema = z.object({
      question: z.string().min(5).max(1500),
      rubric: z.string().max(1500).optional(),
      studentAnswer: z.string().min(3).max(5000),
      maxMarks: z.number().min(1).max(100).default(10),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please provide the question and student answer.' });

    const { question, rubric = '', studentAnswer, maxMarks } = parsed.data;
    const evaluation = await generateJson({
      prompt: `Evaluate the student answer objectively out of ${maxMarks} marks.\nQuestion: ${question}\n${rubric ? `Rubric / Expected Points: ${rubric}\n` : ''}Student Answer: ${studentAnswer}`,
      systemInstruction: 'You are a fair, constructive academic grader. Score accurately based on correctness, reasoning depth, and completeness.',
      schema: {
        type: 'object',
        properties: {
          awardedMarks: { type: 'number' },
          maxMarks: { type: 'number' },
          percentage: { type: 'number' },
          strengths: { type: 'array', items: { type: 'string' } },
          improvements: { type: 'array', items: { type: 'string' } },
          feedbackSummary: { type: 'string' },
        },
        required: ['awardedMarks', 'maxMarks', 'percentage', 'strengths', 'improvements', 'feedbackSummary'],
      },
    });
    res.json(evaluation);
  } catch (err) {
    next(err);
  }
});

// ---- 6. AI Voice Learning Assistant (TTS & Transcribe) ----
router.post('/voice/tts', async (req, res, next) => {
  try {
    const schema = z.object({
      text: z.string().min(1).max(2000),
      voice: z.enum(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']).default('Kore'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Text is required for speech synthesis.' });
    const audio = await synthesizeSpeech(parsed.data.text, parsed.data.voice);
    res.json(audio);
  } catch (err) {
    next(err);
  }
});

router.post('/voice/transcribe', async (req, res, next) => {
  try {
    const schema = z.object({
      audioBase64: z.string().min(10),
      mimeType: z.string().max(50).default('audio/webm'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Audio payload is required.' });
    const transcript = await transcribeAudio(parsed.data.audioBase64, parsed.data.mimeType);
    res.json({ transcript });
  } catch (err) {
    next(err);
  }
});

// ---- 7. RAG Knowledge Base & Vector Search ----
router.get('/rag/documents', async (req, res, next) => {
  try {
    const docs = await listRagDocuments(req.user);
    res.json({ items: docs, total: docs.length });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/rag/upload',
  requireRoles('super_admin', 'admin', 'principal', 'teacher'),
  upload.single('file'),
  async (req, res, next) => {
    try {
      const title = String(req.body.title || req.file?.originalname || 'Untitled Document').trim();
      const subject = String(req.body.subject || 'General').trim();
      const category = String(req.body.category || 'Lecture Notes').trim();
      const rawRoles = req.body.allowedRoles;
      const allowedRoles = Array.isArray(rawRoles)
        ? rawRoles
        : typeof rawRoles === 'string' && rawRoles.trim()
          ? rawRoles.split(',').map((r) => r.trim()).filter(Boolean)
          : ['admin', 'principal', 'teacher', 'student'];

      let textContent = String(req.body.textContent || '').trim();
      let fileName = 'pasted_notes.md';
      let mimeType = 'text/plain';
      let sizeBytes = Buffer.byteLength(textContent, 'utf8');

      if (req.file) {
        fileName = req.file.originalname;
        mimeType = req.file.mimetype || 'text/plain';
        sizeBytes = req.file.size;
        if (mimeType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf')) {
          const base64Pdf = req.file.buffer.toString('base64');
          textContent = await extractPdfTextWithGemini(base64Pdf, 'application/pdf');
        } else {
          textContent = req.file.buffer.toString('utf8');
        }
      }

      if (!textContent || textContent.length < 20) {
        return res.status(400).json({ error: 'Please upload a readable document or paste at least 20 characters of text.' });
      }

      const rawChunks = chunkText(textContent, { chunkSize: 700, overlap: 120 });
      const docId = makeId('rag_doc');

      let embeddings = [];
      let status = 'pending_embeddings';
      if (hasGeminiKey()) {
        try {
          const textsToEmbed = rawChunks.slice(0, 20).map((c) => c.content);
          embeddings = await generateEmbeddings(textsToEmbed);
          status = 'indexed';
        } catch (err) {
          console.warn('[RAG] Embedding generation warning:', err.message);
          status = 'pending_embeddings';
        }
      }

      const doc = {
        id: docId,
        institutionId: req.user.institutionId,
        title,
        fileName,
        category,
        subject,
        mimeType,
        sizeBytes,
        allowedRoles,
        uploadedBy: req.user.id,
        uploadedByName: req.user.name,
        chunkCount: rawChunks.length,
        embeddingModel: 'gemini-embedding-2',
        status,
        summary: textContent.slice(0, 220).replace(/\s+/g, ' ') + (textContent.length > 220 ? '…' : ''),
        createdAt: new Date().toISOString(),
      };

      const chunks = rawChunks.map((c, idx) => ({
        id: `${docId}_c_${idx}`,
        documentId: docId,
        institutionId: req.user.institutionId,
        documentTitle: title,
        subject,
        allowedRoles,
        ...c,
        embedding: embeddings[idx] || [],
        createdAt: doc.createdAt,
      }));

      await saveRagDocumentWithChunks(doc, chunks);
      await addAuditLog({
        institutionId: req.user.institutionId,
        actorId: req.user.id,
        actorName: req.user.name,
        actorRole: req.user.role,
        action: 'rag.document.uploaded',
        resource: 'rag_documents',
        resourceId: docId,
        metadata: { title, chunks: chunks.length, status },
      });

      res.status(201).json(doc);
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/rag/documents/:id', requireRoles('super_admin', 'admin', 'principal', 'teacher'), async (req, res, next) => {
  try {
    const ok = await deleteRagDocument(req.params.id, req.user);
    if (!ok) return res.status(404).json({ error: 'Document not found or access denied.' });
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

router.post('/rag/query', async (req, res, next) => {
  try {
    const schema = z.object({
      query: z.string().min(2).max(2000),
      subject: z.string().max(80).optional(),
      topK: z.number().min(1).max(10).default(4),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please enter a valid question.' });

    const { query, subject, topK } = parsed.data;
    let queryEmbedding = null;
    if (hasGeminiKey()) {
      try {
        const vecs = await generateEmbeddings([query]);
        queryEmbedding = vecs[0] || null;
      } catch (err) {
        console.warn('[RAG] Query embedding skipped:', err.message);
      }
    }

    const sources = await searchRagChunks({
      query,
      queryEmbedding,
      user: req.user,
      topK,
      subject,
    });

    const contextText = sources
      .map((s, idx) => `[Source ${idx + 1}: ${s.documentTitle} | Chunk #${s.chunkIndex + 1}]\n${s.content}`)
      .join('\n\n---\n\n');

    const answer = await generateText({
      prompt: `Context from institution documents (tenant-isolated, role-filtered):\n\n${contextText || 'No matching document excerpts found.'}\n\nQuestion: ${query}\n\nAnswer accurately using ONLY the provided institutional sources whenever possible. Cite source numbers like [Source 1] inline. If the context does not contain the answer, clearly state that it is not covered in the indexed documents.`,
      systemInstruction: 'You are the Scholaris RAG Knowledge Assistant. Be factual, grounded, and always cite the matching document source indices.',
    });

    res.json({
      query,
      answer,
      sources: sources.map((s) => ({
        id: s.id,
        documentId: s.documentId,
        documentTitle: s.documentTitle,
        subject: s.subject,
        chunkIndex: s.chunkIndex,
        excerpt: s.content.slice(0, 260) + (s.content.length > 260 ? '…' : ''),
        score: s.score,
        retrievalMethod: s.retrievalMethod,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
