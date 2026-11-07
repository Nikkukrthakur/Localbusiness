"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSellerDashboardStats = exports.updateMyBusiness = exports.getMyBusiness = void 0;
const supabase_1 = require("../config/supabase");
const getMyBusiness = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const { data: business, error } = await supabase_1.supabase
            .from("businesses")
            .select("id, owner_id, name, description, phone, address, city, latitude, longitude, image_url, created_at")
            .eq("owner_id", req.userId)
            .maybeSingle();
        if (error) {
            console.error("Get business error:", error);
            return res.status(500).json({
                success: false,
                message: "Unable to retrieve business",
            });
        }
        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }
        return res.status(200).json({
            success: true,
            business,
        });
    }
    catch (error) {
        console.error("Get my business error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getMyBusiness = getMyBusiness;
// ***** update function (update own bussiness)
const updateMyBusiness = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const { name, description, phone, address, city, latitude, longitude, imageUrl, } = req.body;
        const allowedFields = new Set([
            "name",
            "description",
            "phone",
            "address",
            "city",
            "latitude",
            "longitude",
            "imageUrl",
        ]);
        const unexpectedFields = Object.keys(req.body ?? {}).filter((field) => !allowedFields.has(field));
        if (unexpectedFields.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Request contains unsupported fields",
                fields: unexpectedFields,
            });
        }
        // At least one field must be provided
        if (name === undefined &&
            description === undefined &&
            phone === undefined &&
            address === undefined &&
            city === undefined &&
            latitude === undefined &&
            longitude === undefined &&
            imageUrl === undefined) {
            return res.status(400).json({
                success: false,
                message: "At least one field is required to update",
            });
        }
        // Validate string fields when provided
        if (name !== undefined && (typeof name !== "string" || !name.trim())) {
            return res.status(400).json({
                success: false,
                message: "Business name must be a non-empty string",
            });
        }
        if (description !== undefined && typeof description !== "string") {
            return res.status(400).json({
                success: false,
                message: "Description must be a string",
            });
        }
        if (phone !== undefined && typeof phone !== "string") {
            return res.status(400).json({
                success: false,
                message: "Phone must be a string",
            });
        }
        if (address !== undefined && typeof address !== "string") {
            return res.status(400).json({
                success: false,
                message: "Address must be a string",
            });
        }
        if (city !== undefined && typeof city !== "string") {
            return res.status(400).json({
                success: false,
                message: "City must be a string",
            });
        }
        if (imageUrl !== undefined && imageUrl !== null) {
            if (typeof imageUrl !== "string" ||
                imageUrl.trim().length === 0 ||
                imageUrl.trim().length > 2048) {
                return res.status(400).json({
                    success: false,
                    message: "Image URL must be a non-empty string of at most 2048 characters",
                });
            }
            try {
                const parsedUrl = new URL(imageUrl.trim());
                if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
                    return res.status(400).json({
                        success: false,
                        message: "Image URL must use HTTP or HTTPS",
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
        // Validate coordinates if provided
        // Validate coordinates if provided
        if (latitude !== undefined) {
            if (typeof latitude !== "number" ||
                !Number.isFinite(latitude) ||
                latitude < -90 ||
                latitude > 90) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid latitude",
                });
            }
        }
        if (longitude !== undefined) {
            if (typeof longitude !== "number" ||
                !Number.isFinite(longitude) ||
                longitude < -180 ||
                longitude > 180) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid longitude",
                });
            }
        }
        // Coordinates must be provided together
        if ((latitude !== undefined && longitude === undefined) ||
            (latitude === undefined && longitude !== undefined)) {
            return res.status(400).json({
                success: false,
                message: "Latitude and longitude must be provided together",
            });
        }
        const updateData = {};
        if (name !== undefined)
            updateData.name = name.trim();
        if (description !== undefined)
            updateData.description = description.trim() || null;
        if (phone !== undefined)
            updateData.phone = phone.trim() || null;
        if (address !== undefined)
            updateData.address = address.trim() || null;
        if (city !== undefined)
            updateData.city = city.trim() || null;
        if (latitude !== undefined)
            updateData.latitude = latitude;
        if (longitude !== undefined)
            updateData.longitude = longitude;
        if (imageUrl !== undefined)
            updateData.image_url = imageUrl || null;
        const { data: business, error } = await supabase_1.supabase
            .from("businesses")
            .update(updateData)
            .eq("owner_id", req.userId)
            .select("id, owner_id, name, description, phone, address, city, latitude, longitude, image_url, created_at")
            .maybeSingle();
        if (error) {
            console.error("Update business error:", error);
            return res.status(500).json({
                success: false,
                message: "Unable to update business",
            });
        }
        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found",
            });
        }
        return res.status(200).json({
            success: true,
            message: "Business updated successfully",
            business,
        });
    }
    catch (error) {
        console.error("Update my business error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.updateMyBusiness = updateMyBusiness;
// Get dynamic dashboard statistics for the authenticated seller
const getSellerDashboardStats = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        // The seller ID comes from verified authentication middleware.
        const { data, error } = await supabase_1.supabase.rpc("get_seller_dashboard_stats_v1", {
            p_owner_id: req.userId,
        });
        if (error) {
            console.error("Seller dashboard stats error:", error);
            return res.status(500).json({
                success: false,
                message: "Unable to retrieve dashboard statistics",
            });
        }
        // PostgreSQL table-returning functions return an array of rows.
        const stats = Array.isArray(data) ? data[0] : data;
        if (!stats) {
            return res.status(500).json({
                success: false,
                message: "Dashboard statistics are unavailable",
            });
        }
        return res.status(200).json({
            success: true,
            stats: {
                totalOrders: Number(stats.total_orders ?? 0),
                totalProducts: Number(stats.total_products ?? 0),
                totalRevenue: Number(stats.total_revenue ?? 0),
                pendingOrders: Number(stats.pending_orders ?? 0),
            },
        });
    }
    catch (error) {
        console.error("Get seller dashboard stats error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.getSellerDashboardStats = getSellerDashboardStats;
