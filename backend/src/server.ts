import "dotenv/config";

import express from "express";
import cors from "cors";
import testRoute from "./routes/testRoute";
import authRoute from "./routes/authRoute";
import protectedRoute from "./routes/protectedRoute";
import sellerApplicationRoute from "./routes/sellerApplicationRoute";
import adminRoute from "./routes/adminRoute";
import businessRoute from "./routes/businessRoute";
import productRoute from "./routes/productRoute";
import inventoryRoute from "./routes/inventoryRoute";
import locationRoute from "./routes/locationRoute";
import orderRoutes from "./routes/orderRoute";
import paymentRoute from "./routes/paymentRoute";
import paymentWebhookRoute from "./routes/paymentWebhookRoute";

const app = express();

// app.use(cors());

const allowedOrigins = new Set(["http://localhost:3000"]);

app.use(
  cors({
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
  }),
);

app.use("/api/payments", paymentWebhookRoute);

app.use(express.json({ limit: "100kb" }));

// app.use("/api/test", testRoute);
if (process.env.NODE_ENV !== "production") {
  app.use("/api/test", testRoute);
}
app.use("/api/auth", authRoute);
app.use("/api/protected", protectedRoute);
app.use("/api/seller-applications", sellerApplicationRoute);
app.use("/api/admin", adminRoute);
app.use("/api/business", businessRoute);
app.use("/api/products", productRoute);
app.use("/api/inventory", inventoryRoute);
app.use("/api/location", locationRoute);
app.use("/api/orders", orderRoutes);

app.use("/api/payments", paymentRoute);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "LocalLink API is running",
  });
});

app.use(
  (
    err: unknown,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    if (res.headersSent) {
      return next(err);
    }

    if (err instanceof Error && err.message === "Origin not allowed by CORS") {
      return res.status(403).json({
        success: false,
        message: "Origin not allowed",
      });
    }

    if (
      typeof err === "object" &&
      err !== null &&
      "type" in err &&
      err.type === "entity.too.large"
    ) {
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
  },
);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
