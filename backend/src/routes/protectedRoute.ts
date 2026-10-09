import { Router } from "express";
import {
  authenticate,
  AuthenticatedRequest,
} from "../middleware/authMiddleware";
import { requireRole } from "../middleware/roleMiddleware";

const router = Router();

router.get(
  "/me",
  authenticate,
  (req: AuthenticatedRequest, res) => {
    return res.status(200).json({
      success: true,
      message: "Authentication successful",
      userId: req.userId,
    });
  }
);

router.get(
  "/seller",
  authenticate,
  requireRole("seller"),
  (req: AuthenticatedRequest, res) => {
    return res.status(200).json({
      success: true,
      message: "Seller authorization successful",
      userId: req.userId,
    });
  }
);

export default router;