"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSellerApplication = void 0;
const supabase_1 = require("../config/supabase");
const createSellerApplication = async (req, res) => {
    try {
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }
        const { businessName, businessDescription, phone, address, city, } = req.body;
        if (!businessName || !businessName.trim()) {
            return res.status(400).json({
                success: false,
                message: "Business name is required",
            });
        }
        // Prevent multiple pending applications
        const { data: existingApplication, error: existingError } = await supabase_1.supabase
            .from("seller_applications")
            .select("id, status")
            .eq("user_id", req.userId)
            .eq("status", "pending")
            .maybeSingle();
        if (existingError) {
            console.error("Application check error:", existingError);
            return res.status(500).json({
                success: false,
                message: "Unable to check existing application",
            });
        }
        if (existingApplication) {
            return res.status(409).json({
                success: false,
                message: "You already have a pending seller application",
            });
        }
        const { data, error } = await supabase_1.supabase
            .from("seller_applications")
            .insert({
            user_id: req.userId,
            business_name: businessName.trim(),
            business_description: businessDescription?.trim() || null,
            phone: phone?.trim() || null,
            address: address?.trim() || null,
            city: city?.trim() || null,
        })
            .select()
            .single();
        if (error) {
            console.error("Seller application error:", error);
            return res.status(500).json({
                success: false,
                message: "Unable to submit seller application",
            });
        }
        return res.status(201).json({
            success: true,
            message: "Seller application submitted successfully",
            application: data,
        });
    }
    catch (error) {
        console.error("Create seller application error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
exports.createSellerApplication = createSellerApplication;
