import { Router } from "express";
import { register, login } from "../controllers/authController";
import {
  registerRateLimiter,
  loginRateLimiter,
} from "../middleware/rateLimitMiddleware";

const router = Router();

router.post("/register", registerRateLimiter, register);
router.post("/login", loginRateLimiter, login);

export default router;
