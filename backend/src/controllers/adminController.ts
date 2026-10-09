import { Response } from "express";
import { supabase } from "../config/supabase";
import { AuthenticatedRequest } from "../middleware/authMiddleware";

export const approveSellerApplication = async (
  req: AuthenticatedRequest,
  res: Response
) => {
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

    const { data, error } = await supabase.rpc(
      "approve_seller_application",
      {
        p_application_id: applicationId,
        p_admin_id: req.userId,
      }
    );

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
  } catch (error) {
    console.error("Admin approval error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};