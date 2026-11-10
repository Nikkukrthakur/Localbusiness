import { Router } from "express";
import {
  createCheckout,
  getPaymentStatus,
} from "../controllers/paymentController";
import { authenticate } from "../middleware/authMiddleware";

const router = Router();

// Customer checkout: one payment for multiple seller orders.
router.post("/checkout", authenticate, createCheckout);

// Customer checks the status of their own payment.
router.get("/status/:paymentId", authenticate, getPaymentStatus);

export default router;
