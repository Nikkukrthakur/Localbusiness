"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = void 0;
const supabase_1 = require("../config/supabase");
const requireRole = (...allowedRoles) => {
    return async (req, res, next) => {
        try {
            if (!req.userId) {
                return res.status(401).json({
                    success: false,
                    message: "Authentication required",
                });
            }
            const { data: user, error } = await supabase_1.supabase
                .from("users")
                .select("role")
                .eq("id", req.userId)
                .single();
            if (error || !user) {
                return res.status(403).json({
                    success: false,
                    message: "User profile not found",
                });
            }
            if (!allowedRoles.includes(user.role)) {
                return res.status(403).json({
                    success: false,
                    message: "You do not have permission to access this resource",
                });
            }
            next();
        }
        catch (error) {
            console.error("Role authorization error:", error);
            return res.status(500).json({
                success: false,
                message: "Authorization service error",
            });
        }
    };
};
exports.requireRole = requireRole;
