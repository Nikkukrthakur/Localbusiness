import { Router } from "express";
import { supabase } from "../config/supabase";

const router = Router();

router.get("/supabase", async (req, res) => {
  try {
    const { error } = await supabase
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
  } catch (error) {
    console.error("Server error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

export default router;