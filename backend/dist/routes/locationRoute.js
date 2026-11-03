"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const distance_1 = require("../utils/distance");
const router = (0, express_1.Router)();
router.get("/distance", (req, res) => {
    const { customerLat, customerLng, shopLat, shopLng } = req.query;
    const values = [customerLat, customerLng, shopLat, shopLng];
    if (values.some((value) => typeof value !== "string" || value.trim() === "")) {
        return res.status(400).json({
            success: false,
            message: "All four coordinates are required",
        });
    }
    const coordinates = values.map(Number);
    if (coordinates.some((value) => !Number.isFinite(value)) ||
        coordinates[0] < -90 ||
        coordinates[0] > 90 ||
        coordinates[2] < -90 ||
        coordinates[2] > 90 ||
        coordinates[1] < -180 ||
        coordinates[1] > 180 ||
        coordinates[3] < -180 ||
        coordinates[3] > 180) {
        return res.status(400).json({
            success: false,
            message: "Invalid coordinates",
        });
    }
    const [customerLatNum, customerLngNum, shopLatNum, shopLngNum] = coordinates;
    const distance = (0, distance_1.calculateDistanceKm)({
        latitude: customerLatNum,
        longitude: customerLngNum,
    }, {
        latitude: shopLatNum,
        longitude: shopLngNum,
    });
    return res.status(200).json({
        success: true,
        distanceKm: distance,
    });
});
exports.default = router;
