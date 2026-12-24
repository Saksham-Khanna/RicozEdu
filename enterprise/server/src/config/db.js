import mongoose from "mongoose";
import dotenv from "dotenv";
import dns from "dns";

dotenv.config();

// Use public DNS resolvers to bypass local SRV lookup / ECONNREFUSED issues with MongoDB Atlas
try {
  dns.setServers(["8.8.8.8", "1.1.1.1", "8.8.4.4"]);
} catch (e) {
  console.warn("Could not set custom DNS servers", e);
}

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/ricozedu";

export async function connectDB() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("[db] Connected to MongoDB successfully");
  } catch (error) {
    console.error("[db] MongoDB connection error:", error.message);
    process.exit(1);
  }
}
