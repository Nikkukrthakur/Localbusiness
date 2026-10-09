import { Response } from "express";
import { supabase } from "../config/supabase";
import { AuthenticatedRequest } from "../middleware/authMiddleware";

export const getMyBusiness = async (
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

    const { data: business, error } = await supabase
      .from("businesses")
      .select(
        "id, owner_id, name, description, phone, address, city, latitude, longitude, image_url, created_at"
      )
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
  } catch (error) {
    console.error("Get my business error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ***** update function (update own bussiness)
export const updateMyBusiness = async (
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

    const {
      name,
      description,
      phone,
      address,
      city,
      latitude,
      longitude,
      imageUrl,
    } = req.body;

    // At least one field must be provided
    if (
      name === undefined &&
      description === undefined &&
      phone === undefined &&
      address === undefined &&
      city === undefined &&
      latitude === undefined &&
      longitude === undefined &&
      imageUrl === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "At least one field is required to update",
      });
    }

    // Validate string fields when provided
    if (
      name !== undefined &&
      (typeof name !== "string" || !name.trim())
    ) {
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

    // Validate coordinates if provided
    if (
      latitude !== undefined &&
      (typeof latitude !== "number" || latitude < -90 || latitude > 90)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid latitude",
      });
    }

    if (
      longitude !== undefined &&
      (typeof longitude !== "number" ||
        longitude < -180 ||
        longitude > 180)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid longitude",
      });
    }

    const updateData: Record<string, unknown> = {};

    if (name !== undefined) updateData.name = name.trim();
    if (description !== undefined)
      updateData.description = description.trim() || null;
    if (phone !== undefined) updateData.phone = phone.trim() || null;
    if (address !== undefined) updateData.address = address.trim() || null;
    if (city !== undefined) updateData.city = city.trim() || null;
    if (latitude !== undefined) updateData.latitude = latitude;
    if (longitude !== undefined) updateData.longitude = longitude;
    if (imageUrl !== undefined) updateData.image_url = imageUrl || null;

    const { data: business, error } = await supabase
      .from("businesses")
      .update(updateData)
      .eq("owner_id", req.userId)
      .select(
        "id, owner_id, name, description, phone, address, city, latitude, longitude, image_url, created_at"
      )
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
  } catch (error) {
    console.error("Update my business error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};