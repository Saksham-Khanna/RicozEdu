import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { beforeAll, afterAll, beforeEach, vi } from "vitest";

console.log("[TEST SETUP] Loaded setup.js");

// ABSOLUTE PRODUCTION SAFETY CHECK
if (process.env.NODE_ENV === "production") {
  console.error("FATAL ERROR: Attempted to run test suite in production environment! Aborting immediately.");
  process.exit(1);
}

if (process.env.MONGO_URI && (process.env.MONGO_URI.includes("cluster0") || process.env.MONGO_URI.includes("mongodb+srv://") || process.env.MONGO_URI.includes("mongodb.net"))) {
  console.warn("WARNING: Production MongoDB URI detected in environment during tests. Overriding to use isolated MongoDB Memory Server.");
  delete process.env.MONGO_URI;
  delete process.env.MONGODB_URI;
  delete process.env.DB_URI;
}

let mongoServer;

beforeAll(async () => {
  console.log("[TEST SETUP] beforeAll starting...");
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  console.log("[TEST SETUP] MongoMemoryServer URI:", uri);

  if (!uri.includes("127.0.0.1") && !uri.includes("localhost")) {
    console.error("FATAL ERROR: Invalid test database URI detected. Aborting.");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("[TEST SETUP] Mongoose connected successfully");
});

afterAll(async () => {
  console.log("[TEST SETUP] afterAll starting...");
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  }
  if (mongoServer) {
    await mongoServer.stop();
  }
  console.log("[TEST SETUP] afterAll finished.");
});

beforeEach(async () => {
  console.log("[TEST SETUP] beforeEach starting...");
  if (process.env.NODE_ENV === "production") {
    process.exit(1);
  }
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
  console.log("[TEST SETUP] beforeEach finished.");
});

// Mock Nodemailer to prevent real email dispatches
vi.mock("nodemailer", () => ({
  default: {
    createTransport: vi.fn(() => ({
      sendMail: vi.fn(async () => ({ messageId: "mock-message-id" })),
    })),
  },
}));

vi.mock("../src/services/email.service.js", () => ({
  sendPasswordResetEmail: vi.fn(async () => true),
}));
