"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const adminController_1 = require("../controllers/adminController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const roleMiddleware_1 = require("../middleware/roleMiddleware");
const router = (0, express_1.Router)();
router.patch("/seller-applications/:applicationId/approve", authMiddleware_1.authenticate, (0, roleMiddleware_1.requireRole)("admin"), adminController_1.approveSellerApplication);
exports.default = router;
