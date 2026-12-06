import type { Request, Response, NextFunction } from "express";
import { AppError } from "../error/AppError";

export const notFound = (req: Request, res: Response, next: NextFunction) => {
  next(new AppError(`Not Found - ${req.originalUrl}`, 404));
};