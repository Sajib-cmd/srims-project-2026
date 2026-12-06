import type { Request, Response, NextFunction } from "express";
import { AppError } from "../error/AppError";

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Log error
  console.error(err);

  // Handle AppError specifically
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: false,
      message: err.message,
    });
  }

  // Handle PrismaClientKnownRequestError (for database errors)
  if (err.name === "PrismaClientKnownRequestError") {
    // Extract error code from message
    const errorCodeMatch = err.message.match(/Error code: (\d+)/);
    const errorCode = errorCodeMatch ? parseInt(errorCodeMatch[1], 10) : 500;

    // Map Prisma error codes to HTTP status codes
    const errorStatus =
      errorCode === 1001 ? 404 : // Record not found
      errorCode === 1002 ? 400 : // Invalid record
      errorCode === 1003 ? 403 : // Permission denied
      500;

    return res.status(errorStatus).json({
      status: false,
      message: err.message,
      error: err.message,
    });
  }

  // Handle other errors
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      status: false,
      message: err.message,
    });
  }

  // Default error handling
  return res.status(500).json({
    status: false,
    message: "Internal Server Error",
    error: err.message,
  });
};