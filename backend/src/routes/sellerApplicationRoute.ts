import { Router } from "express";
import { createSellerApplication } from "../controllers/sellerApplicationController";
import { authenticate } from "../middleware/authMiddleware";

const router = Router();

router.post(
  "/",
  authenticate,
  createSellerApplication
);

export default router;