import type { Response } from "express";

export interface ResponseSuccess<T> {
  statusCode: number;
  success: true;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export const sendResponse = <T>(res: Response, data: ResponseSuccess<T>) => {
  res.status(data.statusCode).json({
    status: data.success,
    message: "Success",
    data: data.data,
    meta: data.meta,
  });
};