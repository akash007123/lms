import { Router } from 'express';
import {
  listEntities,
  createEntity,
  updateEntity,
  deleteEntity,
  listInstitutions,
  createInstitution,
  listAuditLogs,
  addAuditLog,
} from '../db/store.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { sanitizeObject, sanitizeCsvCell } from '../utils/security.js';

const router = Router();

// Strict server-side RBAC matrix for every collection
const COLLECTION_POLICY = {
  students: {
    read: ['super_admin', 'admin', 'principal', 'teacher'],
    write: ['super_admin', 'admin', 'principal'],
  },
  teachers: {
    read: ['super_admin', 'admin', 'principal', 'teacher'],
    write: ['super_admin', 'admin', 'principal'],
  },
  departments: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal'],
  },
  classes: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal'],
  },
  subjects: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal'],
  },
  courses: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher'],
  },
  curriculum: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher'],
  },
  materials: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher'],
  },
  videos: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher'],
  },
  assignments: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher'],
  },
  homework: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher'],
  },
  exams: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher'],
  },
  questions: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher'],
  },
  results: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher'],
  },
  attendance: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher'],
  },
  timetable: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal'],
  },
  liveClasses: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher'],
  },
  fees: {
    read: ['super_admin', 'admin', 'principal', 'student'],
    write: ['super_admin', 'admin'],
  },
  library: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin'],
  },
  transport: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin'],
  },
  hostel: {
    read: ['super_admin', 'admin', 'principal', 'student'],
    write: ['super_admin', 'admin'],
  },
  certificates: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal'],
  },
  events: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher'],
  },
  support: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
  },
  notifications: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher'],
  },
  discussions: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
  },
  messages: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
  },
  leaderboard: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher'],
  },
  guardians: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal'],
  },
  settings: {
    read: ['super_admin', 'admin', 'principal'],
    write: ['super_admin', 'admin'],
  },
  submissions: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
  },
  tutorThreads: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
  },
  studyTasks: {
    read: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
    write: ['super_admin', 'admin', 'principal', 'teacher', 'student'],
  },
};

function checkCollectionPolicy(collection, action, user) {
  const policy = COLLECTION_POLICY[collection];
  if (!policy) return { allowed: false, status: 404, error: `Unknown module collection: ${collection}` };
  if (!policy[action].includes(user.role)) {
    return { allowed: false, status: 403, error: `Your role (${user.role}) does not have ${action} access to ${collection}.` };
  }
  return { allowed: true };
}

router.use(requireAuth);

// Institutions (multi-tenant SaaS)
router.get('/institutions', requireRoles('super_admin', 'admin', 'principal'), async (req, res, next) => {
  try {
    const all = await listInstitutions();
    const filtered =
      req.user.role === 'super_admin'
        ? all
        : all.filter((i) => i.id === req.user.institutionId);
    res.json({ items: filtered, total: filtered.length });
  } catch (err) {
    next(err);
  }
});

