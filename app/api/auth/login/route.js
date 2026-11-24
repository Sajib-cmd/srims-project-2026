import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { createSession } from '@/lib/auth';
import { readString, jsonError } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const body = await request.json();
    const email = readString(body.email, 190).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) return jsonError('Email and password are required.');

    const user = await prisma.user.findUnique({
      where: { email },
      select: { userId: true, fullName: true, email: true, role: true, passwordHash: true, isActive: true },
    });
    if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
      return jsonError('Invalid email or password.', 401);
    }

    const userId = Number(user.userId);
    await createSession({ user_id: userId, full_name: user.fullName, email: user.email, role: user.role });
    await prisma.auditLog.create({
      data: { userId: user.userId, action: 'USER_LOGIN', entityType: 'Users', entityId: user.userId },
    });
    return Response.json({ message: 'Login successful.', user: { user_id: userId, full_name: user.fullName, email: user.email, role: user.role } });
  } catch (error) {
    console.error('Login error:', error);
    return jsonError('Login could not be completed. Check the database configuration.', 500);
  }
}
