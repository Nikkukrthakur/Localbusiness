import { Router } from "express";
import {
  cancelOrder,
  createOrder,
  updateOrderStatus,
  getSellerOrderHistory,
  getCustomerOrderHistory,
} from "../controllers/orderController";
import { authenticate } from "../middleware/authMiddleware";

const router = Router();

// Place an order; authentication is required.
router.post("/", authenticate, createOrder);

// Get order history for the authenticated seller.
router.get("/seller", authenticate, getSellerOrderHistory);

router.get("/my-orders", authenticate, getCustomerOrderHistory);

// Update order status; authentication is required.
router.patch("/:orderId/status", authenticate, updateOrderStatus);

// Cancel an order; authentication is required.
router.patch("/:orderId/cancel", authenticate, cancelOrder);

export default router;
