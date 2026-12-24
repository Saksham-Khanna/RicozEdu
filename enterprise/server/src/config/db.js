import mongoose from "mongoose";
import dotenv from "dotenv";
import dns from "dns";
import { MongoMemoryServer } from "mongodb-memory-server";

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
    console.warn("[db] MongoDB connection error with MONGO_URI:", error.message);
    if (process.env.NODE_ENV !== "production") {
      console.log("[db] Falling back to MongoMemoryServer for development...");
      try {
        const mongoServer = await MongoMemoryServer.create();
        const uri = mongoServer.getUri();
        await mongoose.connect(uri);
        console.log("[db] Connected to MongoMemoryServer successfully at", uri);
        return;
      } catch (memError) {
        console.error("[db] MongoMemoryServer fallback failed:", memError);
      }
    }
    process.exit(1);
  }
}
