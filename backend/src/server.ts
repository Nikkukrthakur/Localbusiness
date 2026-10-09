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

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/test", testRoute);
app.use("/api/auth", authRoute);
app.use("/api/protected", protectedRoute);
app.use("/api/seller-applications", sellerApplicationRoute);
app.use("/api/admin", adminRoute);
app.use("/api/business", businessRoute);
app.use("/api/products", productRoute);
app.use("/api/inventory", inventoryRoute);
app.use("/api/location", locationRoute);

app.get("/", (req, res) => {
  res.json({
    message: "LocalKart API is running",
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});