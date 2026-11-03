"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middleware/authMiddleware");
const roleMiddleware_1 = require("../middleware/roleMiddleware");
const router = (0, express_1.Router)();
router.get("/me", authMiddleware_1.authenticate, (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Authentication successful",
        userId: req.userId,
    });
});
router.get("/seller", authMiddleware_1.authenticate, (0, roleMiddleware_1.requireRole)("seller"), (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Seller authorization successful",
        userId: req.userId,
    });
});
exports.default = router;
