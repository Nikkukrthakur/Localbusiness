"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const businessController_1 = require("../controllers/businessController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const roleMiddleware_1 = require("../middleware/roleMiddleware");
const router = (0, express_1.Router)();
// Get seller business profile
router.get("/me", authMiddleware_1.authenticate, (0, roleMiddleware_1.requireRole)("seller"), businessController_1.getMyBusiness);
// Update seller business profile
router.patch("/me", authMiddleware_1.authenticate, (0, roleMiddleware_1.requireRole)("seller"), businessController_1.updateMyBusiness);
// Get seller dashboard statistics
router.get("/dashboard-stats", authMiddleware_1.authenticate, (0, roleMiddleware_1.requireRole)("seller"), businessController_1.getSellerDashboardStats);
exports.default = router;
