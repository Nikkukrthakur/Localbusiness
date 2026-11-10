"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const testRoute_1 = __importDefault(require("./routes/testRoute"));
const authRoute_1 = __importDefault(require("./routes/authRoute"));
const protectedRoute_1 = __importDefault(require("./routes/protectedRoute"));
const sellerApplicationRoute_1 = __importDefault(require("./routes/sellerApplicationRoute"));
const adminRoute_1 = __importDefault(require("./routes/adminRoute"));
const businessRoute_1 = __importDefault(require("./routes/businessRoute"));
const productRoute_1 = __importDefault(require("./routes/productRoute"));
const inventoryRoute_1 = __importDefault(require("./routes/inventoryRoute"));
const locationRoute_1 = __importDefault(require("./routes/locationRoute"));
const orderRoute_1 = __importDefault(require("./routes/orderRoute"));
const paymentRoute_1 = __importDefault(require("./routes/paymentRoute"));
const paymentWebhookRoute_1 = __importDefault(require("./routes/paymentWebhookRoute"));
const app = (0, express_1.default)();
// app.use(cors());
const allowedOrigins = new Set(["http://localhost:3000"]);
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        // Allow requests without an Origin header, such as Postman.
        if (!origin || allowedOrigins.has(origin)) {
            return callback(null, true);
        }
        return callback(new Error("Origin not allowed by CORS"));
    },
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Idempotency-Key",
        "X-Razorpay-Signature",
        "X-Razorpay-Event-Id",
    ],
}));
app.use("/api/payments", paymentWebhookRoute_1.default);
app.use(express_1.default.json({ limit: "100kb" }));
// app.use("/api/test", testRoute);
if (process.env.NODE_ENV !== "production") {
    app.use("/api/test", testRoute_1.default);
}
app.use("/api/auth", authRoute_1.default);
app.use("/api/protected", protectedRoute_1.default);
app.use("/api/seller-applications", sellerApplicationRoute_1.default);
app.use("/api/admin", adminRoute_1.default);
app.use("/api/business", businessRoute_1.default);
app.use("/api/products", productRoute_1.default);
app.use("/api/inventory", inventoryRoute_1.default);
app.use("/api/location", locationRoute_1.default);
app.use("/api/orders", orderRoute_1.default);
app.use("/api/payments", paymentRoute_1.default);
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "LocalLink API is running",
    });
});
app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }
    if (err instanceof Error && err.message === "Origin not allowed by CORS") {
        return res.status(403).json({
            success: false,
            message: "Origin not allowed",
        });
    }
    if (typeof err === "object" &&
        err !== null &&
        "type" in err &&
        err.type === "entity.too.large") {
        return res.status(413).json({
            success: false,
            message: "Request body too large. Maximum allowed size is 100 KB.",
        });
    }
    console.error("Unhandled server error:", err);
    return res.status(500).json({
        success: false,
        message: "Internal server error",
    });
});
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
