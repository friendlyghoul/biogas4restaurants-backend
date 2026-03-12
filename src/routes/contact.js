const express = require("express");
const router = express.Router();
const { pool } = require("../../config/db");

// POST /api/contact
// Restaurant owners expressing interest in the pilot
router.post("/", async (req, res) => {
  const { name, email, city, kitchen_type, message, language } = req.body;

  // Basic validation
  if (!email || !city) {
    return res.status(400).json({ error: "Email and city are required" });
  }

  // Basic email format check
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Invalid email format" });
  }

  try {
    await pool.query(
      `INSERT INTO contact_submissions (name, email, city, kitchen_type, message, language)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        name?.slice(0, 100) || null,
        email.slice(0, 200),
        city.slice(0, 100),
        kitchen_type?.slice(0, 100) || null,
        message?.slice(0, 2000) || null,
        language?.slice(0, 10) || "en",
      ]
    );
    res.status(201).json({ success: true, message: "Thank you! We'll be in touch." });
  } catch (err) {
    console.error("Contact insert error:", err.message);
    res.status(500).json({ error: "Failed to save submission" });
  }
});

module.exports = router;
