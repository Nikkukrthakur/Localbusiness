"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAdminAnalytics = exports.getAdminOrders = exports.getAdminProducts = exports.getAdminBusinesses = exports.getAdminUsers = exports.getSellerApplications = exports.verifyAdmin = exports.approveSellerApplication = void 0;
const supabase_1 = require("../config/supabase");
const approveSellerApplication = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const { applicationId } = req.params;
        if (!applicationId) {
            return res.status(400).json({
                success: false,
                message: "Application ID is required",
            });
        }
        const { data, error } = await supabase_1.supabase.rpc("approve_seller_application", {
            p_application_id: applicationId,
            p_admin_id: req.userId,
        });
        if (error) {
            console.error("Seller approval error:", error);
            if (error.message.includes("Only an admin")) {
                return res.status(403).json({
                    success: false,
                    message: "Only an admin can approve seller applications",
                });
            }
            if (error.message.includes("not found")) {
                return res.status(404).json({
                    success: false,
                    message: "Seller application not found",
                });
            }
            if (error.message.includes("Only pending")) {
                return res.status(409).json({
                    success: false,
                    message: "Only pending applications can be approved",
                });
            }
            return res.status(500).json({
                success: false,
                message: "Unable to approve seller application",
            });
        }
        return res.status(200).json({
            success: true,
            message: "Seller application approved successfully",
            application: data,
        });
    }
    catch (error) {
        console.error("Admin approval error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.approveSellerApplication = approveSellerApplication;
const verifyAdmin = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        return res.status(200).json({
            success: true,
            message: "Admin access verified",
        });
    }
    catch (error) {
        console.error("Admin verification error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to verify admin access",
        });
    }
};
exports.verifyAdmin = verifyAdmin;
const getSellerApplications = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const status = req.query.status;
        const allowedStatuses = ["pending", "approved", "rejected"];
        if (status !== undefined &&
            (typeof status !== "string" || !allowedStatuses.includes(status))) {
            return res.status(400).json({
                success: false,
                message: "Invalid application status",
            });
        }
        let query = supabase_1.supabase
            .from("seller_applications")
            .select(`
          id,
          user_id,
          business_name,
          business_description,
          phone,
          address,
          city,
          status,
          reviewed_by,
          reviewed_at,
          created_at
        `, { count: "exact" })
            .order("created_at", { ascending: false })
            .range(0, 49);
        if (status) {
            query = query.eq("status", status);
        }
        const { data, error, count } = await query;
        if (error) {
            console.error("Get seller applications error:", error);
            return res.status(500).json({
                success: false,
                message: "Unable to retrieve seller applications",
            });
        }
        return res.status(200).json({
            success: true,
            applications: data ?? [],
            total: count ?? 0,
        });
    }
    catch (error) {
        console.error("Seller applications error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getSellerApplications = getSellerApplications;
const getAdminUsers = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const allowedRoles = ["admin", "customer", "seller"];
        const roleParam = typeof req.query.role === "string" ? req.query.role : "all";
        if (roleParam !== "all" &&
            !allowedRoles.includes(roleParam)) {
            return res.status(400).json({
                success: false,
                message: "Invalid role filter",
            });
        }
        const pageParam = typeof req.query.page === "string" ? req.query.page : "1";
        const limitParam = typeof req.query.limit === "string" ? req.query.limit : "10";
        const page = Number(pageParam);
        const limit = Number(limitParam);
        if (!Number.isInteger(page) ||
            page < 1 ||
            !Number.isInteger(limit) ||
            limit < 1 ||
            limit > 50) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination values",
            });
        }
        // Sanitize search input.
        const searchParam = typeof req.query.search === "string" ? req.query.search : "";
        const search = searchParam
            .trim()
            .replace(/[,%()*\\]/g, "")
            .slice(0, 100);
        const from = (page - 1) * limit;
        const to = from + limit - 1;
        // Main users query: affected by search, role and pagination.
        let query = supabase_1.supabase
            .from("users")
            .select("id, name, email, role, created_at", {
            count: "exact",
        })
            .order("created_at", { ascending: false })
            .range(from, to);
        if (roleParam !== "all") {
            query = query.eq("role", roleParam);
        }
        if (search) {
            query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%`);
        }
        // Global statistics: independent of search and filters.
        const [usersResult, totalUsersResult, customersResult, sellersResult, adminsResult,] = await Promise.all([
            query,
            supabase_1.supabase.from("users").select("id", { count: "exact", head: true }),
            supabase_1.supabase
                .from("users")
                .select("id", { count: "exact", head: true })
                .eq("role", "customer"),
            supabase_1.supabase
                .from("users")
                .select("id", { count: "exact", head: true })
                .eq("role", "seller"),
            supabase_1.supabase
                .from("users")
                .select("id", { count: "exact", head: true })
                .eq("role", "admin"),
        ]);
        // Handle query errors.
        const errors = [
            usersResult.error,
            totalUsersResult.error,
            customersResult.error,
            sellersResult.error,
            adminsResult.error,
        ].filter(Boolean);
        if (errors.length > 0) {
            console.error("Admin users query error:", errors);
            return res.status(500).json({
                success: false,
                message: "Unable to fetch users",
            });
        }
        const total = usersResult.count ?? 0;
        return res.status(200).json({
            success: true,
            users: usersResult.data ?? [],
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
            // These are always global database counts.
            stats: {
                totalUsers: totalUsersResult.count ?? 0,
                customers: customersResult.count ?? 0,
                sellers: sellersResult.count ?? 0,
                admins: adminsResult.count ?? 0,
            },
        });
    }
    catch (error) {
        console.error("Get admin users error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getAdminUsers = getAdminUsers;
const getAdminBusinesses = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        // Validate pagination.
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 10);
        if (!Number.isInteger(page) ||
            page < 1 ||
            !Number.isInteger(limit) ||
            limit < 1 ||
            limit > 50) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination values",
            });
        }
        // Validate location filter.
        const locationFilter = typeof req.query.location === "string" ? req.query.location : "all";
        if (!["all", "complete", "missing"].includes(locationFilter)) {
            return res.status(400).json({
                success: false,
                message: "Invalid location filter",
            });
        }
        // Sanitize search input.
        const searchParam = typeof req.query.search === "string" ? req.query.search : "";
        const search = searchParam
            .trim()
            .replace(/[,%()*\\]/g, "")
            .slice(0, 100);
        const from = (page - 1) * limit;
        const to = from + limit - 1;
        // Main business query.
        let query = supabase_1.supabase
            .from("businesses")
            .select(`
          id,
          owner_id,
          name,
          description,
          phone,
          address,
          city,
          latitude,
          longitude,
          image_url,
          created_at,
          owner:users!businesses_owner_id_fkey (
            id,
            name,
            email
          )
        `, { count: "exact" })
            .order("created_at", {
            ascending: false,
            nullsFirst: false,
        })
            .order("id", { ascending: true })
            .range(from, to);
        // Search by business name.
        if (search) {
            query = query.ilike("name", `%${search}%`);
        }
        // Location filters.
        if (locationFilter === "complete") {
            query = query.not("latitude", "is", null).not("longitude", "is", null);
        }
        if (locationFilter === "missing") {
            query = query.or("latitude.is.null,longitude.is.null");
        }
        // Global statistics: independent of search and filters.
        const [totalResult, completeLocationResult, missingLocationResult] = await Promise.all([
            supabase_1.supabase
                .from("businesses")
                .select("id", { count: "exact", head: true }),
            supabase_1.supabase
                .from("businesses")
                .select("id", { count: "exact", head: true })
                .not("latitude", "is", null)
                .not("longitude", "is", null),
            supabase_1.supabase
                .from("businesses")
                .select("id", { count: "exact", head: true })
                .or("latitude.is.null,longitude.is.null"),
        ]);
        const [{ data, error, count }] = await Promise.all([query]);
        const errors = [
            totalResult.error,
            completeLocationResult.error,
            missingLocationResult.error,
            error,
        ].filter(Boolean);
        if (errors.length > 0) {
            console.error("Admin businesses query error:", errors);
            return res.status(500).json({
                success: false,
                message: "Unable to fetch businesses",
            });
        }
        const total = count ?? 0;
        return res.status(200).json({
            success: true,
            businesses: data ?? [],
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
            stats: {
                totalBusinesses: totalResult.count ?? 0,
                businessesWithLocation: completeLocationResult.count ?? 0,
                businessesMissingLocation: missingLocationResult.count ?? 0,
            },
        });
    }
    catch (error) {
        console.error("Get admin businesses error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getAdminBusinesses = getAdminBusinesses;
const getAdminProducts = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const allowedStockFilters = [
            "all",
            "in-stock",
            "low-stock",
            "out-of-stock",
        ];
        const stockFilter = typeof req.query.stock === "string" ? req.query.stock : "all";
        if (!allowedStockFilters.includes(stockFilter)) {
            return res.status(400).json({
                success: false,
                message: "Invalid stock filter",
            });
        }
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 10);
        if (!Number.isInteger(page) ||
            page < 1 ||
            !Number.isInteger(limit) ||
            limit < 1 ||
            limit > 50) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination values",
            });
        }
        const searchParam = typeof req.query.search === "string" ? req.query.search : "";
        const search = searchParam
            .trim()
            .replace(/[,%()*\\]/g, "")
            .slice(0, 100);
        const from = (page - 1) * limit;
        const to = from + limit - 1;
        // Product listing with business, owner and inventory details.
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
          business:businesses!products_business_id_fkey (
            id,
            name,
            city,
            owner:users!businesses_owner_id_fkey (
              id,
              name,
              email
            )
          ),
          inventory (
            id,
            stock,
            updated_at
          )
        `, { count: "exact" })
            .order("created_at", {
            ascending: false,
            nullsFirst: false,
        })
            .order("id", { ascending: true })
            .range(from, to);
        if (search) {
            query = query.ilike("name", `%${search}%`);
        }
        // Filter products by inventory stock.
        if (stockFilter === "in-stock") {
            query = query.not("inventory", "is", null).gt("inventory.stock", 5);
        }
        if (stockFilter === "low-stock") {
            query = query
                .not("inventory", "is", null)
                .gte("inventory.stock", 1)
                .lte("inventory.stock", 5);
        }
        if (stockFilter === "out-of-stock") {
            query = query.not("inventory", "is", null).eq("inventory.stock", 0);
        }
        // Global statistics, independent of search and filters.
        const [totalResult, inStockResult, lowStockResult, outOfStockResult] = await Promise.all([
            supabase_1.supabase.from("products").select("id", { count: "exact", head: true }),
            supabase_1.supabase
                .from("products")
                .select("id, inventory!inner(stock)", {
                count: "exact",
                head: true,
            })
                .gt("inventory.stock", 5),
            supabase_1.supabase
                .from("products")
                .select("id, inventory!inner(stock)", {
                count: "exact",
                head: true,
            })
                .gte("inventory.stock", 1)
                .lte("inventory.stock", 5),
            supabase_1.supabase
                .from("products")
                .select("id, inventory!inner(stock)", {
                count: "exact",
                head: true,
            })
                .eq("inventory.stock", 0),
        ]);
        const { data, error, count } = await query;
        const errors = [
            totalResult.error,
            inStockResult.error,
            lowStockResult.error,
            outOfStockResult.error,
            error,
        ].filter(Boolean);
        if (errors.length > 0) {
            console.error("Admin products query error:", errors);
            return res.status(500).json({
                success: false,
                message: "Unable to fetch products",
            });
        }
        const total = count ?? 0;
        return res.status(200).json({
            success: true,
            products: data ?? [],
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
            stats: {
                totalProducts: totalResult.count ?? 0,
                inStock: inStockResult.count ?? 0,
                lowStock: lowStockResult.count ?? 0,
                outOfStock: outOfStockResult.count ?? 0,
            },
        });
    }
    catch (error) {
        console.error("Get admin products error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getAdminProducts = getAdminProducts;
const getAdminOrders = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const allowedStatuses = [
            "pending",
            "confirmed",
            "preparing",
            "ready",
            "completed",
            "cancelled",
        ];
        const statusParam = typeof req.query.status === "string" ? req.query.status : "all";
        if (statusParam !== "all" &&
            !allowedStatuses.includes(statusParam)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status filter",
            });
        }
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 10);
        if (!Number.isInteger(page) ||
            page < 1 ||
            !Number.isInteger(limit) ||
            limit < 1 ||
            limit > 50) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination values",
            });
        }
        const searchParam = typeof req.query.search === "string" ? req.query.search : "";
        const search = searchParam.trim().slice(0, 100);
        const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        const from = (page - 1) * limit;
        const to = from + limit - 1;
        let query = supabase_1.supabase
            .from("orders")
            .select(`
          id,
          customer_id,
          business_id,
          total_amount,
          status,
          delivery_address,
          created_at,
          customer:users!orders_customer_id_fkey (
            id,
            name,
            email
          ),
          business:businesses!orders_business_id_fkey (
            id,
            name,
            city,
            owner:users!businesses_owner_id_fkey (
              id,
              name,
              email
            )
          ),
          order_items (
            id,
            product_id,
            quantity,
            price,
            created_at,
            product:products!order_items_product_id_fkey (
              id,
              name,
              image_url
            )
          )
        `, { count: "exact" })
            .order("created_at", {
            ascending: false,
            nullsFirst: false,
        })
            .order("id", { ascending: true })
            .range(from, to);
        if (statusParam !== "all") {
            query = query.eq("status", statusParam);
        }
        // Search by exact order UUID or delivery address.
        // UUID columns are not searched with ilike.
        if (search) {
            if (uuidPattern.test(search)) {
                query = query.eq("id", search);
            }
            else {
                const safeSearch = search.replace(/[,%()\\]/g, "");
                if (safeSearch) {
                    query = query.ilike("delivery_address", `%${safeSearch}%`);
                }
            }
        }
        // Global status counts, independent of filters and pagination.
        const [totalResult, pendingResult, confirmedResult, preparingResult, readyResult, completedResult, cancelledResult,] = await Promise.all([
            supabase_1.supabase.from("orders").select("id", { count: "exact", head: true }),
            supabase_1.supabase
                .from("orders")
                .select("id", { count: "exact", head: true })
                .eq("status", "pending"),
            supabase_1.supabase
                .from("orders")
                .select("id", { count: "exact", head: true })
                .eq("status", "confirmed"),
            supabase_1.supabase
                .from("orders")
                .select("id", { count: "exact", head: true })
                .eq("status", "preparing"),
            supabase_1.supabase
                .from("orders")
                .select("id", { count: "exact", head: true })
                .eq("status", "ready"),
            supabase_1.supabase
                .from("orders")
                .select("id", { count: "exact", head: true })
                .eq("status", "completed"),
            supabase_1.supabase
                .from("orders")
                .select("id", { count: "exact", head: true })
                .eq("status", "cancelled"),
        ]);
        const { data, error, count } = await query;
        const errors = [
            totalResult.error,
            pendingResult.error,
            confirmedResult.error,
            preparingResult.error,
            readyResult.error,
            completedResult.error,
            cancelledResult.error,
            error,
        ].filter(Boolean);
        if (errors.length > 0) {
            console.error("Admin orders query error:", errors);
            return res.status(500).json({
                success: false,
                message: "Unable to fetch orders",
            });
        }
        const total = count ?? 0;
        return res.status(200).json({
            success: true,
            orders: data ?? [],
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
            stats: {
                totalOrders: totalResult.count ?? 0,
                pending: pendingResult.count ?? 0,
                confirmed: confirmedResult.count ?? 0,
                preparing: preparingResult.count ?? 0,
                ready: readyResult.count ?? 0,
                completed: completedResult.count ?? 0,
                cancelled: cancelledResult.count ?? 0,
            },
        });
    }
    catch (error) {
        console.error("Get admin orders error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getAdminOrders = getAdminOrders;
const getAdminAnalytics = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const { data, error } = await supabase_1.supabase.rpc("get_admin_analytics_v1", {
            p_admin_id: req.userId,
        });
        if (error) {
            console.error("Admin analytics RPC error:", error);
            return res.status(500).json({
                success: false,
                message: "Unable to load marketplace analytics",
            });
        }
        if (!data || typeof data !== "object") {
            return res.status(500).json({
                success: false,
                message: "Invalid analytics response",
            });
        }
        return res.status(200).json({
            success: true,
            analytics: data,
        });
    }
    catch (error) {
        console.error("Get admin analytics error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getAdminAnalytics = getAdminAnalytics;
