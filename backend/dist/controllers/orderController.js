"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCustomerOrderById = exports.getCustomerOrderHistory = exports.getSellerOrderHistory = exports.updateOrderStatus = exports.cancelOrder = exports.createOrder = void 0;
const supabase_1 = require("../config/supabase");
// create order
const createOrder = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        // Only customers may place orders.
        const { data: profile, error: profileError } = await supabase_1.supabase
            .from("users")
            .select("role")
            .eq("id", req.userId)
            .maybeSingle();
        if (profileError) {
            console.error("Customer role lookup error:", profileError);
            return res.status(500).json({
                success: false,
                message: "Unable to verify customer permissions",
            });
        }
        if (!profile || profile.role !== "customer") {
            return res.status(403).json({
                success: false,
                message: "Only customers can place orders",
            });
        }
        const { businessId, items, deliveryAddress } = req.body ?? {};
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (typeof businessId !== "string" || !uuidRegex.test(businessId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid business ID",
            });
        }
        if (!Array.isArray(items) || items.length < 1 || items.length > 50) {
            return res.status(400).json({
                success: false,
                message: "Order must contain between 1 and 50 items",
            });
        }
        for (const item of items) {
            if (!item ||
                typeof item !== "object" ||
                Array.isArray(item) ||
                Object.keys(item).length !== 2 ||
                // !Object.hasOwn(item, "productId") ||
                // !Object.hasOwn(item, "quantity") ||
                !Object.prototype.hasOwnProperty.call(item, "productId") ||
                !Object.prototype.hasOwnProperty.call(item, "quantity") ||
                typeof item.productId !== "string" ||
                !uuidRegex.test(item.productId) ||
                !Number.isSafeInteger(item.quantity) ||
                item.quantity < 1 ||
                item.quantity > 1000000) {
                return res.status(400).json({
                    success: false,
                    message: "Each item must have a valid productId and quantity",
                });
            }
        }
        const productIds = items.map((item) => item.productId.toLowerCase());
        if (new Set(productIds).size !== productIds.length) {
            return res.status(400).json({
                success: false,
                message: "Duplicate products are not allowed",
            });
        }
        if (typeof deliveryAddress !== "string" ||
            deliveryAddress.trim().length < 1 ||
            deliveryAddress.trim().length > 1000) {
            return res.status(400).json({
                success: false,
                message: "A valid delivery address is required",
            });
        }
        const { data: result, error: createError } = await supabase_1.supabase.rpc("create_order_atomic_v1", {
            p_customer_id: req.userId,
            p_business_id: businessId,
            p_items: items,
            p_delivery_address: deliveryAddress.trim(),
        });
        if (createError) {
            //   console.error("Atomic order creation error:", {
            //     code: createError.code,
            //     message: createError.message,
            //   });
            console.error("Atomic order creation error:", {
                code: createError.code,
                message: createError.message,
                details: createError.details,
                hint: createError.hint,
            });
            switch (createError.code) {
                case "P3001":
                    return res.status(404).json({
                        success: false,
                        message: "Business not found",
                    });
                case "P3002":
                    return res.status(404).json({
                        success: false,
                        message: "A product is unavailable for this business",
                    });
                case "P3003":
                    return res.status(409).json({
                        success: false,
                        message: "A product has an invalid price",
                    });
                case "P3004":
                    return res.status(409).json({
                        success: false,
                        message: "Insufficient stock",
                    });
                case "P3005":
                    return res.status(400).json({
                        success: false,
                        message: "Order total exceeds the allowed limit",
                    });
                case "22023":
                    return res.status(400).json({
                        success: false,
                        message: "Invalid order request",
                    });
                case "P3006":
                    return res.status(403).json({
                        success: false,
                        message: "Only customer accounts can place orders",
                    });
                default:
                    return res.status(500).json({
                        success: false,
                        message: "Unable to place order",
                    });
            }
        }
        if (!result || result.success !== true) {
            console.error("Unexpected order creation result");
            return res.status(500).json({
                success: false,
                message: "Unable to place order",
            });
        }
        return res.status(201).json({
            success: true,
            message: "Order placed successfully",
            order: {
                id: result.order_id,
                status: result.status,
                totalAmount: result.total_amount,
                itemCount: result.item_count,
            },
        });
    }
    catch (error) {
        console.error("Create order error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.createOrder = createOrder;
const cancelOrder = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const { orderId } = req.params;
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (typeof orderId !== "string" || !uuidRegex.test(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID",
            });
        }
        // Verify whether the requester owns the order as a customer.
        const { data: customerOrder, error: customerError } = await supabase_1.supabase
            .from("orders")
            .select("id, status")
            .eq("id", orderId)
            .eq("customer_id", req.userId)
            .maybeSingle();
        if (customerError) {
            console.error("Customer order lookup error:", customerError);
            return res.status(500).json({
                success: false,
                message: "Unable to verify order ownership",
            });
        }
        let actorType = null;
        if (customerOrder) {
            actorType = "customer";
        }
        else {
            // If not the customer, check whether the requester owns
            // the business associated with this order.
            const { data: sellerOrder, error: sellerError } = await supabase_1.supabase
                .from("orders")
                .select("id, status, business_id")
                .eq("id", orderId)
                .maybeSingle();
            if (sellerError) {
                console.error("Seller order lookup error:", sellerError);
                return res.status(500).json({
                    success: false,
                    message: "Unable to verify order ownership",
                });
            }
            if (!sellerOrder) {
                return res.status(404).json({
                    success: false,
                    message: "Order not found",
                });
            }
            const { data: business, error: businessError } = await supabase_1.supabase
                .from("businesses")
                .select("id")
                .eq("id", sellerOrder.business_id)
                .eq("owner_id", req.userId)
                .maybeSingle();
            if (businessError) {
                console.error("Seller business lookup error:", businessError);
                return res.status(500).json({
                    success: false,
                    message: "Unable to verify order ownership",
                });
            }
            if (!business) {
                return res.status(404).json({
                    success: false,
                    message: "Order not found",
                });
            }
            actorType = "seller";
        }
        const { data: result, error: cancellationError } = await supabase_1.supabase.rpc("cancel_order_atomic_v2", {
            p_order_id: orderId,
            p_actor_user_id: req.userId,
            p_actor_type: actorType,
        });
        if (cancellationError) {
            console.error("Atomic order cancellation error:", {
                code: cancellationError.code,
                message: cancellationError.message,
            });
            switch (cancellationError.code) {
                case "P2001":
                    return res.status(404).json({
                        success: false,
                        message: "Order not found",
                    });
                case "P2002":
                    return res.status(409).json({
                        success: false,
                        message: "Order cannot be cancelled in its current state",
                    });
                case "P2003":
                    return res.status(409).json({
                        success: false,
                        message: "Order items or inventory prevent cancellation",
                    });
                case "22023":
                    return res.status(400).json({
                        success: false,
                        message: "Invalid cancellation request",
                    });
                default:
                    return res.status(500).json({
                        success: false,
                        message: "Unable to process order cancellation",
                    });
            }
        }
        if (!result || result.success !== true) {
            console.error("Unexpected cancellation result");
            return res.status(500).json({
                success: false,
                message: "Unable to cancel order",
            });
        }
        return res.status(200).json({
            success: true,
            message: result.already_cancelled
                ? "Order was already cancelled"
                : "Order cancelled successfully",
            order: {
                id: result.order_id,
                status: result.status,
            },
            alreadyCancelled: result.already_cancelled,
        });
    }
    catch (error) {
        console.error("Cancel order error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.cancelOrder = cancelOrder;
// Add the seller status controller
const updateOrderStatus = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const { orderId } = req.params;
        const { status } = req.body ?? {};
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (typeof orderId !== "string" || !uuidRegex.test(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID",
            });
        }
        const allowedStatuses = ["confirmed", "preparing", "ready", "completed"];
        if (typeof status !== "string" || !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid target status",
            });
        }
        // Verify the account is a seller before calling the database function.
        const { data: profile, error: profileError } = await supabase_1.supabase
            .from("users")
            .select("role")
            .eq("id", req.userId)
            .maybeSingle();
        if (profileError) {
            console.error("Seller role lookup failed:", profileError);
            return res.status(500).json({
                success: false,
                message: "Unable to verify account permissions",
            });
        }
        if (!profile || profile.role !== "seller") {
            return res.status(403).json({
                success: false,
                message: "Only sellers can update order status",
            });
        }
        const { data: result, error: updateError } = await supabase_1.supabase.rpc("update_order_status_atomic_v1", {
            p_order_id: orderId,
            p_actor_user_id: req.userId,
            p_new_status: status,
        });
        if (updateError) {
            console.error("Atomic order status update failed:", {
                code: updateError.code,
                message: updateError.message,
                details: updateError.details,
                hint: updateError.hint,
            });
            switch (updateError.code) {
                case "P4001":
                    return res.status(404).json({
                        success: false,
                        message: "Order not found",
                    });
                case "P4002":
                    return res.status(409).json({
                        success: false,
                        message: "Order status transition is not allowed",
                    });
                case "22023":
                    return res.status(400).json({
                        success: false,
                        message: "Invalid order status request",
                    });
                default:
                    return res.status(500).json({
                        success: false,
                        message: "Unable to update order status",
                    });
            }
        }
        if (!result || result.success !== true) {
            console.error("Unexpected order status update result");
            return res.status(500).json({
                success: false,
                message: "Unable to update order status",
            });
        }
        return res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            order: {
                id: result.order_id,
                status: result.status,
            },
        });
    }
    catch (error) {
        console.error("Update order status error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.updateOrderStatus = updateOrderStatus;
// Add the seller order-history controller
const getSellerOrderHistory = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        // Validate pagination parameters.
        const parsePositiveInteger = (value, defaultValue, maxValue) => {
            if (value === undefined)
                return defaultValue;
            if (typeof value !== "string" || !/^\d+$/.test(value)) {
                return null;
            }
            const parsed = Number(value);
            if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maxValue) {
                return null;
            }
            return parsed;
        };
        const page = parsePositiveInteger(req.query.page, 1, 1000000);
        const limit = parsePositiveInteger(req.query.limit, 10, 100);
        if (page === null || limit === null) {
            return res.status(400).json({
                success: false,
                message: "Page must be positive and limit must be between 1 and 100",
            });
        }
        const offset = (page - 1) * limit;
        if (!Number.isSafeInteger(offset)) {
            return res.status(400).json({
                success: false,
                message: "Pagination parameters are out of range",
            });
        }
        // Verify the account role.
        const { data: profile, error: profileError } = await supabase_1.supabase
            .from("users")
            .select("role")
            .eq("id", req.userId)
            .maybeSingle();
        if (profileError) {
            console.error("Seller history role lookup failed:", {
                code: profileError.code,
                message: profileError.message,
            });
            return res.status(500).json({
                success: false,
                message: "Unable to verify account permissions",
            });
        }
        if (!profile || profile.role !== "seller") {
            return res.status(403).json({
                success: false,
                message: "Only sellers can view seller order history",
            });
        }
        // Find businesses owned by this seller.
        const { data: businesses, error: businessesError } = await supabase_1.supabase
            .from("businesses")
            .select("id")
            .eq("owner_id", req.userId);
        if (businessesError) {
            console.error("Seller businesses lookup failed:", {
                code: businessesError.code,
                message: businessesError.message,
            });
            return res.status(500).json({
                success: false,
                message: "Unable to load seller order history",
            });
        }
        const businessIds = (businesses ?? []).map((business) => business.id);
        if (businessIds.length === 0) {
            return res.status(200).json({
                success: true,
                orders: [],
                pagination: {
                    page,
                    limit,
                    total: 0,
                    totalPages: 0,
                },
            });
        }
        // Fetch only orders for businesses owned by this seller.
        const { data: orders, error: ordersError, count, } = await supabase_1.supabase
            .from("orders")
            .select(`
  id,
  business_id,
  total_amount,
  status,
  delivery_address,
  created_at,

  businesses (
    id,
    name
  ),

  order_items (
    id,
    product_id,
    quantity,
    price,

    products (
      id,
      name,
      image_url
    )
  )
`, { count: "exact" })
            .in("business_id", businessIds)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .range(offset, offset + limit - 1);
        if (ordersError) {
            console.error("Seller order history query failed:", {
                code: ordersError.code,
                message: ordersError.message,
            });
            return res.status(500).json({
                success: false,
                message: "Unable to load seller order history",
            });
        }
        const total = count ?? 0;
        return res.status(200).json({
            success: true,
            orders: orders ?? [],
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    }
    catch (error) {
        console.error("Get seller order history error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getSellerOrderHistory = getSellerOrderHistory;
// ***customer order-history
const getCustomerOrderHistory = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        // Only customers may view customer order history.
        const { data: profile, error: profileError } = await supabase_1.supabase
            .from("users")
            .select("role")
            .eq("id", req.userId)
            .maybeSingle();
        if (profileError) {
            console.error("Customer history role lookup failed:", {
                code: profileError.code,
                message: profileError.message,
            });
            return res.status(500).json({
                success: false,
                message: "Unable to verify account permissions",
            });
        }
        if (!profile || profile.role !== "customer") {
            return res.status(403).json({
                success: false,
                message: "Only customers can view customer order history",
            });
        }
        // Validate pagination.
        const parsePositiveInteger = (value, defaultValue, maxValue) => {
            if (value === undefined)
                return defaultValue;
            if (typeof value !== "string" || !/^\d+$/.test(value)) {
                return null;
            }
            const parsed = Number(value);
            if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maxValue) {
                return null;
            }
            return parsed;
        };
        const page = parsePositiveInteger(req.query.page, 1, 1000000);
        const limit = parsePositiveInteger(req.query.limit, 10, 100);
        if (page === null || limit === null) {
            return res.status(400).json({
                success: false,
                message: "Page must be positive and limit must be between 1 and 100",
            });
        }
        const offset = (page - 1) * limit;
        if (!Number.isSafeInteger(offset)) {
            return res.status(400).json({
                success: false,
                message: "Pagination parameters are out of range",
            });
        }
        // Critical: restrict results to the authenticated customer.
        // Never accept customer_id from query parameters or the request body.
        const { data: orders, error: ordersError, count, } = await supabase_1.supabase
            .from("orders")
            // .select(
            //   `
            //     id,
            //     business_id,
            //     total_amount,
            //     status,
            //     delivery_address,
            //     created_at,
            //     order_items (
            //       id,
            //       product_id,
            //       quantity,
            //       price,
            //       created_at
            //     )
            //   `,
            //   { count: "exact" },
            // )
            .select(`
    id,
    business_id,
    total_amount,
    status,
    delivery_address,
    created_at,

    businesses (
      id,
      name
    ),

    order_items (
      id,
      product_id,
      quantity,
      price,
      created_at,

      products (
        id,
        name,
        image_url
      )
    )
  `, { count: "exact" })
            .eq("customer_id", req.userId)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .range(offset, offset + limit - 1);
        if (ordersError) {
            console.error("Customer order history query failed:", {
                code: ordersError.code,
                message: ordersError.message,
            });
            return res.status(500).json({
                success: false,
                message: "Unable to load customer order history",
            });
        }
        const total = count ?? 0;
        return res.status(200).json({
            success: true,
            orders: orders ?? [],
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    }
    catch (error) {
        console.error("Get customer order history error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getCustomerOrderHistory = getCustomerOrderHistory;
const getCustomerOrderById = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const { orderId } = req.params;
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (typeof orderId !== "string" || !uuidRegex.test(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID",
            });
        }
        // Verify customer role.
        const { data: profile, error: profileError } = await supabase_1.supabase
            .from("users")
            .select("role")
            .eq("id", req.userId)
            .maybeSingle();
        if (profileError) {
            console.error("Customer role lookup failed:", profileError);
            return res.status(500).json({
                success: false,
                message: "Unable to verify account permissions",
            });
        }
        if (!profile || profile.role !== "customer") {
            return res.status(403).json({
                success: false,
                message: "Only customers can view customer orders",
            });
        }
        // Fetch only the order owned by the authenticated customer.
        const { data: order, error: orderError } = await supabase_1.supabase
            .from("orders")
            .select(`
        id,
        business_id,
        total_amount,
        status,
        delivery_address,
        created_at,

        businesses (
          id,
          name
        ),

        order_items (
          id,
          product_id,
          quantity,
          price,
          created_at,

          products (
            id,
            name,
            image_url
          )
        )
      `)
            .eq("id", orderId)
            .eq("customer_id", req.userId)
            .maybeSingle();
        if (orderError) {
            console.error("Customer order details query failed:", {
                code: orderError.code,
                message: orderError.message,
            });
            return res.status(500).json({
                success: false,
                message: "Unable to load order details",
            });
        }
        // Do not reveal whether another customer's order exists.
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }
        return res.status(200).json({
            success: true,
            order,
        });
    }
    catch (error) {
        console.error("Get customer order details error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getCustomerOrderById = getCustomerOrderById;
