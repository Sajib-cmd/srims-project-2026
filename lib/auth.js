import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { getDb, prisma } from '@/lib/db';

const COOKIE_NAME = 'srims_session';
const SESSION_SECONDS = 60 * 60 * 8;

function getSecret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) {
    throw new Error('SESSION_SECRET must be set to a random value with at least 32 characters.');
  }
  return new TextEncoder().encode(value);
}

export async function createSession(user) {
  const token = await new SignJWT({ role: user.role, name: user.full_name, email: user.email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(user.user_id))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(getSecret());

  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_SECONDS,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.set(COOKIE_NAME, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
}

export async function getCurrentUser() {
  try {
    const jar = await cookies();
    const token = jar.get(COOKIE_NAME)?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, getSecret());
    const [rows] = await getDb().execute(
      'SELECT user_id, full_name, email, phone, role FROM Users WHERE user_id = ? AND is_active = 1 LIMIT 1',
      [Number(payload.sub)]
    );
    return rows[0] || null;
  } catch {
    return null;
  }
}

export async function requireUser(allowedRoles = []) {
  const user = await getCurrentUser();
  if (!user) return { user: null, response: Response.json({ error: 'Authentication required.' }, { status: 401 }) };
  if (allowedRoles.length && !allowedRoles.includes(user.role)) {
    return { user: null, response: Response.json({ error: 'You do not have permission to perform this action.' }, { status: 403 }) };
  }
  return { user, response: null };
}

export async function addAuditLog(userId, action, entityType = null, entityId = null, details = null) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: userId ? BigInt(userId) : null,
        action,
        entityType,
        entityId: entityId ? BigInt(entityId) : null,
        detailsJson: details || undefined,
      },
    });
  } catch (error) {
    console.error('Audit log write failed:', error.message);
  }
}
