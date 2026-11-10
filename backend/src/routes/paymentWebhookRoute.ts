import express, { Router } from "express";
import { handleRazorpayWebhook } from "../controllers/paymentWebhookController";

const router = Router();

router.post(
  "/webhook",
  express.raw({
    type: "application/json",
    limit: "1mb",
  }),
  handleRazorpayWebhook,
);

export default router;
