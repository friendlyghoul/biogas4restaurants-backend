const express = require("express");
const router = express.Router();
const { pool } = require("../../config/db");

// GET /api/pilot/sites
// List all active pilot sites for the dashboard
router.get("/sites", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, city, state, climate, kitchen_type, created_at
       FROM pilot_sites WHERE active = true ORDER BY created_at ASC`
    );
    res.json({ sites: result.rows });
  } catch (err) {
    console.error("Sites error:", err.message);
    res.status(500).json({ error: "Failed to fetch sites" });
  }
});

// GET /api/pilot/summary/:site_id
// Daily summaries for a site — drives the public dashboard charts
router.get("/summary/:site_id", async (req, res) => {
  const { site_id } = req.params;
  const days = Math.min(parseInt(req.query.days) || 30, 90);
  try {
    const result = await pool.query(
      `SELECT date, avg_temp_c, avg_ph, avg_pressure_pa, total_yield_m3, lpg_saved_kg, notes
       FROM daily_summaries
       WHERE site_id = $1 AND date >= NOW() - INTERVAL '${days} days'
       ORDER BY date ASC`,
      [site_id]
    );
    res.json({ site_id, days, summaries: result.rows });
  } catch (err) {
    console.error("Summary error:", err.message);
    res.status(500).json({ error: "Failed to fetch summaries" });
  }
});

// GET /api/pilot/stats
// Aggregate stats across all pilot sites — for landing page counters
router.get("/stats", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(DISTINCT s.id)::int AS total_sites,
        COALESCE(SUM(d.total_yield_m3), 0)::numeric AS total_gas_m3,
        COALESCE(SUM(d.lpg_saved_kg), 0)::numeric AS total_lpg_saved_kg,
        COALESCE(MAX(d.date), NOW()::date) AS last_updated
      FROM pilot_sites s
      LEFT JOIN daily_summaries d ON d.site_id = s.id
      WHERE s.active = true
    `);
    res.json(result.rows[0]);
  } catch (err) {
    console.error("Stats error:", err.message);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

module.exports = router;
