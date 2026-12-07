import { Router } from "express";
import { catchAsync } from "../../app/core/utils/catchAsync";
import { sendResponse } from "../../app/core/utils/sendResponse";
import { authenticate } from "../../app/core/middleware/auth";
import { loginSchema, registerSchema } from "./validation";
import * as AuthService from "./service";

const router = Router();

router.post(
  "/register",
  catchAsync(async (req, res) => {
    const data = registerSchema.parse(req.body);
    const createdUser = await AuthService.registerUser(data);
    sendResponse(res, {
      statusCode: 201,
      success: true,
      data: {
        message: "Account created successfully. Verify your phone number to activate your account.",
        user: { user_id: Number(createdUser.userId), full_name: createdUser.fullName, email: createdUser.email, role: createdUser.role },
      },
    });
  })
);

router.post(
  "/login",
  catchAsync(async (req, res) => {
    const data = loginSchema.parse(req.body);
    const { user, token, cookieName, maxAge } = await AuthService.loginUser(data);

    res.cookie(cookieName, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge,
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: {
        message: "Login successful.",
        user: { user_id: Number(user.userId), full_name: user.fullName, email: user.email, role: user.role },
      },
    });
  })
);

router.post(
  "/logout",
  authenticate,
  catchAsync(async (req, res) => {
    const user = (req as any).user;
    if (user) {
      await AuthService.addAuditLog(BigInt(user.userId), "USER_LOGOUT", "Users", BigInt(user.userId));
    }

    res.clearCookie("srims_session", { path: "/" });
    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: { message: "Logged out." },
    });
  })
);

router.get(
  "/me",
  authenticate,
  catchAsync(async (req, res) => {
    const user = (req as any).user;
    sendResponse(res, {
      statusCode: 200,
      success: true,
      data: { user: { user_id: Number(user.userId), full_name: user.fullName, email: user.email, role: user.role } },
    });
  })
);

export default router;
