import { Router } from "express";
import { Saved } from "../models.js";
import { isDbConnected } from "../db.js";
import { requireAuth } from "./auth.js";

const router = Router();

// Fallback store when MongoDB is not configured. It lives only as long as the server process.
const memorySaved = new Map();

router.use(requireAuth);
router.use((req, res, next) => {
  req.clientId = req.userId;
  next();
});

router.get("/", async (req, res) => {
  if (isDbConnected()) {
    return res.json(await Saved.find({ clientId: req.clientId }).sort("-createdAt").lean());
  }
  res.json([...memorySaved.values()]
    .filter((x) => x.clientId === req.clientId)
    .sort((a, b) => b.createdAt - a.createdAt));
});

router.post("/", async (req, res) => {
  const { itemKey, title, image, section } = req.body || {};
  if (!itemKey) return res.status(400).json({ message: "itemKey is required" });

  if (isDbConnected()) {
    const doc = await Saved.findOneAndUpdate(
      { clientId: req.clientId, itemKey: String(itemKey) },
      { title: String(title || ""), image: String(image || ""), section: String(section || "") },
      { upsert: true, returnDocument: "after" }
    );
    return res.status(201).json(doc);
  }

  const id = `${req.clientId}:${itemKey}`;
  const existing = memorySaved.get(id);
  const doc = {
    clientId: req.clientId,
    itemKey: String(itemKey),
    title: String(title || ""),
    image: String(image || ""),
    section: String(section || ""),
    createdAt: existing ? existing.createdAt : Date.now()
  };
  memorySaved.set(id, doc);
  res.status(201).json(doc);
});

router.delete("/:itemKey", async (req, res) => {
  if (isDbConnected()) {
    await Saved.deleteOne({ clientId: req.clientId, itemKey: req.params.itemKey });
  } else {
    memorySaved.delete(`${req.clientId}:${req.params.itemKey}`);
  }
  res.status(204).end();
});

export default router;
