import { Router } from "express";
import {
  approveSellerApplication,
  verifyAdmin,
  getSellerApplications,
  getAdminUsers,
  getAdminBusinesses,
  getAdminProducts,
  getAdminOrders,
  getAdminAnalytics,
} from "../controllers/adminController";
import { authenticate } from "../middleware/authMiddleware";
import { requireRole } from "../middleware/roleMiddleware";

const router = Router();

router.get("/verify", authenticate, requireRole("admin"), verifyAdmin);

router.get(
  "/seller-applications",
  authenticate,
  requireRole("admin"),
  getSellerApplications,
);

router.get("/users", authenticate, requireRole("admin"), getAdminUsers);

router.get(
  "/businesses",
  authenticate,
  requireRole("admin"),
  getAdminBusinesses,
);

router.get("/products", authenticate, requireRole("admin"), getAdminProducts);

router.get("/orders", authenticate, requireRole("admin"), getAdminOrders);

router.get("/analytics", authenticate, requireRole("admin"), getAdminAnalytics);

router.patch(
  "/seller-applications/:applicationId/approve",
  authenticate,
  requireRole("admin"),
  approveSellerApplication,
);

export default router;
