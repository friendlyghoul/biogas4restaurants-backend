require("dotenv").config({ path: "../../.env" });
const { pool } = require("../../config/db");

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // ── PILOT SITES ───────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS pilot_sites (
        id          SERIAL PRIMARY KEY,
        name        VARCHAR(100) NOT NULL,
        city        VARCHAR(100),
        state       VARCHAR(100),
        climate     VARCHAR(50),  -- 'warm', 'cold', 'moderate'
        kitchen_type VARCHAR(50), -- 'cloud_kitchen', 'restaurant', 'dhaba'
        active      BOOLEAN DEFAULT true,
        created_at  TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // ── IOT READINGS ──────────────────────────────────────────────────────────
    // Pushed by Raspberry Pi every 5 minutes
    await client.query(`
      CREATE TABLE IF NOT EXISTS iot_readings (
        id              SERIAL PRIMARY KEY,
        site_id         INTEGER REFERENCES pilot_sites(id),
        temperature_c   NUMERIC(5,2),   -- Digester internal temp
        gas_pressure_pa NUMERIC(8,2),   -- Gas pressure in Pascals
        ph_level        NUMERIC(4,2),   -- pH of slurry
        gas_flow_m3     NUMERIC(6,4),   -- Gas flow rate m³/hr
        daily_yield_m3  NUMERIC(6,3),   -- Cumulative daily yield
        recorded_at     TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    // Index for fast time-series queries
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_iot_site_time
      ON iot_readings (site_id, recorded_at DESC);
    `);

    // ── DAILY SUMMARIES ───────────────────────────────────────────────────────
    // Aggregated daily stats for the public dashboard
    await client.query(`
      CREATE TABLE IF NOT EXISTS daily_summaries (
        id              SERIAL PRIMARY KEY,
        site_id         INTEGER REFERENCES pilot_sites(id),
        date            DATE NOT NULL,
        avg_temp_c      NUMERIC(5,2),
        avg_ph          NUMERIC(4,2),
        avg_pressure_pa NUMERIC(8,2),
        total_yield_m3  NUMERIC(6,3),
        lpg_saved_kg    NUMERIC(5,3),   -- Estimated LPG equivalent saved
        notes           TEXT,
        UNIQUE(site_id, date)
      );
    `);

    // ── CONTACT / INTEREST SUBMISSIONS ────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS contact_submissions (
        id            SERIAL PRIMARY KEY,
        name          VARCHAR(100),
        email         VARCHAR(200),
        city          VARCHAR(100),
        kitchen_type  VARCHAR(100),
        message       TEXT,
        language      VARCHAR(10) DEFAULT 'en',
        created_at    TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query("COMMIT");
    console.log("✅ Migration complete — all tables created");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Migration failed:", err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
