import type { Request, Response, NextFunction } from "express";
import { jwtVerify } from "jose";
import { prisma } from "../utils/db";
import { AppError } from "../error/AppError";

export interface AuthUser {
  userId: bigint;
  fullName: string;
  email: string;
  role: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function getSecret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) {
    throw new Error("SESSION_SECRET must be set to a random value with at least 32 characters.");
  }
  return new TextEncoder().encode(value);
}

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) {
    return next(new AppError("Authentication required.", 401));
  }

  const cookieMatch = cookieHeader.match(/srims_session=([^;]+)/);
  if (!cookieMatch) {
    return next(new AppError("Authentication required.", 401));
  }

  const token = cookieMatch[1];
  if (!token) {
    return next(new AppError("Authentication required.", 401));
  }

  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (!payload.sub) {
      return next(new AppError("Invalid session.", 401));
    }

    const user = await prisma.user.findUnique({
      where: { userId: BigInt(payload.sub) },
      select: { userId: true, fullName: true, email: true, role: true, isActive: true },
    });

    if (!user || !user.isActive) {
      return next(new AppError("Invalid or expired session.", 401));
    }

    req.user = {
      userId: user.userId,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    console.error("Auth error:", error);
    return next(new AppError("Invalid or expired session.", 401));
  }
};

export const authorize = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError("Authentication required.", 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError("You do not have permission to perform this action.", 403));
    }
    next();
  };
};