"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.discoverNearbyProducts = exports.getPriceComparison = exports.getProductById = exports.getAllProducts = exports.deleteProduct = exports.updateProduct = exports.getMyProducts = exports.createProduct = void 0;
const supabase_1 = require("../config/supabase");
const createProduct = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                message: "Request body must be a JSON object",
            });
        }
        const { name, description, price, categoryId, imageUrl, stock } = req.body;
        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Product name is required",
            });
        }
        if (name.trim().length > 150) {
            return res.status(400).json({
                success: false,
                message: "Product name must be between 1 and 150 characters",
            });
        }
        if (description !== undefined &&
            description !== null &&
            typeof description !== "string") {
            return res.status(400).json({
                success: false,
                message: "Description must be a string or null",
            });
        }
        if (typeof description === "string" && description.length > 5000) {
            return res.status(400).json({
                success: false,
                message: "Description must be at most 5000 characters",
            });
        }
        if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
            return res.status(400).json({
                success: false,
                message: "Valid product price is required",
            });
        }
        if (price > 99999999.99) {
            return res.status(400).json({
                success: false,
                message: "Price must be between 0 and 99999999.99",
            });
        }
        // if (stock !== undefined && (!Number.isInteger(stock) || stock < 0)) {
        //   return res.status(400).json({
        //     success: false,
        //     message: "Stock must be a non-negative integer",
        //   });
        // }
        if (stock !== undefined &&
            (typeof stock !== "number" ||
                !Number.isSafeInteger(stock) ||
                stock < 0 ||
                stock > 1000000)) {
            return res.status(400).json({
                success: false,
                message: "Stock must be an integer between 0 and 1000000",
            });
        }
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (categoryId !== undefined &&
            categoryId !== null &&
            (typeof categoryId !== "string" || !uuidRegex.test(categoryId))) {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID",
            });
        }
        // ***category-existence validation
        if (typeof categoryId === "string") {
            const { data: category, error: categoryError } = await supabase_1.supabase
                .from("categories")
                .select("id")
                .eq("id", categoryId)
                .maybeSingle();
            if (categoryError) {
                console.error("Category validation error:", categoryError);
                return res.status(500).json({
                    success: false,
                    message: "Unable to validate product category",
                });
            }
            if (!category) {
                return res.status(400).json({
                    success: false,
                    message: "Category does not exist",
                });
            }
        }
        // *********Add image URL validation
        if (imageUrl !== undefined && imageUrl !== null) {
            if (typeof imageUrl !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Image URL must be a string or null",
                });
            }
            const trimmedImageUrl = imageUrl.trim();
            if (trimmedImageUrl) {
                try {
                    const parsedUrl = new URL(trimmedImageUrl);
                    if (parsedUrl.protocol !== "https:" ||
                        !parsedUrl.hostname ||
                        parsedUrl.username ||
                        parsedUrl.password) {
                        return res.status(400).json({
                            success: false,
                            message: "Image URL must use HTTPS and cannot contain credentials",
                        });
                    }
                }
                catch {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid image URL",
                    });
                }
            }
        }
        // Find the authenticated seller's business.
        const { data: business, error: businessError } = await supabase_1.supabase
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
        //     const { data: product, error: productError } = await supabase
        //       .from("products")
        //       .insert({
        //         business_id: business.id,
        //         category_id: categoryId || null,
        //         name: name.trim(),
        //         description:
        //           typeof description === "string" ? description.trim() || null : null,
        //         price,
        //         // image_url: imageUrl || null,
        //         image_url:
        //           typeof imageUrl === "string" && imageUrl.trim()
        //             ? imageUrl.trim()
        //             : null,
        //       })
        //       .select(
        //         "id, business_id, category_id, name, description, price, image_url, created_at",
        //       )
        //       .single();
        //     if (productError) {
        //       console.error("Product creation error:", productError);
        //       return res.status(500).json({
        //         success: false,
        //         message: "Unable to create product",
        //       });
        //     }
        //     // Create inventory record for the new product.
        //     const { error: inventoryError } = await supabase.from("inventory").insert({
        //       product_id: product.id,
        //       stock: stock ?? 0,
        //     });
        //     if (inventoryError) {
        //       console.error("Inventory creation error:", inventoryError);
        //       // Remove the product if inventory creation fails.
        //       await supabase
        //         .from("products")
        //         .delete()
        //         .eq("id", product.id)
        //         .eq("business_id", business.id);
        //       return res.status(500).json({
        //         success: false,
        //         message: "Unable to create product inventory",
        //       });
        //     }
        //     return res.status(201).json({
        //       success: true,
        //       message: "Product created successfully",
        //       product,
        //     });
        //   } catch (error) {
        //     console.error("Create product error:", error);
        //     return res.status(500).json({
        //       success: false,
        //       message: "Internal server error",
        //     });
        //   }
        // };
        // Create the product and inventory atomically.
        const { data: result, error: creationError } = await supabase_1.supabase.rpc("create_product_with_inventory_v1", {
            p_business_id: business.id,
            p_name: name.trim(),
            p_description: typeof description === "string" ? description.trim() || null : null,
            p_price: price,
            p_category_id: categoryId || null,
            p_image_url: typeof imageUrl === "string" && imageUrl.trim()
                ? imageUrl.trim()
                : null,
            p_stock: stock ?? 0,
        });
        if (creationError) {
            console.error("Atomic product creation error:", creationError);
            return res.status(500).json({
                success: false,
                message: "Unable to create product and inventory",
            });
        }
        // const product = result?.product;
        // if (!product) {
        //   console.error("Atomic creation returned no product");
        //   return res.status(500).json({
        //     success: false,
        //     message: "Unable to create product and inventory",
        //   });
        // }
        const product = result?.product;
        const inventory = result?.inventory;
        if (!product || !inventory || inventory.product_id !== product.id) {
            console.error("Atomic creation returned an invalid result");
            return res.status(500).json({
                success: false,
                message: "Unable to create product and inventory",
            });
        }
        return res.status(201).json({
            success: true,
            message: "Product created successfully",
            product,
        });
    }
    catch (error) {
        console.error("Create product error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.createProduct = createProduct;
const getMyProducts = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        // Find the authenticated seller's business
        const { data: business, error: businessError } = await supabase_1.supabase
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
        const { data: products, error: productsError } = await supabase_1.supabase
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
        inventory (
          stock,
          updated_at
        )
      `)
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
    }
    catch (error) {
        console.error("Get my products error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getMyProducts = getMyProducts;
// update product
const updateProduct = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        // const { productId } = req.params;
        const productId = req.params.productId;
        if (typeof productId !== "string" || !productId.trim()) {
            return res.status(400).json({
                success: false,
                message: "Product ID is required",
            });
        }
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID",
            });
        }
        // const { name, description, price, categoryId, imageUrl } = req.body;
        // const allowedFields = [
        //   "name",
        //   "description",
        //   "price",
        //   "categoryId",
        //   "imageUrl",
        // ];
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                message: "Request body must be a JSON object",
            });
        }
        const { name, description, price, categoryId, imageUrl } = req.body;
        const allowedFields = [
            "name",
            "description",
            "price",
            "categoryId",
            "imageUrl",
        ];
        const suppliedFields = Object.keys(req.body);
        if (suppliedFields.length === 0 ||
            suppliedFields.some((field) => !allowedFields.includes(field))) {
            return res.status(400).json({
                success: false,
                message: "Provide valid product fields to update",
            });
        }
        if (name === undefined &&
            description === undefined &&
            price === undefined &&
            categoryId === undefined &&
            imageUrl === undefined) {
            return res.status(400).json({
                success: false,
                message: "At least one field is required to update",
            });
        }
        if (name !== undefined &&
            (typeof name !== "string" ||
                name.trim().length === 0 ||
                name.trim().length > 150)) {
            return res.status(400).json({
                success: false,
                message: "Product name must be between 1 and 150 characters",
            });
        }
        if (description !== undefined &&
            description !== null &&
            (typeof description !== "string" || description.length > 5000)) {
            return res.status(400).json({
                success: false,
                message: "Description must be a string of at most 5000 characters or null",
            });
        }
        if (price !== undefined &&
            (typeof price !== "number" ||
                !Number.isFinite(price) ||
                price < 0 ||
                price > 99999999.99)) {
            return res.status(400).json({
                success: false,
                message: "Price must be between 0 and 99999999.99",
            });
        }
        // const uuidRegex =
        //   /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (categoryId !== undefined &&
            categoryId !== null &&
            (typeof categoryId !== "string" || !uuidRegex.test(categoryId))) {
            return res.status(400).json({
                success: false,
                message: "Category ID must be a valid UUID or null",
            });
        }
        if (typeof categoryId === "string") {
            const { data: category, error: categoryError } = await supabase_1.supabase
                .from("categories")
                .select("id")
                .eq("id", categoryId)
                .maybeSingle();
            if (categoryError) {
                console.error("Category lookup failed:", categoryError);
                return res.status(500).json({
                    success: false,
                    message: "Unable to validate product category",
                });
            }
            if (!category) {
                return res.status(400).json({
                    success: false,
                    message: "Category does not exist",
                });
            }
        }
        if (imageUrl !== undefined && imageUrl !== null) {
            if (typeof imageUrl !== "string" || imageUrl.length > 2048) {
                return res.status(400).json({
                    success: false,
                    message: "Image URL must be a valid URL string or null",
                });
            }
            try {
                const parsedUrl = new URL(imageUrl);
                if (parsedUrl.protocol !== "https:" ||
                    !parsedUrl.hostname ||
                    parsedUrl.username ||
                    parsedUrl.password) {
                    return res.status(400).json({
                        success: false,
                        message: "Image URL must use HTTPS and cannot contain credentials",
                    });
                }
            }
            catch {
                return res.status(400).json({
                    success: false,
                    message: "Invalid image URL",
                });
            }
        }
        // Find seller's business
        const { data: business, error: businessError } = await supabase_1.supabase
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
        const updateData = {};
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
            updateData.category_id = categoryId;
        }
        if (imageUrl !== undefined) {
            updateData.image_url =
                typeof imageUrl === "string" ? imageUrl.trim() || null : null;
        }
        const { data: product, error: productError } = await supabase_1.supabase
            .from("products")
            .update(updateData)
            .eq("id", productId)
            .eq("business_id", business.id)
            .select("id, business_id, category_id, name, description, price, image_url, created_at")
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
    }
    catch (error) {
        console.error("Update product error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.updateProduct = updateProduct;
// delete product
const deleteProduct = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        // const { productId } = req.params;
        const productId = req.params.productId;
        if (typeof productId !== "string" || !productId.trim()) {
            return res.status(400).json({
                success: false,
                message: "Product ID is required",
            });
        }
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID",
            });
        }
        // Find the authenticated seller's business
        const { data: business, error: businessError } = await supabase_1.supabase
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
        const { data: deletedProduct, error: deleteError } = await supabase_1.supabase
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
    }
    catch (error) {
        console.error("Delete product error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.deleteProduct = deleteProduct;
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
const getAllProducts = async (req, res) => {
    try {
        const { search, categoryId, minPrice, maxPrice, city, inStock } = req.query;
        let query = supabase_1.supabase.from("products").select(`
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
            filteredProducts = filteredProducts.filter((product) => {
                const business = Array.isArray(product.businesses)
                    ? product.businesses[0]
                    : product.businesses;
                return (typeof business?.city === "string" &&
                    business.city.toLowerCase() === citySearch);
            });
        }
        // Filter products that are currently in stock
        if (inStock === "true") {
            filteredProducts = filteredProducts.filter((product) => {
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
    }
    catch (error) {
        console.error("Get all products error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getAllProducts = getAllProducts;
const getProductById = async (req, res) => {
    try {
        // const { productId } = req.params;
        const productId = req.params.productId;
        if (typeof productId !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID",
            });
        }
        // Validate product ID
        const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (!UUID_REGEX.test(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID",
            });
        }
        // Fetch product with business and inventory information
        const { data: product, error } = await supabase_1.supabase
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
            .eq("id", productId)
            .maybeSingle();
        if (error) {
            console.error("Get product details error:", error);
            return res.status(500).json({
                success: false,
                message: "Unable to retrieve product details",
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
            product,
        });
    }
    catch (error) {
        console.error("Get product by ID error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getProductById = getProductById;
// price comparison
const getPriceComparison = async (req, res) => {
    try {
        const { search, categoryId, city, inStock, page, limit } = req.query;
        // Validate search term
        if (typeof search !== "string" ||
            !search.trim() ||
            search.trim().length > 100) {
            return res.status(400).json({
                success: false,
                message: "Search must be between 1 and 100 characters",
            });
        }
        // Validate category UUID when provided
        const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (categoryId !== undefined) {
            if (typeof categoryId !== "string" ||
                !UUID_REGEX.test(categoryId.trim())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID",
                });
            }
        }
        // Validate stock filter
        if (inStock !== undefined && inStock !== "true" && inStock !== "false") {
            return res.status(400).json({
                success: false,
                message: "inStock must be true or false",
            });
        }
        // Validate city filter
        if (city !== undefined &&
            (typeof city !== "string" || !city.trim() || city.trim().length > 100)) {
            return res.status(400).json({
                success: false,
                message: "City must be between 1 and 100 characters",
            });
        }
        // Validate pagination
        const pageNumber = page === undefined ? 1 : Number(page);
        const pageSize = limit === undefined ? 20 : Number(limit);
        if (!Number.isInteger(pageNumber) ||
            pageNumber < 1 ||
            !Number.isInteger(pageSize) ||
            pageSize < 1 ||
            pageSize > 100) {
            return res.status(400).json({
                success: false,
                message: "Page must be >= 1 and limit must be between 1 and 100",
            });
        }
        // let query = supabase
        //   .from("products")
        //   .select(
        //     `
        //     id,
        //     business_id,
        //     category_id,
        //     name,
        //     description,
        //     price,
        //     image_url,
        //     created_at,
        //     businesses (
        //       id,
        //       name,
        //       city,
        //       address,
        //       latitude,
        //       longitude
        //     ),
        //     inventory (
        //       stock
        //     )
        //   `,
        //   )
        //   .ilike("name", `%${search.trim()}%`);
        // // Optional category filter
        // if (typeof categoryId === "string" && categoryId.trim()) {
        //   query = query.eq("category_id", categoryId.trim());
        // }
        // const { data: products, error } = await query.order("price", {
        //   ascending: true,
        // });
        // if (error) {
        //   console.error("Price comparison error:", error);
        //   return res.status(500).json({
        //     success: false,
        //     message: "Unable to compare product prices",
        //   });
        // }
        // let results = products || [];
        // // Optional city filter
        // if (typeof city === "string" && city.trim()) {
        //   const citySearch = city.trim().toLowerCase();
        //   results = results.filter((product: any) => {
        //     const business = Array.isArray(product.businesses)
        //       ? product.businesses[0]
        //       : product.businesses;
        //     return (
        //       typeof business?.city === "string" &&
        //       business.city.toLowerCase() === citySearch
        //     );
        //   });
        // }
        // // Optional stock filter
        // if (inStock === "true") {
        //   results = results.filter((product: any) => {
        //     const inventory = Array.isArray(product.inventory)
        //       ? product.inventory[0]
        //       : product.inventory;
        //     return typeof inventory?.stock === "number" && inventory.stock > 0;
        //   });
        // }
        // // Convert database response into customer-friendly comparison data
        // const comparison = results.map((product: any) => {
        //   const business = Array.isArray(product.businesses)
        //     ? product.businesses[0]
        //     : product.businesses;
        //   const inventory = Array.isArray(product.inventory)
        //     ? product.inventory[0]
        //     : product.inventory;
        //   return {
        //     productId: product.id,
        //     productName: product.name,
        //     price: product.price,
        //     stock: inventory?.stock ?? 0,
        //     business: {
        //       id: business?.id,
        //       name: business?.name,
        //       city: business?.city,
        //       address: business?.address,
        //       latitude: business?.latitude,
        //       longitude: business?.longitude,
        //     },
        //   };
        // });
        let query = supabase_1.supabase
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
        businesses!inner (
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
      `, { count: "exact" })
            .ilike("name", `%${search.trim()}%`);
        if (typeof categoryId === "string") {
            query = query.eq("category_id", categoryId.trim());
        }
        if (typeof city === "string" && city.trim()) {
            query = query.ilike("businesses.city", city.trim());
        }
        // if (inStock === "true") {
        //   query = query.gt("inventory.stock", 0);
        // }
        // if (inStock === "false") {
        //   query = query.or("stock.eq.0,stock.is.null", {
        //     referencedTable: "inventory",
        //   });
        // }
        if (inStock === "true" || inStock === "false") {
            let inventoryQuery = supabase_1.supabase.from("inventory").select("product_id");
            if (inStock === "true") {
                inventoryQuery = inventoryQuery.gt("stock", 0);
            }
            else {
                inventoryQuery = inventoryQuery.eq("stock", 0);
            }
            const { data: inventoryRows, error: inventoryError } = await inventoryQuery;
            if (inventoryError) {
                console.error("Price comparison inventory filter error:", inventoryError);
                return res.status(500).json({
                    success: false,
                    message: "Unable to filter product availability",
                });
            }
            const productIds = (inventoryRows ?? []).map((row) => row.product_id);
            if (inStock === "true" || productIds.length > 0) {
                query = query.in("id", productIds);
            }
            else {
                // No products have zero stock.
                query = query.eq("id", "00000000-0000-0000-0000-000000000000");
            }
        }
        const from = (pageNumber - 1) * pageSize;
        const to = from + pageSize - 1;
        const { data: products, error, count, } = await query
            .order("price", { ascending: true })
            .order("id", { ascending: true })
            .range(from, to);
        if (error) {
            console.error("Price comparison error:", error);
            return res.status(500).json({
                success: false,
                message: "Unable to compare product prices",
            });
        }
        const comparison = (products ?? []).map((product) => {
            const business = Array.isArray(product.businesses)
                ? product.businesses[0]
                : product.businesses;
            const inventory = Array.isArray(product.inventory)
                ? product.inventory[0]
                : product.inventory;
            const stock = inventory?.stock ?? 0;
            return {
                productId: product.id,
                productName: product.name,
                price: product.price,
                stock,
                availability: stock > 0 ? "in_stock" : "out_of_stock",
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
        // return res.status(200).json({
        //   success: true,
        //   search: search.trim(),
        //   count: comparison.length,
        //   results: comparison,
        // });
        return res.status(200).json({
            success: true,
            search: search.trim(),
            count: comparison.length,
            results: comparison,
            pagination: {
                page: pageNumber,
                limit: pageSize,
                total: count ?? 0,
                totalPages: Math.ceil((count ?? 0) / pageSize),
                hasNextPage: pageNumber * pageSize < (count ?? 0),
                hasPreviousPage: pageNumber > 1,
            },
        });
    }
    catch (error) {
        console.error("Price comparison error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getPriceComparison = getPriceComparison;
// *****
const discoverNearbyProducts = async (req, res) => {
    try {
        const { search, customerLat, customerLng, radiusKm, categoryId, inStock, sortBy, page, limit, } = req.query;
        if (typeof search !== "string" ||
            !search.trim() ||
            typeof customerLat !== "string" ||
            typeof customerLng !== "string") {
            return res.status(400).json({
                success: false,
                message: "Search, customerLat and customerLng are required",
            });
        }
        const latitude = Number(customerLat);
        const longitude = Number(customerLng);
        const radius = radiusKm === undefined ? 5 : Number(radiusKm);
        const pageNumber = page === undefined ? 1 : Number(page);
        const pageSize = limit === undefined ? 20 : Number(limit);
        if (!Number.isFinite(latitude) ||
            latitude < -90 ||
            latitude > 90 ||
            !Number.isFinite(longitude) ||
            longitude < -180 ||
            longitude > 180 ||
            !Number.isFinite(radius) ||
            radius <= 0 ||
            radius > 100) {
            return res.status(400).json({
                success: false,
                message: "Invalid coordinates or radius (maximum 100 km)",
            });
        }
        if (!Number.isInteger(pageNumber) ||
            pageNumber < 1 ||
            !Number.isInteger(pageSize) ||
            pageSize < 1 ||
            pageSize > 100) {
            return res.status(400).json({
                success: false,
                message: "Page must be >= 1 and limit must be between 1 and 100",
            });
        }
        // if (
        //   categoryId !== undefined &&
        //   (typeof categoryId !== "string" || !categoryId.trim())
        // ) {
        //   return res.status(400).json({
        //     success: false,
        //     message: "Invalid category ID",
        //   });
        // }
        const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (categoryId !== undefined) {
            if (typeof categoryId !== "string" ||
                !UUID_REGEX.test(categoryId.trim())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID",
                });
            }
        }
        if (inStock !== undefined && inStock !== "true" && inStock !== "false") {
            return res.status(400).json({
                success: false,
                message: "inStock must be true or false",
            });
        }
        if (sortBy !== undefined && sortBy !== "price" && sortBy !== "distance") {
            return res.status(400).json({
                success: false,
                message: "sortBy must be price or distance",
            });
        }
        const { data, error } = await supabase_1.supabase.rpc("discover_nearby_products", {
            p_search: search.trim(),
            p_latitude: latitude,
            p_longitude: longitude,
            p_radius_km: radius,
            p_category_id: typeof categoryId === "string" ? categoryId.trim() : null,
            p_in_stock: inStock === "true",
            p_sort_by: sortBy === "price" ? "price" : "distance",
            p_page: pageNumber,
            p_page_size: pageSize,
        });
        if (error) {
            console.error("Nearby product discovery RPC error:", error);
            return res.status(500).json({
                success: false,
                message: "Unable to discover nearby products",
            });
        }
        return res.status(200).json(data);
    }
    catch (error) {
        console.error("Nearby discovery error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.discoverNearbyProducts = discoverNearbyProducts;
