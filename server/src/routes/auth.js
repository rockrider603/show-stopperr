import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { User } from "../models.js";

const router = Router();

// A configured secret keeps sessions valid across restarts. The random
// fallback keeps the demo running without leaking a hardcoded secret.
const FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");
const secret = () => process.env.AUTH_SECRET || FALLBACK_SECRET;
const sign = (user) => jwt.sign({ sub: user._id.toString() }, secret(), { expiresIn: "30d" });
const publicUser = (u) => ({ id: u._id.toString(), username: u.username || u.name || u.email.split("@")[0], email: u.email, createdAt: u.createdAt });
const emailOk = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const usernameOk = (name) => /^[a-z0-9_.-]{3,30}$/i.test(name);
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function requireAuth(req, res, next) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ message: "Sign in required" });
  try {
    const payload = jwt.verify(token, secret());
    req.userId = payload.sub;
    next();
  } catch (err) {
    res.status(401).json({ message: "Your session has expired. Please sign in again." });
  }
}

router.post("/register", async (req, res) => {
  const username = String(req.body?.username || req.body?.name || "").trim().slice(0, 30);
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  if (!username) return res.status(400).json({ message: "Please choose a username." });
  if (!usernameOk(username)) return res.status(400).json({ message: "Username must be 3-30 characters: letters, numbers, dot, dash or underscore." });
  if (!emailOk(email)) return res.status(400).json({ message: "Please enter a valid email address." });
  if (password.length < 8) return res.status(400).json({ message: "Password must be at least 8 characters." });
  if (await User.findOne({ email })) return res.status(409).json({ message: "An account with that email already exists." });
  if (await User.findOne({ username: username.toLowerCase() })) return res.status(409).json({ message: "That username is taken." });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ username: username.toLowerCase(), email, passwordHash });
  res.status(201).json({ token: sign(user), user: publicUser(user) });
});

router.post("/login", async (req, res) => {
  const login = String(req.body?.login || req.body?.email || "").trim();
  const password = String(req.body?.password || "");
  if (!login || !password) return res.status(400).json({ message: "Enter your email or username and password." });

  const lower = login.toLowerCase();
  // Email and username both work; name covers accounts made before usernames.
  const user = await User.findOne({
    $or: [{ email: lower }, { username: lower }, { name: new RegExp(`^${escapeRe(login)}$`, "i") }]
  });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: "Email, username or password is incorrect." });
  }
  res.json({ token: sign(user), user: publicUser(user) });
});

router.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ message: "Account not found." });
  res.json({ user: publicUser(user) });
});

export default router;
