import { Router } from "express";

import {
  getMyInventory,
  updateInventory,
} from "../controllers/inventoryController";

import { authenticate } from "../middleware/authMiddleware";
import { requireRole } from "../middleware/roleMiddleware";

const router = Router();

// Retrieve inventory belonging to the authenticated seller.
router.get("/me", authenticate, requireRole("seller"), getMyInventory);

// Update stock for an individual product.
router.patch(
  "/:productId",
  authenticate,
  requireRole("seller"),
  updateInventory,
);

export default router;
