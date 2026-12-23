import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import {
  findUserByEmail,
  findDemoUserByRole,
  createUser,
  addAuditLog,
  listInstitutions,
} from '../db/store.js';
import {
  hashPassword,
  verifyPassword,
  signToken,
  stripSecretUserFields,
  ROLES,
} from '../utils/security.js';
import { requireAuth, requireRoles, SESSION_COOKIE, TENANT_COOKIE } from '../middleware/auth.js';

const router = Router();

function isSecureRequest(req) {
  return Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
}

function getCookieFlags(req, maxAgeSec) {
  const secure = isSecureRequest(req);
  const parts = [
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

function setSessionCookie(req, res, token) {
  res.append('Set-Cookie', `${SESSION_COOKIE}=${encodeURIComponent(token)}; ${getCookieFlags(req, 60 * 60 * 24)}`);
}

function clearAuthCookies(req, res) {
  res.append('Set-Cookie', `${SESSION_COOKIE}=; ${getCookieFlags(req, 0)}`);
  res.append('Set-Cookie', `${TENANT_COOKIE}=; ${getCookieFlags(req, 0)}`);
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  role: z.enum(['student', 'teacher', 'principal', 'admin']).default('student'),
  department: z.string().max(80).optional(),
  institutionId: z.string().max(60).optional(),
});

const demoRoleSchema = z.object({
  role: z.enum(['super_admin', 'admin', 'principal', 'teacher', 'student']),
});

router.get('/config', (_req, res) => {
  res.json({
    demoModeEnabled: env.ENABLE_DEMO_MODE,
    roles: [
      { id: ROLES.SUPER_ADMIN, label: 'Super Admin', summary: 'Multi-tenant platform governance, institutions & security' },
      { id: ROLES.ADMIN, label: 'Admin', summary: 'Campus ERP, users, fees, transport, hostel & settings' },
      { id: ROLES.PRINCIPAL, label: 'Principal', summary: 'Academic oversight, analytics, attendance & faculty reports' },
      { id: ROLES.TEACHER, label: 'Teacher', summary: 'Courses, live classes, AI studio, grading & attendance' },
      { id: ROLES.STUDENT, label: 'Student', summary: 'Learning workspace, exams, AI tutor, RAG & voice study' },
    ],
  });
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please provide a valid email and password (min 6 characters).' });
    }
    const { email, password } = parsed.data;
    const user = await findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = signToken({ sub: user.id, role: user.role, institutionId: user.institutionId });
    setSessionCookie(req, res, token);
    res.append('Set-Cookie', `${TENANT_COOKIE}=; ${getCookieFlags(req, 0)}`);
    await addAuditLog({
      institutionId: user.institutionId,
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'auth.login',
      resource: 'session',
      ipAddress: req.ip,
    });
    res.json({ token, user: stripSecretUserFields(user), institutionOverride: null });
  } catch (err) {
    next(err);
  }
});

router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Please enter a valid name, email, and password (at least 8 characters).',
      });
    }
    const existing = await findUserByEmail(parsed.data.email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const institutions = await listInstitutions();
    const fallbackInst = institutions[0]?.id || 'inst_meridian';
    const user = await createUser({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash: hashPassword(parsed.data.password),
      role: parsed.data.role,
      department: parsed.data.department || 'General Studies',
      institutionId: parsed.data.institutionId || fallbackInst,
      title: parsed.data.role.charAt(0).toUpperCase() + parsed.data.role.slice(1),
    });
    const token = signToken({ sub: user.id, role: user.role, institutionId: user.institutionId });
    setSessionCookie(req, res, token);
    await addAuditLog({
      institutionId: user.institutionId,
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'auth.register',
      resource: 'users',
      resourceId: user.id,
      ipAddress: req.ip,
    });
    res.status(201).json({ token, user: stripSecretUserFields(user), institutionOverride: null });
  } catch (err) {
    next(err);
  }
});

router.post('/demo-session', async (req, res, next) => {
  try {
    if (!env.ENABLE_DEMO_MODE) {
      return res.status(403).json({ error: 'Demo workspace access is disabled in this environment.' });
    }
    const parsed = demoRoleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid role selected.' });
    }
    const user = await findDemoUserByRole(parsed.data.role);
    if (!user) {
      return res.status(404).json({ error: `No demo workspace account found for role ${parsed.data.role}.` });
    }
    const token = signToken({ sub: user.id, role: user.role, institutionId: user.institutionId });
    setSessionCookie(req, res, token);
    res.append('Set-Cookie', `${TENANT_COOKIE}=; ${getCookieFlags(req, 0)}`);
    await addAuditLog({
      institutionId: user.institutionId,
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'auth.demo_session',
      resource: 'session',
      metadata: { role: user.role },
      ipAddress: req.ip,
    });
    res.json({ token, user: stripSecretUserFields(user), institutionOverride: null });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: req.user,
    token: req.authToken,
    institutionOverride: req.institutionOverride || null,
  });
});

router.post('/switch-tenant', requireAuth, requireRoles('super_admin'), async (req, res, next) => {
  try {
    const raw = req.body?.institutionId;
    if (!raw || raw === '*') {
      res.append('Set-Cookie', `${TENANT_COOKIE}=; ${getCookieFlags(req, 0)}`);
      return res.json({ institutionOverride: null });
    }
    const institutions = await listInstitutions();
    const match = institutions.find((i) => i.id === raw);
    if (!match) {
      return res.status(404).json({ error: 'Institution tenant not found.' });
    }
    res.append('Set-Cookie', `${TENANT_COOKIE}=${encodeURIComponent(match.id)}; ${getCookieFlags(req, 60 * 60 * 24)}`);
    await addAuditLog({
      institutionId: match.id,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'tenant.switched',
      resource: 'institutions',
      resourceId: match.id,
      metadata: { name: match.name },
    });
    res.json({ institutionOverride: match.id, institution: match });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res) => {
  clearAuthCookies(req, res);
  res.json({ ok: true });
});

export default router;
