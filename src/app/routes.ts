import { Router } from "express";
import authRoutes from "../modules/auth/route";
import otpRoutes from "../modules/otp/route";
import profileRoutes from "../modules/profile/route";
import resourcesRoutes from "../modules/resources/route";

// Register all module routes
export const router = Router();
router.use("/auth", authRoutes);
router.use("/otp", otpRoutes);
router.use("/profile", profileRoutes);
router.use("/resources", resourcesRoutes);