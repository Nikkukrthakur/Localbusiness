import { Router } from "express";
import {
  createProduct,
  getMyProducts,
  updateProduct,
  deleteProduct,
  getAllProducts,
  getPriceComparison,
} from "../controllers/productController";
import { authenticate } from "../middleware/authMiddleware";
import { requireRole } from "../middleware/roleMiddleware";
import { discoverNearbyProducts } from "../controllers/productController";

const router = Router();

router.get("/", getAllProducts);

router.get("/discover", getAllProducts);

router.get("/compare", getPriceComparison);

router.get("/nearby", discoverNearbyProducts);

router.post("/", authenticate, requireRole("seller"), createProduct);

router.get("/me", authenticate, requireRole("seller"), getMyProducts);

router.patch("/:productId", authenticate, requireRole("seller"), updateProduct);

router.delete(
  "/:productId",
  authenticate,
  requireRole("seller"),
  deleteProduct,
);

export default router;
