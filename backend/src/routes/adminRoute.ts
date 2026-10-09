import { Router } from "express";
import { approveSellerApplication } from "../controllers/adminController";
import { authenticate } from "../middleware/authMiddleware";
import { requireRole } from "../middleware/roleMiddleware";

const router = Router();

router.patch(
  "/seller-applications/:applicationId/approve",
  authenticate,
  requireRole("admin"),
  approveSellerApplication
);

export default router;