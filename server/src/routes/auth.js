import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { rateLimit } from "express-rate-limit";
import { User, PasswordReset } from "../models.js";
import { isDbConnected } from "../db.js";
import { sendResetEmail } from "../services/mail.js";

const router = Router();

// A configured secret keeps sessions valid across restarts. The random
// fallback keeps the demo running without leaking a hardcoded secret.
const FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");
const secret = () => process.env.AUTH_SECRET || FALLBACK_SECRET;
const sign = (user) => jwt.sign({ sub: user._id.toString(), ver: user.tokenVersion || 0 }, secret(), { expiresIn: "30d" });
const publicUser = (u) => ({ id: u._id.toString(), username: u.username || u.name || u.email.split("@")[0], email: u.email, createdAt: u.createdAt });
const emailOk = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const usernameOk = (name) => /^[a-z0-9_.-]{3,30}$/i.test(name);
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Password recovery limits. Expiry is always checked by hand, never left to
// MongoDB's TTL cleanup.
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_RESEND_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_RESENDS = 5;
const RESET_TTL_MS = 10 * 60 * 1000;
const GENERIC_SENT = { message: "If that email is registered, a 6-digit code is on its way." };

const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many attempts. Try again in a few minutes." }
});

const sha256 = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");
const sixDigits = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
const expired = (date) => !date || new Date(date).getTime() < Date.now();

// The raw OTP is returned once so it can be emailed; only its bcrypt hash is stored.
async function refreshOtp(doc) {
  const otp = sixDigits();
  doc.otpHash = await bcrypt.hash(otp, 10);
  doc.otpExpiresAt = new Date(Date.now() + OTP_TTL_MS);
  doc.otpAttempts = 0;
  doc.otpSentAt = new Date();
  doc.resendCount = (doc.resendCount || 0) + 1;
  doc.resetTokenHash = undefined;
  doc.resetTokenExpiresAt = undefined;
  doc.verifiedAt = undefined;
  await doc.save();
  return { otp };
}

export async function requireAuth(req, res, next) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ message: "Sign in required" });
  try {
    const payload = jwt.verify(token, secret());
    // A password reset bumps tokenVersion, which retires every older token.
    if (isDbConnected()) {
      const user = await User.findById(payload.sub).select("tokenVersion");
      if (user && Number(payload.ver || 0) !== Number(user.tokenVersion || 0)) {
        return res.status(401).json({ message: "Your session has expired. Please sign in again." });
      }
    }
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

/* ---------------------------------------------------------
   Password recovery: email -> 6-digit OTP -> reset token
   --------------------------------------------------------- */

router.post("/forgot-password", recoveryLimiter, async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!emailOk(email)) return res.status(400).json({ message: "Enter a valid email address." });

  const user = await User.findOne({ email });
  if (user) {
    const doc = await PasswordReset.findOne({ userId: user._id, usedAt: null }).sort({ createdAt: -1 })
      || new PasswordReset({ userId: user._id });
    const cooling = doc.otpSentAt && Date.now() - new Date(doc.otpSentAt).getTime() < OTP_RESEND_MS;
    if (!cooling && (doc.resendCount || 0) < OTP_MAX_RESENDS) {
      const { otp } = await refreshOtp(doc);
      // A delivery failure is reported to the server log only, never to the
      // client: the response must not reveal whether the email exists.
      sendResetEmail({ to: user.email, otp }).catch((err) => console.error("Reset email could not be sent:", err.message));
    }
  }
  res.json(GENERIC_SENT);
});

router.post("/resend-reset-otp", recoveryLimiter, async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!emailOk(email)) return res.status(400).json({ message: "Enter a valid email address." });

  const generic = { ...GENERIC_SENT, retryAfter: 60 };
  const user = await User.findOne({ email });
  if (!user) return res.json(generic);
  const doc = await PasswordReset.findOne({ userId: user._id, usedAt: null }).sort({ createdAt: -1 });
  if (!doc || !doc.otpHash) return res.json(generic);

  const wait = Math.ceil((OTP_RESEND_MS - (Date.now() - new Date(doc.otpSentAt).getTime())) / 1000);
  if (wait > 0) return res.json({ ...generic, retryAfter: wait });
  if ((doc.resendCount || 0) >= OTP_MAX_RESENDS) return res.json({ ...generic, retryAfter: 300 });

  const { otp } = await refreshOtp(doc);
  sendResetEmail({ to: user.email, otp }).catch((err) => console.error("Reset email could not be sent:", err.message));
  res.json(generic);
});

router.post("/verify-reset-otp", recoveryLimiter, async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const otp = String(req.body?.otp || "").replace(/\D/g, "");
  if (!emailOk(email)) return res.status(400).json({ message: "Enter a valid email address." });
  if (!/^\d{6}$/.test(otp)) return res.status(400).json({ message: "Enter the 6-digit code." });

  const fail = () => res.status(400).json({ message: "That code is wrong or has expired. Ask for a new one." });
  const tooMany = () => res.status(429).json({ message: "Too many tries. Ask for a new code." });

  const user = await User.findOne({ email });
  if (!user) return fail();
  const doc = await PasswordReset.findOne({ userId: user._id, usedAt: null }).sort({ createdAt: -1 });
  if (!doc || !doc.otpHash || doc.resetTokenHash) return fail();
  if (expired(doc.otpExpiresAt)) {
    await PasswordReset.deleteOne({ _id: doc._id });
    return fail();
  }
  if ((doc.otpAttempts || 0) >= OTP_MAX_ATTEMPTS) {
    await PasswordReset.deleteOne({ _id: doc._id });
    return tooMany();
  }
  const ok = await bcrypt.compare(otp, doc.otpHash);
  if (!ok) {
    doc.otpAttempts = (doc.otpAttempts || 0) + 1;
    if (doc.otpAttempts >= OTP_MAX_ATTEMPTS) {
      await PasswordReset.deleteOne({ _id: doc._id });
      return tooMany();
    }
    await doc.save();
    return fail();
  }

  // Short-lived, single-use authorization for the reset step.
  const resetToken = crypto.randomBytes(32).toString("hex");
  doc.otpHash = undefined;
  doc.otpExpiresAt = undefined;
  doc.verifiedAt = new Date();
  doc.resetTokenHash = sha256(resetToken);
  doc.resetTokenExpiresAt = new Date(Date.now() + RESET_TTL_MS);
  await doc.save();
  res.json({ message: "Code verified. Choose a new password.", resetToken });
});

router.post("/reset-password", recoveryLimiter, async (req, res) => {
  const resetToken = String(req.body?.resetToken || "").trim();
  const password = String(req.body?.password || "");
  if (!resetToken) return res.status(400).json({ message: "This reset has expired. Start again." });
  if (password.length < 8) return res.status(400).json({ message: "Use at least 8 characters." });

  const doc = await PasswordReset.findOne({ resetTokenHash: sha256(resetToken), usedAt: null });
  if (!doc || expired(doc.resetTokenExpiresAt)) {
    if (doc) await PasswordReset.deleteOne({ _id: doc._id });
    return res.status(400).json({ message: "This reset has expired. Start again." });
  }
  const user = await User.findById(doc.userId);
  if (!user) return res.status(400).json({ message: "This reset has expired. Start again." });

  user.passwordHash = await bcrypt.hash(password, 10);
  // Retire every JWT issued before this reset.
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  doc.usedAt = new Date();
  await doc.save();
  await PasswordReset.deleteMany({ userId: user._id });
  res.json({ message: "Password updated. Sign in with the new one." });
});

export default router;
