"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const orderController_1 = require("../controllers/orderController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
// Place an order; authentication is required.
router.post("/", authMiddleware_1.authenticate, orderController_1.createOrder);
// Get order history for the authenticated seller.
router.get("/seller", authMiddleware_1.authenticate, orderController_1.getSellerOrderHistory);
router.get("/my-orders", authMiddleware_1.authenticate, orderController_1.getCustomerOrderHistory);
// Update order status; authentication is required.
router.patch("/:orderId/status", authMiddleware_1.authenticate, orderController_1.updateOrderStatus);
// Cancel an order; authentication is required.
router.patch("/:orderId/cancel", authMiddleware_1.authenticate, orderController_1.cancelOrder);
exports.default = router;
