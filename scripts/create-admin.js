import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/app/core/utils/db';

async function main() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
    throw new Error('Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD (at least 12 characters) before running this script.');
  }

  const email = ADMIN_EMAIL.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email }, select: { userId: true } });
  if (existing) throw new Error('An account already uses this email.');

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: { fullName: ADMIN_NAME, email, passwordHash, role: 'ADMIN' },
    });
    await tx.admin.create({ data: { userId: createdUser.userId, department: 'System Administration' } });
    await tx.auditLog.create({
      data: {
        userId: createdUser.userId,
        action: 'ADMIN_ACCOUNT_CREATED',
        entityType: 'Users',
        entityId: createdUser.userId,
      },
    });
  });
  console.log(`Admin account created: ${email}`);
}

main()
  .catch((error) => {
    console.error('Admin seeding failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
