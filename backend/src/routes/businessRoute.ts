import { Router } from "express";
import {
  getMyBusiness,
  updateMyBusiness,
  getSellerDashboardStats,
} from "../controllers/businessController";

import { authenticate } from "../middleware/authMiddleware";
import { requireRole } from "../middleware/roleMiddleware";

const router = Router();

// Get seller business profile
router.get("/me", authenticate, requireRole("seller"), getMyBusiness);

// Update seller business profile
router.patch("/me", authenticate, requireRole("seller"), updateMyBusiness);

// Get seller dashboard statistics
router.get(
  "/dashboard-stats",
  authenticate,
  requireRole("seller"),
  getSellerDashboardStats,
);

export default router;