router.post('/institutions', requireRoles('super_admin'), async (req, res, next) => {
  try {
    const body = sanitizeObject(req.body || {});
    if (!body.name || typeof body.name !== 'string') {
      return res.status(400).json({ error: 'Institution name is required.' });
    }
    const created = await createInstitution(body);
    await addAuditLog({
      institutionId: created.id,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'tenant.created',
      resource: 'institutions',
      resourceId: created.id,
      metadata: { name: created.name },
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

// Audit logs
router.get('/audit-logs', requireRoles('super_admin', 'admin', 'principal'), async (req, res, next) => {
  try {
    const limit = Math.min(200, Number(req.query.limit || 100));
    const items = await listAuditLogs(req.user, limit);
    res.json({ items, total: items.length });
  } catch (err) {
    next(err);
  }
});

// Generic CSV export with formula-injection protection
router.get('/entities/:collection/export', async (req, res, next) => {
  try {
    const { collection } = req.params;
    const check = checkCollectionPolicy(collection, 'read', req.user);
    if (!check.allowed) return res.status(check.status).json({ error: check.error });

    const { items } = await listEntities(collection, req.institutionScope, { limit: 1000 });
    if (items.length === 0) {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${collection}.csv"`);
      return res.send('id\n');
    }
    const keys = Object.keys(items[0]).filter((k) => k !== 'banner' && k !== 'thumbnail' && typeof items[0][k] !== 'object');
    const lines = [
      keys.map(sanitizeCsvCell).join(','),
      ...items.map((row) => keys.map((k) => sanitizeCsvCell(row[k])).join(',')),
    ];
    await addAuditLog({
      institutionId: req.user.institutionId,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'report.exported',
      resource: collection,
      metadata: { rows: items.length, format: 'csv' },
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="scholaris_${collection}.csv"`);
    res.send(lines.join('\n'));
  } catch (err) {
    next(err);
  }
});

// Helper matching client grading scale for server-authoritative exam grading
function gradeFromScore(score, maxScore = 100) {
  const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;
  if (pct >= 93) return { grade: 'A+', gpaPoints: 4.0 };
  if (pct >= 88) return { grade: 'A', gpaPoints: 3.7 };
  if (pct >= 82) return { grade: 'B+', gpaPoints: 3.3 };
  if (pct >= 75) return { grade: 'B', gpaPoints: 3.0 };
  if (pct >= 60) return { grade: 'C', gpaPoints: 2.3 };
  return { grade: 'F', gpaPoints: 0.0 };
}

// Server-authoritative online examination submission & persistence
router.post('/exams/submit', async (req, res, next) => {
  try {
    const body = sanitizeObject(req.body || {});
    const answers = body.answers && typeof body.answers === 'object' ? body.answers : {};
    const subjectFilter = typeof body.subject === 'string' && body.subject !== 'All' ? body.subject : '';
    const examTitle = String(body.examTitle || (subjectFilter ? `${subjectFilter} Online Assessment` : 'Mixed Online Assessment')).slice(0, 120);

    const { items: allQuestions } = await listEntities('questions', req.institutionScope, { limit: 500 });
    const examQuestions = allQuestions.filter((q) => {
      const isMcq = Array.isArray(q.options) && q.options.length > 0;
      if (!isMcq) return false;
      if (subjectFilter && String(q.subject || '').toLowerCase() !== subjectFilter.toLowerCase()) return false;
      return true;
    });

    if (examQuestions.length === 0) {
      return res.status(400).json({ error: 'No objective questions available for this exam.' });
    }

    let earnedMarks = 0;
    let totalMarks = 0;
    const breakdown = examQuestions.map((q) => {
      const marks = Number(q.marks || 2);
      const selectedAnswer = String(answers[q.id] ?? '');
      const correctAnswer = String(q.answer ?? '');
      const isCorrect = selectedAnswer !== '' && selectedAnswer === correctAnswer;
      totalMarks += marks;
      if (isCorrect) earnedMarks += marks;
      return {
        questionId: q.id,
        selectedAnswer,
        correctAnswer,
        isCorrect,
        marksAwarded: isCorrect ? marks : 0,
        maxMarks: marks,
      };
    });

    const { grade, gpaPoints } = gradeFromScore(earnedMarks, totalMarks || 1);
    const targetInst = req.institutionScope === '*' ? req.user.institutionId : req.institutionScope;

    // Look up roll number if student exists in roster
    const { items: students } = await listEntities('students', targetInst, { limit: 200 });
    const matchedStudent = students.find((s) => String(s.email || '').toLowerCase() === req.user.email.toLowerCase());

    const resultRecord = await createEntity('results', targetInst, {
      studentName: req.user.name,
      rollNo: matchedStudent?.rollNo || req.user.id.toUpperCase(),
      course: subjectFilter || 'MIXED',
      exam: examTitle,
      score: earnedMarks,
      maxScore: totalMarks,
      grade,
      gpaPoints,
      status: 'Published',
      submittedAt: new Date().toISOString(),
      source: 'online_exam',
    });

    // Award XP on leaderboard if student matches an entry
    const { items: leaders } = await listEntities('leaderboard', targetInst, { limit: 100 });
    const leader = leaders.find((l) => String(l.studentName || '').toLowerCase() === req.user.name.toLowerCase());
    if (leader && earnedMarks > 0) {
      const xpGain = earnedMarks * 15;
      await updateEntity('leaderboard', targetInst, leader.id, {
        xp: Number(leader.xp || 0) + xpGain,
      });
    }

    await addAuditLog({
      institutionId: targetInst,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'exam.submitted',
      resource: 'results',
      resourceId: resultRecord.id,
      metadata: { examTitle, score: `${earnedMarks}/${totalMarks}`, grade },
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`inst:${targetInst}`).emit('entity:updated', { collection: 'results', operation: 'create', item: resultRecord });
    }

    res.status(201).json({
      result: resultRecord,
      earnedMarks,
      totalMarks,
      grade,
      gpaPoints,
      breakdown,
    });
  } catch (err) {
    next(err);
  }
});

// Bulk daily attendance roll-call upsert for staff
router.post('/attendance/bulk', requireRoles('super_admin', 'admin', 'principal', 'teacher'), async (req, res, next) => {
  try {
    const body = sanitizeObject(req.body || {});
    const date = String(body.date || '').trim();
    const classSection = String(body.classSection || '').trim();
    const records = Array.isArray(body.records) ? body.records : [];
    if (!date || !classSection || records.length === 0) {
      return res.status(400).json({ error: 'Date, class section, and at least one student record are required.' });
    }

    const targetInst = req.institutionScope === '*' ? req.user.institutionId : req.institutionScope;
    const { items: existing } = await listEntities('attendance', targetInst, { limit: 1000 });
    const allowedStatuses = new Set(['Present', 'Absent', 'Late', 'Excused']);
    const saved = [];

    for (const r of records) {
      const rollNo = String(r.rollNo || '').trim();
      const studentName = String(r.studentName || '').trim();
      const status = allowedStatuses.has(r.status) ? r.status : 'Present';
      if (!studentName) continue;

      const match = existing.find(
        (e) =>
          String(e.date) === date &&
          String(e.classSection) === classSection &&
          ((rollNo && String(e.rollNo) === rollNo) || String(e.studentName) === studentName)
      );

      if (match) {
        const updated = await updateEntity('attendance', targetInst, match.id, {
          status,
          markedBy: req.user.name,
        });
        saved.push(updated);
      } else {
        const created = await createEntity('attendance', targetInst, {
          date,
          classSection,
          rollNo,
          studentName,
          status,
          markedBy: req.user.name,
        });
        saved.push(created);
      }
    }

    await addAuditLog({
      institutionId: targetInst,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'attendance.bulk_saved',
      resource: 'attendance',
      metadata: { date, classSection, count: saved.length },
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`inst:${targetInst}`).emit('entity:updated', { collection: 'attendance', operation: 'bulk' });
    }

    res.json({ saved: saved.length, items: saved });
  } catch (err) {
    next(err);
  }
});

// Record fee invoice payment (mark paid or partial)
router.post('/fees/:id/pay', requireRoles('super_admin', 'admin', 'principal', 'student'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const targetInst = req.institutionScope === '*' ? req.user.institutionId : req.institutionScope;
    const { items } = await listEntities('fees', req.institutionScope, { limit: 500 });
    const invoice = items.find((i) => i.id === id);
    if (!invoice) return res.status(404).json({ error: 'Invoice not found.' });

    // Students can only record payments against their own invoice
    if (req.user.role === 'student') {
      const targetName = String(invoice.studentName || '').toLowerCase();
      if (targetName && !targetName.includes(req.user.name.toLowerCase().split(' ')[0])) {
        return res.status(403).json({ error: 'You can only pay your own fee invoices.' });
      }
    }

    const totalAmount = Number(invoice.amount || 0);
    const currentPaid = Number(invoice.paid || 0);
    const paymentAmount = Number(req.body?.amount ?? Math.max(0, totalAmount - currentPaid));
    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      return res.status(400).json({ error: 'Payment amount must be greater than zero.' });
    }

    const newPaid = Math.min(totalAmount, currentPaid + paymentAmount);
    const newStatus = newPaid >= totalAmount ? 'Paid' : 'Partial';
    const receiptNo = invoice.receiptNo || `RCP-${Date.now().toString().slice(-6)}`;
    const updated = await updateEntity('fees', req.institutionScope, id, {
      paid: newPaid,
      status: newStatus,
      paidAt: new Date().toISOString(),
      receiptNo,
      paymentMethod: String(req.body?.method || 'Campus Portal Transfer').slice(0, 60),
    });

    await addAuditLog({
      institutionId: updated.institutionId || targetInst,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'fees.payment_recorded',
      resource: 'fees',
      resourceId: id,
      metadata: { invoiceNo: invoice.invoiceNo, amount: paymentAmount, status: newStatus },
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// Submit student assignment work
router.post('/assignments/:id/submit', async (req, res, next) => {
  try {
    const { id } = req.params;
    const body = sanitizeObject(req.body || {});
    const responseText = String(body.responseText || '').trim().slice(0, 6000);
    const attachmentUrl = String(body.attachmentUrl || '').trim().slice(0, 500);
    if (!responseText) {
      return res.status(400).json({ error: 'Please provide your written response or submission summary.' });
    }
    if (attachmentUrl && !/^https?:\/\//i.test(attachmentUrl)) {
      return res.status(400).json({ error: 'Attachment URL must begin with http:// or https://.' });
    }

    const { items: assignments } = await listEntities('assignments', req.institutionScope, { limit: 500 });
    const assignment = assignments.find((a) => a.id === id);
    if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });

    const targetInst = assignment.institutionId || (req.institutionScope === '*' ? req.user.institutionId : req.institutionScope);
    const { items: existingSubs } = await listEntities('submissions', targetInst, { limit: 500 });
    const duplicate = existingSubs.find((s) => s.assignmentId === id && s.studentId === req.user.id);

    let submission;
    if (duplicate) {
      submission = await updateEntity('submissions', targetInst, duplicate.id, {
        responseText,
        attachmentUrl,
        submittedAt: new Date().toISOString(),
        status: duplicate.status === 'Graded' ? 'Resubmitted' : 'Submitted',
      });
    } else {
      submission = await createEntity('submissions', targetInst, {
        assignmentId: id,
        assignmentTitle: String(assignment.title || ''),
        course: String(assignment.course || ''),
        studentId: req.user.id,
        studentName: req.user.name,
        responseText,
        attachmentUrl,
        maxScore: Number(assignment.maxMarks || 100),
        score: null,
        feedback: '',
        status: 'Submitted',
        submittedAt: new Date().toISOString(),
      });

      const nextCount = Number(assignment.submitted || 0) + 1;
      await updateEntity('assignments', targetInst, id, { submitted: nextCount });
    }

    await addAuditLog({
      institutionId: targetInst,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'assignment.submitted',
      resource: 'submissions',
      resourceId: submission.id,
      metadata: { assignmentId: id, title: assignment.title },
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`inst:${targetInst}`).emit('entity:updated', { collection: 'submissions', operation: duplicate ? 'update' : 'create', item: submission });
      io.to(`inst:${targetInst}`).emit('entity:updated', { collection: 'assignments', operation: 'update' });
    }

    res.status(duplicate ? 200 : 201).json(submission);
  } catch (err) {
    next(err);
  }
});

// Grade a student assignment submission and sync into official results
router.post('/submissions/:id/grade', requireRoles('super_admin', 'admin', 'principal', 'teacher'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const body = sanitizeObject(req.body || {});
    const { items } = await listEntities('submissions', req.institutionScope, { limit: 500 });
    const submission = items.find((s) => s.id === id);
    if (!submission) return res.status(404).json({ error: 'Submission not found.' });

    const maxScore = Number(submission.maxScore || 100);
    const score = Number(body.score);
    if (!Number.isFinite(score) || score < 0 || score > maxScore) {
      return res.status(400).json({ error: `Score must be a number between 0 and ${maxScore}.` });
    }
    const feedback = String(body.feedback || '').trim().slice(0, 2000);
    const { grade, gpaPoints } = gradeFromScore(score, maxScore || 1);
    const targetInst = submission.institutionId || (req.institutionScope === '*' ? req.user.institutionId : req.institutionScope);

    const updated = await updateEntity('submissions', req.institutionScope, id, {
      score,
      grade,
      feedback,
      gradedBy: req.user.name,
      gradedAt: new Date().toISOString(),
      status: 'Graded',
    });

    // Upsert result record so GPA & report cards reflect graded coursework live
    const { items: existingResults } = await listEntities('results', targetInst, { limit: 500 });
    const matchedResult = existingResults.find(
      (r) => String(r.submissionId || '') === id
    );
    const { items: students } = await listEntities('students', targetInst, { limit: 200 });
    const matchedStudent = students.find(
      (st) => String(st.name || '').toLowerCase() === String(submission.studentName || '').toLowerCase()
    );

    if (matchedResult) {
      await updateEntity('results', targetInst, matchedResult.id, {
        score,
        maxScore,
        grade,
        gpaPoints,
        status: 'Published',
      });
    } else {
      await createEntity('results', targetInst, {
        submissionId: id,
        studentName: submission.studentName,
        rollNo: matchedStudent?.rollNo || String(submission.studentId || '').toUpperCase(),
        course: submission.course || 'COURSE',
        exam: `${submission.assignmentTitle} (Assignment)`,
        score,
        maxScore,
        grade,
        gpaPoints,
        status: 'Published',
        submittedAt: new Date().toISOString(),
        source: 'assignment',
      });
    }

    await addAuditLog({
      institutionId: targetInst,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'submission.graded',
      resource: 'submissions',
      resourceId: id,
      metadata: { studentName: submission.studentName, score: `${score}/${maxScore}`, grade },
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`inst:${targetInst}`).emit('entity:updated', { collection: 'submissions', operation: 'update', item: updated });
      io.to(`inst:${targetInst}`).emit('entity:updated', { collection: 'results', operation: 'update' });
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// List collection entities
router.get('/entities/:collection', async (req, res, next) => {
  try {
    const { collection } = req.params;
    const check = checkCollectionPolicy(collection, 'read', req.user);
    if (!check.allowed) return res.status(check.status).json({ error: check.error });

    const { search, status, limit = 100, offset = 0 } = req.query;
    const result = await listEntities(collection, req.institutionScope, {
      search: typeof search === 'string' ? search : '',
      status: typeof status === 'string' ? status : 'all',
      limit: Math.min(500, Math.max(1, Number(limit) || 100)),
      offset: Math.max(0, Number(offset) || 0),
    });

    // Redact answer keys on question bank queries for students (answers graded server-side)
    if (collection === 'questions' && req.user.role === 'student') {
      const sanitized = result.items.map(({ answer: _answer, ...rest }) => rest);
      return res.json({ items: sanitized, total: result.total });
    }

    // Private per-user collections (AI Tutor threads & personal study plan tasks)
    if (['tutorThreads', 'studyTasks'].includes(collection)) {
      const filtered = result.items.filter((item) => item.ownerId === req.user.id);
      return res.json({ items: filtered, total: filtered.length });
    }

    // Row-level scoping for student privacy on personal collections
    if (req.user.role === 'student' && collection === 'submissions') {
      const filtered = result.items.filter((item) => item.studentId === req.user.id);
      return res.json({ items: filtered, total: filtered.length });
    }

    if (req.user.role === 'student' && ['results', 'attendance', 'fees', 'guardians', 'support'].includes(collection)) {
      const studentName = req.user.name.toLowerCase();
      const filtered = result.items.filter((item) => {
        const target = String(item.studentName || item.recipient || '').toLowerCase();
        return !target || target.includes(studentName.split(' ')[0]);
      });
      return res.json({ items: filtered, total: filtered.length });
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Create entity
router.post('/entities/:collection', async (req, res, next) => {
  try {
    const { collection } = req.params;
    const check = checkCollectionPolicy(collection, 'write', req.user);
    if (!check.allowed) return res.status(check.status).json({ error: check.error });

    const body = sanitizeObject(req.body || {});
    if (['tutorThreads', 'studyTasks'].includes(collection)) {
      body.ownerId = req.user.id;
    }
    const targetInst = req.user.role === 'super_admin' && body.institutionId ? body.institutionId : req.user.institutionId;
    const created = await createEntity(collection, targetInst, body);

    await addAuditLog({
      institutionId: targetInst,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: `${collection}.created`,
      resource: collection,
      resourceId: created.id,
      metadata: { label: created.title || created.name || created.studentName || created.id },
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`inst:${targetInst}`).emit('entity:updated', { collection, operation: 'create', item: created });
    }

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

// Update entity
router.patch('/entities/:collection/:id', async (req, res, next) => {
  try {
    const { collection, id } = req.params;
    const check = checkCollectionPolicy(collection, 'write', req.user);
    if (!check.allowed) return res.status(check.status).json({ error: check.error });

    const patch = sanitizeObject(req.body || {});
    if (['tutorThreads', 'studyTasks'].includes(collection)) {
      const existingList = await listEntities(collection, req.institutionScope, { limit: 500 });
      const existing = existingList.items.find((i) => i.id === id);
      if (!existing) return res.status(404).json({ error: 'Record not found.' });
      if (existing.ownerId !== req.user.id) {
        return res.status(403).json({ error: 'You can only modify your own items.' });
      }
      delete patch.ownerId;
    }
    const updated = await updateEntity(collection, req.institutionScope, id, patch);
    if (!updated) return res.status(404).json({ error: 'Record not found.' });

    await addAuditLog({
      institutionId: updated.institutionId || req.user.institutionId,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: `${collection}.updated`,
      resource: collection,
      resourceId: id,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`inst:${updated.institutionId}`).emit('entity:updated', { collection, operation: 'update', item: updated });
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// Delete entity
router.delete('/entities/:collection/:id', async (req, res, next) => {
  try {
    const { collection, id } = req.params;
    const check = checkCollectionPolicy(collection, 'write', req.user);
    if (!check.allowed) return res.status(check.status).json({ error: check.error });

    if (['tutorThreads', 'studyTasks'].includes(collection)) {
      const existingList = await listEntities(collection, req.institutionScope, { limit: 500 });
      const existing = existingList.items.find((i) => i.id === id);
      if (!existing) return res.status(404).json({ error: 'Record not found.' });
      if (existing.ownerId !== req.user.id) {
        return res.status(403).json({ error: 'You can only delete your own items.' });
      }
    }
    const ok = await deleteEntity(collection, req.institutionScope, id);
    if (!ok) return res.status(404).json({ error: 'Record not found.' });

    await addAuditLog({
      institutionId: req.user.institutionId,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: `${collection}.deleted`,
      resource: collection,
      resourceId: id,
      severity: 'warning',
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`inst:${req.user.institutionId}`).emit('entity:updated', { collection, operation: 'delete', id });
    }

    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

export default router;
