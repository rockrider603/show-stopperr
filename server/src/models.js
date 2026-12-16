import mongoose from "mongoose";

const { Schema, model } = mongoose;

// One document per movie, show or book in the stored library
const titleSchema = new Schema({
  key: { type: String, required: true, unique: true },
  tmdbId: Number,
  mediaType: String,
  title: String,
  originalTitle: String,
  overview: String,
  image: String,
  year: Number,
  releaseDate: Date,
  genres: [String],
  sections: [String],
  searchPrefixes: [String],
  popularity: Number,
  rating: Number,
  keywords: [String],
  keywordsFetchedAt: Date,
  manualSections: [String],
  syncedAt: Date
}, { timestamps: true });

titleSchema.index({ sections: 1, year: -1, releaseDate: -1, popularity: -1 });
// MongoDB cannot index two parallel arrays in one compound index, so the
// prefix index is separate from the sections index.
titleSchema.index({ searchPrefixes: 1 });
titleSchema.index({ manualSections: 1 });

// Search and browse results, deleted automatically after 6 hours
const cacheSchema = new Schema({
  key: { type: String, required: true, unique: true },
  payload: Schema.Types.Mixed,
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 6 }
});

// "My List"
const savedSchema = new Schema({
  clientId: { type: String, required: true },
  itemKey: { type: String, required: true },
  title: String,
  image: String,
  section: String
}, { timestamps: true });
savedSchema.index({ clientId: 1, itemKey: 1 }, { unique: true });

// Accounts for the sign-in gate
const userSchema = new Schema({
  username: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
  name: String, // kept for accounts created before usernames existed
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  // Bumped when the password is reset, so older JWTs stop working.
  tokenVersion: { type: Number, default: 0 }
}, { timestamps: true });

// One-time password recovery for a single account. Only hashes are stored:
// the raw OTP and the raw reset token never touch the database.
const passwordResetSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  otpHash: String,
  otpExpiresAt: Date,
  otpAttempts: { type: Number, default: 0 },
  otpSentAt: Date,
  resendCount: { type: Number, default: 0 },
  resetTokenHash: { type: String, index: true },
  resetTokenExpiresAt: Date,
  verifiedAt: Date,
  usedAt: Date
}, { timestamps: true });
passwordResetSchema.index({ userId: 1 });

// Compact MangaBaka catalogue imported from the official dump. The list
// fields are enough for the year-sorted pages; details come from the API.
const mangaBakaSchema = new Schema({
  seriesId: { type: Number, required: true, unique: true },
  type: String,
  title: String,
  year: Number,
  startDate: String,
  image: String,
  genres: [String],
  creators: [String],
  rating: Number
});
mangaBakaSchema.index({ type: 1, year: -1, startDate: -1 });

// Cross-device sync: an append-only log of shelf, memory and settings
// changes per account. Each device keeps a cursor and replays what is new.
const syncChangeSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  rev: { type: Number, required: true },
  section: { type: String, required: true }, // library | memories | prefs
  itemId: { type: String, required: true },
  op: { type: String, required: true },      // set | del | replace
  value: Schema.Types.Mixed,
  at: Number                                // client timestamp, informational
}, { timestamps: true });
syncChangeSchema.index({ userId: 1, rev: 1 }, { unique: true });

// One revision counter per account so changes get a stable order.
const syncCounterSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  rev: { type: Number, default: 0 }
});

export const Title = model("Title", titleSchema);
export const Cache = model("Cache", cacheSchema);
export const Saved = model("Saved", savedSchema);
export const User = model("User", userSchema);
export const PasswordReset = model("PasswordReset", passwordResetSchema);
export const MangaBaka = model("MangaBaka", mangaBakaSchema);
export const SyncChange = model("SyncChange", syncChangeSchema);
export const SyncCounter = model("SyncCounter", syncCounterSchema);
