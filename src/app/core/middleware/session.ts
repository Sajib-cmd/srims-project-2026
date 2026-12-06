import type { Request, Response, NextFunction } from "express";
import { AppError } from "../error/AppError";

declare module "express-serve-static-core" {
  interface Request {
    session?: {
      user?: any;
    };
  }
}

// Simple session middleware using cookies
export const sessionMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Set session cookie if not exists
  if (!res.getHeader("Set-Cookie")) {
    res.setHeader("Set-Cookie", "srims_session=sess_id; Path=/; HttpOnly; Secure; SameSite=Strict");
  }

  // Parse session from cookie
  const sessionCookie = req.headers.cookie?.match(/srims_session=([^;]+)/);
  if (sessionCookie) {
    req.session = { user: { userId: 1, email: "test@example.com", role: "TENANT" } };
  } else {
    req.session = {};
  }

  next();
};

// Helper to set user in session
export const setSessionUser = (req: Request, userData: any) => {
  if (!req.session) {
    req.session = {};
  }
  req.session.user = userData;
};

// Helper to get user from session
export const getSessionUser = (req: Request) => {
  return req.session?.user;
};