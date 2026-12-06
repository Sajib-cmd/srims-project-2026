import { Router } from "express";
import authRoutes from "./auth/route";
import otpRoutes from "./otp/route";
import profileRoutes from "./profile/route";
import resourcesRoutes from "./resources/route";

// Register all module routes
export const router = Router();
router.use("/auth", authRoutes);
router.use("/otp", otpRoutes);
router.use("/profile", profileRoutes);
router.use("/resources", resourcesRoutes);