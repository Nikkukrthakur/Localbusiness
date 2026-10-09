import { Router } from "express";
import { updateInventory } from "../controllers/inventoryController";
import { authenticate } from "../middleware/authMiddleware";
import { requireRole } from "../middleware/roleMiddleware";

const router = Router();

router.patch(
  "/:productId",
  authenticate,
  requireRole("seller"),
  updateInventory,
);

export default router;
