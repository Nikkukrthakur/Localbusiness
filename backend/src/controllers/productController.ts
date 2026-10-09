import { Request, Response } from "express";
import { supabase } from "../config/supabase";
import { AuthenticatedRequest } from "../middleware/authMiddleware";
import { calculateDistanceKm } from "../utils/distance";

export const createProduct = async (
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

    const { name, description, price, categoryId, imageUrl, stock } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Product name is required",
      });
    }

    if (
      price === undefined ||
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid product price is required",
      });
    }

    if (stock !== undefined && (!Number.isInteger(stock) || stock < 0)) {
      return res.status(400).json({
        success: false,
        message: "Stock must be a non-negative integer",
      });
    }

    // Find the authenticated seller's business.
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

    // Create the product using the seller's actual business ID.
    const { data: product, error: productError } = await supabase
      .from("products")
      .insert({
        business_id: business.id,
        category_id: categoryId || null,
        name: name.trim(),
        description:
          typeof description === "string" ? description.trim() || null : null,
        price,
        image_url: imageUrl || null,
      })
      .select(
        "id, business_id, category_id, name, description, price, image_url, created_at",
      )
      .single();

    if (productError) {
      console.error("Product creation error:", productError);

      return res.status(500).json({
        success: false,
        message: "Unable to create product",
      });
    }

    // Create inventory record for the new product.
    const { error: inventoryError } = await supabase.from("inventory").insert({
      product_id: product.id,
      stock: stock ?? 0,
    });

    if (inventoryError) {
      console.error("Inventory creation error:", inventoryError);

      // Remove the product if inventory creation fails.
      await supabase
        .from("products")
        .delete()
        .eq("id", product.id)
        .eq("business_id", business.id);

      return res.status(500).json({
        success: false,
        message: "Unable to create product inventory",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    console.error("Create product error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getMyProducts = async (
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

    // Find the authenticated seller's business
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
          stock,
          updated_at
        )
      `,
      )
      .eq("business_id", business.id)
      .order("created_at", { ascending: false });

    if (productsError) {
      console.error("Get products error:", productsError);

      return res.status(500).json({
        success: false,
        message: "Unable to retrieve products",
      });
    }

    return res.status(200).json({
      success: true,
      products,
    });
  } catch (error) {
    console.error("Get my products error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// update product

export const updateProduct = async (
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

    const { productId } = req.params;

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    const { name, description, price, categoryId, imageUrl } = req.body;

    if (
      name === undefined &&
      description === undefined &&
      price === undefined &&
      categoryId === undefined &&
      imageUrl === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "At least one field is required to update",
      });
    }

    if (name !== undefined && (typeof name !== "string" || !name.trim())) {
      return res.status(400).json({
        success: false,
        message: "Product name must be a non-empty string",
      });
    }

    if (
      price !== undefined &&
      (typeof price !== "number" || !Number.isFinite(price) || price < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product price",
      });
    }

    // Find seller's business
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

    const updateData: Record<string, unknown> = {};

    if (name !== undefined) {
      updateData.name = name.trim();
    }

    if (description !== undefined) {
      updateData.description =
        typeof description === "string" ? description.trim() || null : null;
    }

    if (price !== undefined) {
      updateData.price = price;
    }

    if (categoryId !== undefined) {
      updateData.category_id = categoryId || null;
    }

    if (imageUrl !== undefined) {
      updateData.image_url = imageUrl || null;
    }

    const { data: product, error: productError } = await supabase
      .from("products")
      .update(updateData)
      .eq("id", productId)
      .eq("business_id", business.id)
      .select(
        "id, business_id, category_id, name, description, price, image_url, created_at",
      )
      .maybeSingle();

    if (productError) {
      console.error("Update product error:", productError);

      return res.status(500).json({
        success: false,
        message: "Unable to update product",
      });
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    console.error("Update product error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// delete product

export const deleteProduct = async (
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

    const { productId } = req.params;

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    // Find the authenticated seller's business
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

    // Delete only a product belonging to this seller's business
    const { data: deletedProduct, error: deleteError } = await supabase
      .from("products")
      .delete()
      .eq("id", productId)
      .eq("business_id", business.id)
      .select("id")
      .maybeSingle();

    if (deleteError) {
      console.error("Delete product error:", deleteError);

      return res.status(500).json({
        success: false,
        message: "Unable to delete product",
      });
    }

    if (!deletedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("Delete product error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// customer getAllProducts
// export const getAllProducts = async (
//   req: AuthenticatedRequest,
//   res: Response,
// ) => {
//   try {
//     const { data: products, error } = await supabase
//       .from("products")
//       .select(
//         `
//         id,
//         business_id,
//         category_id,
//         name,
//         description,
//         price,
//         image_url,
//         created_at,
//         businesses (
//           id,
//           name,
//           city,
//           address,
//           latitude,
//           longitude
//         ),
//         inventory (
//           stock
//         )
//       `,
//       )
//       .order("created_at", { ascending: false });

//     if (error) {
//       console.error("Get all products error:", error);

//       return res.status(500).json({
//         success: false,
//         message: "Unable to retrieve products",
//       });
//     }

//     return res.status(200).json({
//       success: true,
//       products,
//     });
//   } catch (error) {
//     console.error("Get all products error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Internal server error",
//     });
//   }
// };

export const getAllProducts = async (req: Request, res: Response) => {
  try {
    const { search, categoryId, minPrice, maxPrice, city, inStock } = req.query;

    let query = supabase.from("products").select(`
        id,
        business_id,
        category_id,
        name,
        description,
        price,
        image_url,
        created_at,
        businesses (
          id,
          name,
          city,
          address,
          latitude,
          longitude
        ),
        inventory (
          stock
        )
      `);

    // Search by product name
    if (typeof search === "string" && search.trim()) {
      query = query.ilike("name", `%${search.trim()}%`);
    }

    // Filter by category
    if (typeof categoryId === "string" && categoryId.trim()) {
      query = query.eq("category_id", categoryId.trim());
    }

    // Minimum price
    if (typeof minPrice === "string") {
      const value = Number(minPrice);

      if (!Number.isFinite(value) || value < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid minimum price",
        });
      }

      query = query.gte("price", value);
    }

    // Maximum price
    if (typeof maxPrice === "string") {
      const value = Number(maxPrice);

      if (!Number.isFinite(value) || value < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid maximum price",
        });
      }

      query = query.lte("price", value);
    }

    // Get products first
    const { data: products, error } = await query.order("created_at", {
      ascending: false,
    });

    if (error) {
      console.error("Get products error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to retrieve products",
      });
    }

    let filteredProducts = products || [];

    // Filter by city
    if (typeof city === "string" && city.trim()) {
      const citySearch = city.trim().toLowerCase();

      filteredProducts = filteredProducts.filter((product: any) => {
        const business = Array.isArray(product.businesses)
          ? product.businesses[0]
          : product.businesses;

        return (
          typeof business?.city === "string" &&
          business.city.toLowerCase() === citySearch
        );
      });
    }

    // Filter products that are currently in stock
    if (inStock === "true") {
      filteredProducts = filteredProducts.filter((product: any) => {
        const inventory = Array.isArray(product.inventory)
          ? product.inventory[0]
          : product.inventory;

        return typeof inventory?.stock === "number" && inventory.stock > 0;
      });
    }

    return res.status(200).json({
      success: true,
      count: filteredProducts.length,
      products: filteredProducts,
    });
  } catch (error) {
    console.error("Get all products error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// price comparison

export const getPriceComparison = async (
  req: Request,
  res: Response
) => {
  try {
    const { search, categoryId, city, inStock } = req.query;

    // Product name/search is required for comparison
    if (typeof search !== "string" || !search.trim()) {
      return res.status(400).json({
        success: false,
        message: "Search term is required for price comparison",
      });
    }

    let query = supabase
      .from("products")
      .select(`
        id,
        business_id,
        category_id,
        name,
        description,
        price,
        image_url,
        created_at,
        businesses (
          id,
          name,
          city,
          address,
          latitude,
          longitude
        ),
        inventory (
          stock
        )
      `)
      .ilike("name", `%${search.trim()}%`);

    // Optional category filter
    if (typeof categoryId === "string" && categoryId.trim()) {
      query = query.eq("category_id", categoryId.trim());
    }

    const { data: products, error } = await query.order("price", {
      ascending: true,
    });

    if (error) {
      console.error("Price comparison error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to compare product prices",
      });
    }

    let results = products || [];

    // Optional city filter
    if (typeof city === "string" && city.trim()) {
      const citySearch = city.trim().toLowerCase();

      results = results.filter((product: any) => {
        const business = Array.isArray(product.businesses)
          ? product.businesses[0]
          : product.businesses;

        return (
          typeof business?.city === "string" &&
          business.city.toLowerCase() === citySearch
        );
      });
    }

    // Optional stock filter
    if (inStock === "true") {
      results = results.filter((product: any) => {
        const inventory = Array.isArray(product.inventory)
          ? product.inventory[0]
          : product.inventory;

        return (
          typeof inventory?.stock === "number" &&
          inventory.stock > 0
        );
      });
    }

    // Convert database response into customer-friendly comparison data
    const comparison = results.map((product: any) => {
      const business = Array.isArray(product.businesses)
        ? product.businesses[0]
        : product.businesses;

      const inventory = Array.isArray(product.inventory)
        ? product.inventory[0]
        : product.inventory;

      return {
        productId: product.id,
        productName: product.name,
        price: product.price,
        stock: inventory?.stock ?? 0,
        business: {
          id: business?.id,
          name: business?.name,
          city: business?.city,
          address: business?.address,
          latitude: business?.latitude,
          longitude: business?.longitude,
        },
      };
    });

    return res.status(200).json({
      success: true,
      search: search.trim(),
      count: comparison.length,
      results: comparison,
    });
  } catch (error) {
    console.error("Price comparison error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


// *****


export const discoverNearbyProducts = async (
  req: Request,
  res: Response
) => {
  try {
    const { search, customerLat, customerLng, radiusKm } = req.query;

    // Validate required search and location parameters
    if (
      typeof search !== "string" ||
      !search.trim() ||
      typeof customerLat !== "string" ||
      typeof customerLng !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Search, customerLat and customerLng are required",
      });
    }

    const latitude = Number(customerLat);
    const longitude = Number(customerLng);
    const radius = radiusKm === undefined ? 5 : Number(radiusKm);

    if (
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180 ||
      !Number.isFinite(radius) ||
      radius <= 0 ||
      radius > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid coordinates or radius (maximum 100 km)",
      });
    }

    const { data: products, error } = await supabase
      .from("products")
      .select(`
        id,
        name,
        description,
        price,
        image_url,
        business_id,
        businesses (
          id,
          name,
          city,
          address,
          latitude,
          longitude
        ),
        inventory (
          stock
        )
      `)
      .ilike("name", `%${search.trim()}%`)
      .order("price", { ascending: true })
      .limit(500);

    if (error) {
      console.error("Nearby product query error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to discover nearby products",
      });
    }

    const results = (products || [])
      .map((product: any) => {
        const business = Array.isArray(product.businesses)
          ? product.businesses[0]
          : product.businesses;

        const inventory = Array.isArray(product.inventory)
          ? product.inventory[0]
          : product.inventory;

        if (
          typeof business?.latitude !== "number" ||
          typeof business?.longitude !== "number"
        ) {
          return null;
        }

        const distanceKm = calculateDistanceKm(
          { latitude, longitude },
          {
            latitude: business.latitude,
            longitude: business.longitude,
          }
        );

        return {
          productId: product.id,
          name: product.name,
          description: product.description,
          price: product.price,
          imageUrl: product.image_url,
          stock: inventory?.stock ?? 0,
          business: {
            id: business.id,
            name: business.name,
            city: business.city,
            address: business.address,
          },
          distanceKm,
        };
      })
      .filter(
        (product): product is NonNullable<typeof product> =>
          product !== null && product.distanceKm <= radius
      )
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return res.status(200).json({
      success: true,
      search: search.trim(),
      radiusKm: radius,
      count: results.length,
      results,
    });
  } catch (error) {
    console.error("Nearby discovery error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

