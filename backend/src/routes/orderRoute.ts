import { Router } from "express";
import {
  cancelOrder,
  createOrder,
  updateOrderStatus,
  getSellerOrderHistory,
  getCustomerOrderHistory,
  getCustomerOrderById,
} from "../controllers/orderController";

import { authenticate } from "../middleware/authMiddleware";

const router = Router();

// Create order (legacy non-payment endpoint).
router.post("/", authenticate, createOrder);

// Seller order history.
router.get("/seller", authenticate, getSellerOrderHistory);

// Customer order history.
router.get("/my-orders", authenticate, getCustomerOrderHistory);

// Customer order details and tracking.
router.get("/:orderId", authenticate, getCustomerOrderById);

// Update order status.
router.patch("/:orderId/status", authenticate, updateOrderStatus);

// Cancel order.
router.patch("/:orderId/cancel", authenticate, cancelOrder);

export default router;
