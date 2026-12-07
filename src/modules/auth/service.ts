import { prisma } from "../../app/core/utils/db";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";
import { AppError } from "../../app/core/error/AppError";
import type { RegisterDTO, LoginDTO } from "./interface";

const COOKIE_NAME = "srims_session";
const SESSION_SECONDS = 60 * 60 * 8;

function getSecret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) {
    throw new Error("SESSION_SECRET must be set to a random value with at least 32 characters.");
  }
  return new TextEncoder().encode(value);
}

export async function createSessionToken(user: { userId: bigint; fullName: string; email: string; role: string }) {
  return await new SignJWT({ role: user.role, name: user.fullName, email: user.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.userId))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(getSecret());
}

export async function addAuditLog(userId: bigint | null, action: string, entityType: string | null = null, entityId: bigint | null = null, details: any = null) {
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
    console.error("Audit log write failed:", error);
  }
}

export async function registerUser(data: RegisterDTO) {
  const email = data.email.toLowerCase();
  const role = data.role;

  if (!["LANDLORD", "TENANT"].includes(role)) {
    throw new AppError("Choose Landlord or Tenant as the account type.", 400);
  }

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, ...(data.phone ? [{ phone: data.phone }] : [])] },
    select: { userId: true },
  });
  if (existing) {
    throw new AppError("An account already exists with this email or phone number.", 409);
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  const createdUser = await prisma.$transaction(async (tx: any) => {
    const userRecord = await tx.user.create({
      data: {
        fullName: data.fullName,
        email,
        phone: data.phone || null,
        passwordHash,
        role,
        isActive: false,
      },
      select: { userId: true, fullName: true, email: true, role: true, isActive: true },
    });

    if (role === "LANDLORD") {
      await tx.landlord.create({ data: { userId: userRecord.userId } });
    } else {
      await tx.tenant.create({ data: { userId: userRecord.userId } });
    }

    await tx.auditLog.create({
      data: {
        userId: userRecord.userId,
        action: "ACCOUNT_REGISTERED",
        entityType: "Users",
        entityId: userRecord.userId,
      },
    });

    return userRecord;
  });

  return createdUser;
}

export async function loginUser(data: LoginDTO) {
  const email = data.email.toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      userId: true,
      fullName: true,
      email: true,
      role: true,
      passwordHash: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive || !(await bcrypt.compare(data.password, user.passwordHash!))) {
    throw new AppError("Invalid email or password.", 401);
  }

  const token = await createSessionToken({
    userId: user.userId,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
  });

  await prisma.auditLog.create({
    data: {
      userId: BigInt(user.userId),
      action: "USER_LOGIN",
      entityType: "Users",
      entityId: user.userId,
    },
  });

  return { user, token, cookieName: COOKIE_NAME, maxAge: SESSION_SECONDS * 1000 };
}
