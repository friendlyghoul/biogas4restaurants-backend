const express = require("express");
const router = express.Router();
const { iotAuth } = require("../middleware/iotAuth");
const { pool } = require("../../config/db");

// POST /api/iot/reading
// Called by Raspberry Pi every 5 minutes with sensor data
router.post("/reading", iotAuth, async (req, res) => {
  const { site_id, temperature_c, gas_pressure_pa, ph_level, gas_flow_m3, daily_yield_m3 } = req.body;

  if (!site_id) {
    return res.status(400).json({ error: "site_id is required" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO iot_readings
        (site_id, temperature_c, gas_pressure_pa, ph_level, gas_flow_m3, daily_yield_m3)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, recorded_at`,
      [site_id, temperature_c ?? null, gas_pressure_pa ?? null, ph_level ?? null, gas_flow_m3 ?? null, daily_yield_m3 ?? null]
    );
    res.status(201).json({ success: true, reading_id: result.rows[0].id, recorded_at: result.rows[0].recorded_at });
  } catch (err) {
    console.error("IoT insert error:", err.message);
    res.status(500).json({ error: "Failed to save reading" });
  }
});

// GET /api/iot/latest/:site_id
// Latest reading for a site — used by dashboard for live display
router.get("/latest/:site_id", async (req, res) => {
  const { site_id } = req.params;
  try {
    const result = await pool.query(
      `SELECT * FROM iot_readings WHERE site_id = $1 ORDER BY recorded_at DESC LIMIT 1`,
      [site_id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "No readings found for this site" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error("IoT latest error:", err.message);
    res.status(500).json({ error: "Failed to fetch latest reading" });
  }
});

// GET /api/iot/history/:site_id?hours=24
// Historical readings — for charts on dashboard
router.get("/history/:site_id", async (req, res) => {
  const { site_id } = req.params;
  const hours = Math.min(parseInt(req.query.hours) || 24, 168); // Max 7 days
  try {
    const result = await pool.query(
      `SELECT temperature_c, gas_pressure_pa, ph_level, gas_flow_m3, daily_yield_m3, recorded_at
       FROM iot_readings
       WHERE site_id = $1 AND recorded_at > NOW() - INTERVAL '${hours} hours'
       ORDER BY recorded_at ASC`,
      [site_id]
    );
    res.json({ site_id, hours, count: result.rows.length, readings: result.rows });
  } catch (err) {
    console.error("IoT history error:", err.message);
    res.status(500).json({ error: "Failed to fetch history" });
  }
});

module.exports = router;
