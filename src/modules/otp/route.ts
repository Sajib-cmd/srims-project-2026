import { Router } from "express";
import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../../app/core/utils/db";
import { catchAsync } from "../../app/core/utils/catchAsync";
import { sendResponse } from "../../app/core/utils/sendResponse";
import { otpVerifySchema } from "../auth/validation";
import { AppError } from "../../app/core/error/AppError";
import { authenticate } from "../../app/core/middleware/auth";
import { addAuditLog } from "../auth/service";

const router = Router();

// Request OTP: requires authenticated user, dev-only console delivery
router.post(
  "/request",
  authenticate,
  catchAsync(async (req, res) => {
    if (process.env.NODE_ENV === "production") {
      throw new AppError("SMS delivery is not configured. Connect an approved SMS provider before enabling production OTP.", 503);
    }

    const user = (req as any).user as { userId: bigint; fullName: string; email: string; role: string };

    const phoneRecord = await prisma.user.findUnique({
      where: { userId: user.userId },
      select: { phone: true },
    });

    if (!phoneRecord?.phone) {
      throw new AppError("Save a phone number in your profile before requesting an OTP.", 400);
    }

    // Expire any pending OTP challenges for this user
    await prisma.otpChallenge.updateMany({
      where: { userId: user.userId, status: "PENDING" },
      data: { status: "EXPIRED" },
    });

    const code = String(randomInt(100000, 1000000));
    const otpHash = await bcrypt.hash(code, 10);

    const challenge = await prisma.otpChallenge.create({
      data: {
        userId: user.userId,
        phone: phoneRecord.phone,
        otpHash,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes
        status: "PENDING",
      },
    });

    console.info(`[SRIMS DEMO OTP] User ${user.userId} / ${phoneRecord.phone}: ${code} (valid for 5 minutes)`);

    await addAuditLog(user.userId, "OTP_CHALLENGE_CREATED", "OTP_Challenges", challenge.otpId);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: { message: "Demo OTP generated. Check the server terminal; it is not sent by SMS in this development build." },
    });
  })
);

// Verify OTP
router.post(
  "/verify",
  authenticate,
  catchAsync(async (req, res) => {
    const data = otpVerifySchema.parse(req.body) as { phone: string; otp: string };
    const user = (req as any).user as { userId: bigint; fullName: string; email: string; role: string };

    if (!/^\d{6}$/.test(data.otp)) {
      throw new AppError("Enter the 6-digit OTP code.", 400);
    }

    const challenge = await prisma.otpChallenge.findFirst({
      where: { userId: user.userId, status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });

    if (!challenge) {
      throw new AppError("No active OTP challenge was found. Request a new code first.", 404);
    }

    if (new Date(challenge.expiresAt).getTime() < Date.now()) {
      await prisma.otpChallenge.update({
        where: { otpId: challenge.otpId },
        data: { status: "EXPIRED" },
      });
      throw new AppError("The OTP has expired. Request a new code.", 400);
    }

    const valid = await bcrypt.compare(data.otp, challenge.otpHash);
    if (!valid) {
      await prisma.otpChallenge.update({
        where: { otpId: challenge.otpId },
        data: { status: "FAILED" },
      });
      await addAuditLog(user.userId, "OTP_CHALLENGE_FAILED", "OTP_Challenges", challenge.otpId);
      throw new AppError("Incorrect OTP. Request a new code and try again.", 400);
    }

    await prisma.otpChallenge.update({
      where: { otpId: challenge.otpId },
      data: { status: "VERIFIED", verifiedAt: new Date() },
    });

    // Activate user account if phone verified
    await prisma.user.update({
      where: { userId: user.userId },
      data: { isActive: true },
    });

    await addAuditLog(user.userId, "OTP_CHALLENGE_VERIFIED", "OTP_Challenges", challenge.otpId);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: { message: "Phone OTP verification completed. Your account is now active." },
    });
  })
);

export default router;