import express from "express";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connectDB } from "./db.js";
import media from "./routes/media.js";
import saved from "./routes/saved.js";
import library from "./routes/library.js";
import books from "./routes/books.js";
import mangabaka from "./routes/mangabaka.js";
import hardcover from "./routes/hardcover.js";
import malRoutes from "./routes/mal.js";
import bookSearch from "./routes/book-search.js";
import auth from "./routes/auth.js";
import sync from "./routes/sync.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
dotenv.config({ path: path.join(ROOT, ".env") });

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "*" }));
app.use(express.json({ limit: "2mb" }));
app.use("/api", rateLimit({ windowMs: 60_000, limit: 300 }));
app.use("/api/auth", auth);
app.use("/api/sync", sync);
app.use("/api/saved", saved);
app.use("/api/mangabaka", mangabaka);
app.use("/api/hardcover", hardcover);
app.use("/api/book-search", bookSearch);
app.use("/api", malRoutes);
app.use("/api/books", books);
app.use("/api", library);
app.use("/api", media);

// Serve only the app files - never .env, server source or design docs.
app.use("/assets", express.static(path.join(ROOT, "assets")));
app.use("/data", express.static(path.join(ROOT, "data")));
app.use("/js", express.static(path.join(ROOT, "js")));
app.get(["/", "/index.html"], (req, res) => res.sendFile(path.join(ROOT, "index.html")));

// Express 5 sends errors from async routes here
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: "Something went wrong. Please try again." });
});

try {
  await connectDB();
} catch (err) {
  console.error("MongoDB connection failed - continuing with the in-memory cache:", err.message);
}
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`AFTERGLOW server running on http://localhost:${port}`));
