"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const supabase_1 = require("../config/supabase");
const router = (0, express_1.Router)();
router.get("/supabase", async (req, res) => {
    try {
        const { error } = await supabase_1.supabase
            .from("businesses")
            .select("id")
            .limit(1);
        if (error) {
            console.error("Supabase error:", error);
            return res.status(500).json({
                success: false,
                message: "Supabase connection failed",
            });
        }
        return res.status(200).json({
            success: true,
            message: "Supabase connection successful",
        });
    }
    catch (error) {
        console.error("Server error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
});
exports.default = router;
