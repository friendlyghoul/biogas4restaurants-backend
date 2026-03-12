const express = require("express");
const router = express.Router();
const { pool } = require("../../config/db");

// GET /health — Railway uses this for healthcheck
router.get("/", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({
      status: "ok",
      service: "biogas4restaurants-api",
      db: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      status: "degraded",
      service: "biogas4restaurants-api",
      db: "disconnected",
      error: err.message,
    });
  }
});

module.exports = router;
