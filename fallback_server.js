// fallback_server.js (VedAsk Final: AI + Auth + Gemini)

// ------------------ Load ENV ------------------
import dotenv from "dotenv";
dotenv.config();

// ------------------ Imports ------------------
import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import { Low } from "lowdb";
import { JSONFile } from "lowdb/node";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenerativeAI } from "@google/generative-ai";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// ------------------ DB Setup ------------------
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(__dirname, "db.json");
const adapter = new JSONFile(file);

const db = new Low(adapter, { users: [], chats: [] });

async function initDB() {
  await db.read();
  if (!db.data) {
    db.data = { users: [], chats: [] };
    await db.write();
  }
}
initDB().then(() => console.log("✅ DB initialized"));

// ------------------ Express Setup ------------------
const app = express();
app.use(cors());
app.use(bodyParser.json());

// ------------------ Gemini Setup ------------------
console.log("Gemini Key loaded?", !!process.env.GEMINI_API_KEY);
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

// ------------------ Auth Middleware ------------------
function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: "Missing token" });

  const token = header.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "vedask-secret");
    req.userId = decoded.userId;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }
}

// ------------------ Routes ------------------

// Register user
app.post("/api/auth/register", async (req, res) => {
  try {
    await db.read();
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ error: "Name, email, password required" });

    const exists = db.data.users.find((u) => u.email === email);
    if (exists) return res.status(400).json({ error: "User already exists" });

    const id = Date.now().toString();
    const hashed = await bcrypt.hash(password, 10);

    const user = {
      _id: id,
      name,
      email,
      passwordHash: hashed,
      dob: "",
      tob: "",
      place: "",
      createdAt: new Date().toISOString(),
    };

    db.data.users.push(user);
    await db.write();

    // Generate token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || "vedask-secret",
      { expiresIn: "2h" }
    );

    console.log("✅ User registered:", user);
    res.json({ token, user });
  } catch (err) {
    console.error("❌ Register error:", err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
});

// Login
app.post("/api/auth/login", async (req, res) => {
  try {
    await db.read();
    const { email, password } = req.body;
    const user = db.data.users.find((u) => u.email === email);
    if (!user) return res.status(404).json({ error: "User not found" });

    const match = await bcrypt.compare(password, user.passwordHash || "");
    if (!match) return res.status(401).json({ error: "Invalid password" });

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || "vedask-secret",
      { expiresIn: "2h" }
    );

    res.json({ token, user });
  } catch (err) {
    console.error("❌ Login error:", err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
});

// Update profile
app.post("/api/user/profile", auth, async (req, res) => {
  try {
    await db.read();
    const { name, dob, tob, place } = req.body;
    const user = db.data.users.find((u) => u._id === req.userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    user.name = name || user.name;
    user.dob = dob || user.dob;
    user.tob = tob || user.tob;
    user.place = place || user.place;

    await db.write();
    res.json({ user });
  } catch (err) {
    console.error("❌ Profile update error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Get user
app.get("/api/user/me", auth, async (req, res) => {
  try {
    await db.read();
    const user = db.data.users.find((u) => u._id === req.userId);
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ user });
  } catch (err) {
    console.error("❌ Get user error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ------------------ My Kundli (AI) ------------------
app.get("/api/kundli/generate", auth, async (req, res) => {
  try {
    await db.read();
    const user = db.data.users.find((u) => u._id === req.userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    const prompt = `
    You are VedAsk, an expert Vedic astrologer.
    Generate a Kundli (birth chart) summary for:
    - Name: ${user.name}
    - Date of Birth: ${user.dob || "unknown"}
    - Time of Birth: ${user.tob || "unknown"}
    - Place of Birth: ${user.place || "unknown"}

    Give:
    1. Planetary positions.
    2. Rashi and Nakshatra insights.
    3. Life summary (strengths, challenges, spiritual guidance).
    `;

    const result = await model.generateContent(prompt);
    const reply = result.response.text();

    res.json({ kundli: reply, mode: "ai" });
  } catch (err) {
    console.error("❌ Kundli API error:", err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
});

// ------------------ Daily Horoscope (AI) ------------------
app.get("/api/kundli/daily", auth, async (req, res) => {
  try {
    await db.read();
    const user = db.data.users.find((u) => u._id === req.userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    const prompt = `
    You are VedAsk, a Vedic astrologer.
    Give a daily horoscope for ${user.name}.
    Include Career, Finance, Love & a short spiritual advice.
    `;

    const result = await model.generateContent(prompt);
    const reply = result.response.text();

    res.json({
      date: new Date().toISOString().slice(0, 10),
      horoscope: reply,
      mode: "ai"
    });
  } catch (err) {
    console.error("❌ Horoscope API error:", err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
});

// ------------------ Chat (AI) ------------------
app.post("/api/chat", auth, async (req, res) => {
  try {
    await db.read();
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: "Message required" });

    const prompt = `
    You are VedAsk, an expert Vedic astrologer. 
    Give clear, practical astrology-based advice with a spiritual touch.
    User's question: ${message}
    `;

    const result = await model.generateContent(prompt);
    const reply = result.response.text();

    if (!db.data.chats) db.data.chats = [];
    db.data.chats.push({ id: Date.now().toString(), userId: req.userId, message, reply });

    await db.write();
    res.json({ reply });
  } catch (err) {
    console.error("❌ Chat route error:", err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
});

// ------------------ Start server ------------------
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 VedAsk server running on http://localhost:${PORT}`);
});
