import "dotenv/config";

import express from "express";
import cors from "cors";
import testRoute from "./routes/testRoute";
import authRoute from "./routes/authRoute";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/test", testRoute);
app.use("/api/auth", authRoute);

app.get("/", (req, res) => {
  res.json({
    message: "LocalKart API is running",
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});