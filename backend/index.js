import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import uploadRoute from "./routes/upload.js";
import authRoute from "./routes/auth.js";

dotenv.config();

const app = express();

// middleware
app.use(cors());
app.use(express.json());

// 🔥 static folder for audio playback
app.use("/uploads", express.static("uploads"));

// routes
app.use("/api", uploadRoute);
app.use("/api/auth", authRoute);

// DB connect
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.log("❌ DB Error:", err));

// server
app.listen(5000, () => {
  console.log("🚀 Server running on port 5000");
});