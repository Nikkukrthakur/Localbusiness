"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const inventoryController_1 = require("../controllers/inventoryController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const roleMiddleware_1 = require("../middleware/roleMiddleware");
const router = (0, express_1.Router)();
// Retrieve inventory belonging to the authenticated seller.
router.get("/me", authMiddleware_1.authenticate, (0, roleMiddleware_1.requireRole)("seller"), inventoryController_1.getMyInventory);
// Update stock for an individual product.
router.patch("/:productId", authMiddleware_1.authenticate, (0, roleMiddleware_1.requireRole)("seller"), inventoryController_1.updateInventory);
exports.default = router;
