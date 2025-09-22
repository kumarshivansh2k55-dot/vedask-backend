// ------------------ Gemini AI Chat ------------------
app.post("/api/chat", async (req, res) => {
  try {
    await db.read();
    const { message, userId } = req.body;
    if (!message) return res.status(400).json({ error: "Message required" });

    let reply;
    try {
      // ✅ Correct Gemini usage (only string prompt)
      const result = await model.generateContent(
        `You are VedAsk, an expert Vedic astrologer. 
Give clear, practical astrology-based advice with a spiritual touch. 
User's question: ${message}`
      );

      reply = result.response.text();
    } catch (err) {
      console.error("⚠️ Gemini error:", err.message);
      reply =
        "🌟 Right now, the cosmic servers are busy. But remember: patience always brings clarity.";
    }

    // Save chat
    if (!db.data.chats) db.data.chats = [];
    db.data.chats.push({ id: Date.now().toString(), userId, message, reply });

    await db.write();
    res.json({ reply });
  } catch (err) {
    console.error("❌ Chat route error:", err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
});
