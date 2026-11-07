import { Response } from "express";
import { supabase } from "../config/supabase";
import { AuthenticatedRequest } from "../middleware/authMiddleware";

export const getMyInventory = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const { data: business, error: businessError } = await supabase
      .from("businesses")
      .select("id")
      .eq("owner_id", req.userId)
      .maybeSingle();

    if (businessError) {
      console.error("Get inventory business error:", businessError);
      return res.status(500).json({
        success: false,
        message: "Unable to retrieve seller business",
      });
    }

    if (!business) {
      return res.status(404).json({
        success: false,
        message: "Seller business not found",
      });
    }

    const { data: products, error: productsError } = await supabase
      .from("products")
      .select(
        `
        id,
        business_id,
        category_id,
        name,
        description,
        price,
        image_url,
        created_at,
        inventory (
          id,
          stock,
          updated_at
        )
      `,
      )
      .eq("business_id", business.id)
      .order("created_at", { ascending: false });

    if (productsError) {
      console.error("Get seller inventory error:", productsError);
      return res.status(500).json({
        success: false,
        message: "Unable to retrieve inventory",
      });
    }

    return res.status(200).json({
      success: true,
      products: products ?? [],
    });
  } catch (error) {
    console.error("Get my inventory error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const updateInventory = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Validate request body before reading its fields.
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a JSON object",
      });
    }

    const { productId } = req.params;
    const { stock } = req.body;

    // Validate product ID format.
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (typeof productId !== "string" || !uuidRegex.test(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    // Validate stock range and type.
    if (
      typeof stock !== "number" ||
      !Number.isSafeInteger(stock) ||
      stock < 0 ||
      stock > 1_000_000
    ) {
      return res.status(400).json({
        success: false,
        message: "Stock must be an integer between 0 and 1000000",
      });
    }

    // Find the seller's business
    const { data: business, error: businessError } = await supabase
      .from("businesses")
      .select("id")
      .eq("owner_id", req.userId)
      .maybeSingle();

    if (businessError) {
      console.error("Business lookup error:", businessError);

      return res.status(500).json({
        success: false,
        message: "Unable to find seller business",
      });
    }

    if (!business) {
      return res.status(404).json({
        success: false,
        message: "Seller business not found",
      });
    }

    // Verify that the product belongs to this seller
    const { data: product, error: productError } = await supabase
      .from("products")
      .select("id")
      .eq("id", productId)
      .eq("business_id", business.id)
      .maybeSingle();

    if (productError) {
      console.error("Product lookup error:", productError);

      return res.status(500).json({
        success: false,
        message: "Unable to verify product ownership",
      });
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // Update inventory
    const { data: inventory, error: inventoryError } = await supabase
      .from("inventory")
      .update({
        stock,
        updated_at: new Date().toISOString(),
      })
      .eq("product_id", productId)
      .select("id, product_id, stock, updated_at")
      .maybeSingle();

    if (inventoryError) {
      console.error("Inventory update error:", inventoryError);

      return res.status(500).json({
        success: false,
        message: "Unable to update inventory",
      });
    }

    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: "Inventory record not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Inventory updated successfully",
      inventory,
    });
  } catch (error) {
    console.error("Update inventory error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
