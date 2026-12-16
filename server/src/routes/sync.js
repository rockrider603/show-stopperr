import { Router } from "express";
import { SyncChange, SyncCounter } from "../models.js";
import { isDbConnected } from "../db.js";
import { requireAuth } from "./auth.js";

const router = Router();

// Every account syncs only its own data.
router.use(requireAuth);

const SECTIONS = new Set(["library", "memories", "prefs"]);
const OPS = new Set(["set", "del", "replace"]);
const PAGE = 1000;
const MAX_OPS = 500;

// Only known sections/ops are stored, so a client cannot write arbitrary data.
function cleanOps(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_OPS).map((op) => {
    const section = String(op?.section || "");
    const kind = String(op?.op || "");
    const itemId = String(op?.itemId || "").slice(0, 200);
    if (!SECTIONS.has(section) || !OPS.has(kind) || !itemId) return null;
    const entry = { section, op: kind, itemId, at: Number(op?.at) || Date.now() };
    if (kind !== "del") entry.value = op?.value ?? null;
    return entry;
  }).filter(Boolean);
}

async function allocate(userId, count) {
  if (!count) return [];
  let doc;
  try {
    doc = await SyncCounter.findOneAndUpdate(
      { userId },
      { $inc: { rev: count } },
      { upsert: true, returnDocument: "after" }
    );
  } catch (err) {
    // Two first-time pushes can race on the upsert; the loser retries.
    if (err?.code !== 11000) throw err;
    doc = await SyncCounter.findOneAndUpdate(
      { userId },
      { $inc: { rev: count } },
      { returnDocument: "after" }
    );
  }
  const end = doc.rev;
  return Array.from({ length: count }, (_, i) => end - count + 1 + i);
}

async function readChanges(userId, since) {
  return SyncChange.find({ userId, rev: { $gt: since } }).sort("rev").limit(PAGE).lean();
}

const publicChange = ({ section, itemId, op, value, at, rev }) => ({ section, itemId, op, value, at, rev });

async function answer(userId, since, changes) {
  const last = changes.length ? changes[changes.length - 1].rev : since;
  return { rev: last, more: changes.length === PAGE, changes: changes.map(publicChange) };
}

// POST /api/sync - push this device's changes, then read everyone else's.
router.post("/", async (req, res) => {
  if (!isDbConnected()) return res.status(503).json({ message: "Cloud sync needs MongoDB." });

  const ops = cleanOps(req.body?.ops);
  if (ops.length) {
    const revs = await allocate(req.userId, ops.length);
    await SyncChange.insertMany(ops.map((op, i) => ({ ...op, userId: req.userId, rev: revs[i] })));
  }

  const counter = await SyncCounter.findOne({ userId: req.userId }).lean();
  const latest = counter?.rev || 0;
  let since = Math.max(0, Number(req.body?.since) || 0);
  // A cursor past the log means the log was reset: replay from the start.
  if (since > latest) since = 0;

  res.json(await answer(req.userId, since, await readChanges(req.userId, since)));
});

// GET /api/sync?since=rev - pull-only, used by the periodic check.
router.get("/", async (req, res) => {
  if (!isDbConnected()) return res.status(503).json({ message: "Cloud sync needs MongoDB." });
  const counter = await SyncCounter.findOne({ userId: req.userId }).lean();
  const latest = counter?.rev || 0;
  let since = Math.max(0, Number(req.query.since) || 0);
  if (since > latest) since = 0;
  res.json(await answer(req.userId, since, await readChanges(req.userId, since)));
});

export default router;
