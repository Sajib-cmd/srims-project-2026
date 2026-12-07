import type { Response } from "express";
import { z } from "zod";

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

export const registerSchema = z.object({
  fullName: z.string().min(2).max(150),
  email: z.string().email().max(190),
  phone: z.string().min(8).max(25).optional(),
  password: z.string().min(8).max(255),
  role: z.enum(["ADMIN", "LANDLORD", "TENANT"]),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const otpRequestSchema = z.object({
  phone: z.string().min(8).max(25),
});

export const otpVerifySchema = z.object({
  phone: z.string().min(8).max(25),
  otp: z.string().length(6),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type OTPRequestInput = z.infer<typeof otpRequestSchema>;
export type OTPVerifyInput = z.infer<typeof otpVerifySchema>;
