import type { RequestHandler } from "express";
import { z, ZodSchema } from "zod";
import { AppError } from "../error/AppError";

export const validate = (schema: ZodSchema) => {
  return (req: any, res: any, next: any) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return next(
          new AppError(error.errors.map((e: any) => e.message).join(", "), 400)
        );
      }
      next(new AppError("Validation failed", 400));
    }
  };
};