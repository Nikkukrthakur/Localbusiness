"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const sellerApplicationController_1 = require("../controllers/sellerApplicationController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
router.post("/", authMiddleware_1.authenticate, sellerApplicationController_1.createSellerApplication);
exports.default = router;
