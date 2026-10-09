import { Router } from "express";
import {
  getMyBusiness,
  updateMyBusiness,
} from "../controllers/businessController";
import { authenticate } from "../middleware/authMiddleware";
import { requireRole } from "../middleware/roleMiddleware";

const router = Router();

router.get(
  "/me",
  authenticate,
  requireRole("seller"),
  getMyBusiness
);

router.patch(
  "/me",
  authenticate,
  requireRole("seller"),
  updateMyBusiness
);

export default router;