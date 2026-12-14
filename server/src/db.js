import mongoose from "mongoose";

let connected = false;

export function isDbConnected() {
  return connected;
}

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log("MongoDB not configured - using an in-memory cache. Data resets when the server restarts.");
    return false;
  }
  await mongoose.connect(uri);
  connected = true;
  console.log("MongoDB connected");
  return true;
}
