import { verifyToken, stripSecretUserFields } from '../utils/security.js';
import { findUserById } from '../db/store.js';

export const SESSION_COOKIE = 'scholaris_session';
export const TENANT_COOKIE = 'scholaris_tenant';

export function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export async function requireAuth(req, res, next) {
  try {
    const cookies = parseCookies(req.headers.cookie);
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const token = bearerToken || cookies[SESSION_COOKIE] || '';
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    const decoded = verifyToken(token);
    if (!decoded || !decoded.sub) {
      return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    }
    const user = await findUserById(decoded.sub);
    if (!user || user.status === 'suspended') {
      return res.status(401).json({ error: 'Account not found or suspended.' });
    }
    req.user = stripSecretUserFields(user);
    req.authToken = token;

    // Allow super_admin to switch active institution via header or persisted cookie
    const headerOverride = req.headers['x-institution-id'];
    const cookieOverride = cookies[TENANT_COOKIE];
    const tenantOverride =
      typeof headerOverride === 'string' && headerOverride.trim()
        ? headerOverride.trim()
        : typeof cookieOverride === 'string' && cookieOverride.trim()
          ? cookieOverride.trim()
          : '';

    req.institutionOverride =
      req.user.role === 'super_admin' && tenantOverride && tenantOverride !== '*'
        ? tenantOverride
        : null;
    req.institutionScope =
      req.user.role === 'super_admin'
        ? req.institutionOverride || '*'
        : req.user.institutionId;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access restricted. Required role: ${allowedRoles.join(', ')}.`,
      });
    }
    next();
  };
}

export function errorHandler(err, _req, res, _next) {
  const status = Number(err?.status || err?.statusCode || 500);
  const message = err?.message || 'Unexpected server error';
  if (status >= 500) {
    console.error('[API Error]', message);
  }
  res.status(status).json({
    error: message,
    ...(err?.code ? { code: err.code } : {}),
  });
}
