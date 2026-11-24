import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { createSession } from '@/lib/auth';
import { readString, jsonError } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const body = await request.json();
    const fullName = readString(body.full_name, 150);
    const email = readString(body.email, 190).toLowerCase();
    const phone = readString(body.phone, 25) || null;
    const password = typeof body.password === 'string' ? body.password : '';
    const role = body.role;

    if (!fullName || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
      return jsonError('Enter a valid name and email. Password must contain at least 8 characters.');
    }
    if (!['LANDLORD', 'TENANT'].includes(role)) return jsonError('Choose Landlord or Tenant as the account type.');

    const duplicateConditions = [{ email }];
    if (phone) duplicateConditions.push({ phone });
    const existing = await prisma.user.findFirst({
      where: { OR: duplicateConditions },
      select: { userId: true },
    });
    if (existing) return jsonError('An account already exists with this email or phone number.', 409);

    const passwordHash = await bcrypt.hash(password, 12);
    const createdUser = await prisma.$transaction(async (tx) => {
      const userRecord = await tx.user.create({
        data: { fullName, email, phone, passwordHash, role },
      });

      if (role === 'LANDLORD') {
        await tx.landlord.create({ data: { userId: userRecord.userId } });
      } else {
        await tx.tenant.create({ data: { userId: userRecord.userId } });
      }

      await tx.auditLog.create({
        data: {
          userId: userRecord.userId,
          action: 'ACCOUNT_REGISTERED',
          entityType: 'Users',
          entityId: userRecord.userId,
        },
      });
      return userRecord;
    });

    const userId = Number(createdUser.userId);
    await createSession({ user_id: userId, full_name: fullName, email, role });
    return Response.json({ message: 'Account created successfully.', user: { user_id: userId, full_name: fullName, email, role } }, { status: 201 });
  } catch (error) {
    console.error('Registration error:', error);
    if (error.code === 'P2002' || error.code === 'ER_DUP_ENTRY') {
      return jsonError('An account already exists with this email or phone number.', 409);
    }
    return jsonError('Registration could not be completed. Check the database setup and try again.', 500);
  }
}
