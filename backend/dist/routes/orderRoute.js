"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const orderController_1 = require("../controllers/orderController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
// Create order (legacy non-payment endpoint).
router.post("/", authMiddleware_1.authenticate, orderController_1.createOrder);
// Seller order history.
router.get("/seller", authMiddleware_1.authenticate, orderController_1.getSellerOrderHistory);
// Customer order history.
router.get("/my-orders", authMiddleware_1.authenticate, orderController_1.getCustomerOrderHistory);
// Customer order details and tracking.
router.get("/:orderId", authMiddleware_1.authenticate, orderController_1.getCustomerOrderById);
// Update order status.
router.patch("/:orderId/status", authMiddleware_1.authenticate, orderController_1.updateOrderStatus);
// Cancel order.
router.patch("/:orderId/cancel", authMiddleware_1.authenticate, orderController_1.cancelOrder);
exports.default = router;
