import { Router } from "express";
import { prisma } from "../../app/core/utils/db";
import { catchAsync } from "../../app/core/utils/catchAsync";
import { sendResponse } from "../../app/core/utils/sendResponse";
import { authenticate } from "../../app/core/middleware/auth";
import { AppError } from "../../app/core/error/AppError";

const router = Router();

// Get profile
router.get(
  "/",
  authenticate,
  catchAsync(async (req, res) => {
    const user = req.user!;
    const userRecord = await prisma.user.findUnique({
      where: { userId: user.userId },
      select: { userId: true, fullName: true, email: true, phone: true, role: true, createdAt: true },
    });

    if (!userRecord) {
      throw new AppError("User not found", 404);
    }

    let extraProfile: any = {};
    if (userRecord.role === "TENANT") {
      const tenant = await prisma.tenant.findUnique({
        where: { userId: user.userId },
        select: { dateOfBirth: true, presentAddress: true },
      });
      extraProfile = tenant || {};
    } else if (userRecord.role === "LANDLORD") {
      const landlord = await prisma.landlord.findUnique({
        where: { userId: user.userId },
        select: { verificationStatus: true },
      });
      extraProfile = landlord || {};
    }

    const latestOtp = await prisma.otpChallenge.findFirst({
      where: { userId: user.userId },
      orderBy: { createdAt: "desc" },
    });

    const phoneVerified = latestOtp && latestOtp.phone === userRecord.phone ? latestOtp.status : "NOT_STARTED";
    const phoneVerifiedAt = latestOtp && latestOtp.phone === userRecord.phone ? latestOtp.verifiedAt : null;

    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: {
        user: {
          user_id: Number(userRecord.userId),
          full_name: userRecord.fullName,
          email: userRecord.email,
          phone: userRecord.phone,
          role: userRecord.role,
          created_at: userRecord.createdAt,
          ...extraProfile,
          phone_verification_status: phoneVerified,
          phone_verified_at: phoneVerifiedAt,
        },
      },
    });
  })
);

// Update profile
router.patch(
  "/",
  authenticate,
  catchAsync(async (req, res) => {
    const user = req.user!;
    const { full_name, phone, date_of_birth, present_address } = req.body;

    if (!full_name || typeof full_name !== "string") {
      throw new AppError("Full name is required.", 400);
    }

    const trimmedName = full_name.trim().slice(0, 150);
    const trimmedPhone = phone ? String(phone).trim().slice(0, 25) : null;

    const oldUser = await prisma.user.findUnique({
      where: { userId: user.userId },
      select: { phone: true },
    });

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { userId: user.userId },
        data: { fullName: trimmedName, phone: trimmedPhone },
      });

      if (oldUser?.phone !== trimmedPhone) {
        await tx.otpChallenge.updateMany({
          where: { userId: user.userId, status: "PENDING" },
          data: { status: "EXPIRED" },
        });
      }

      if (user.role === "TENANT") {
        const dob = date_of_birth && /^\d{4}-\d{2}-\d{2}$/.test(date_of_birth) ? new Date(date_of_birth) : null;
        const address = present_address ? String(present_address).trim().slice(0, 500) : null;
        await tx.tenant.update({
          where: { userId: user.userId },
          data: { dateOfBirth: dob, presentAddress: address },
        });
      }

      await tx.auditLog.create({
        data: {
          userId: user.userId,
          action: "PROFILE_UPDATED",
          entityType: "Users",
          entityId: user.userId,
        },
      });
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: { message: "Profile updated." },
    });
  })
);

export default router;
