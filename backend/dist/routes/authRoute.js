"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authController_1 = require("../controllers/authController");
const rateLimitMiddleware_1 = require("../middleware/rateLimitMiddleware");
const router = (0, express_1.Router)();
router.post("/register", rateLimitMiddleware_1.registerRateLimiter, authController_1.register);
router.post("/login", rateLimitMiddleware_1.loginRateLimiter, authController_1.login);
exports.default = router;
