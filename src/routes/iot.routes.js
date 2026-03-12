const express = require("express");
const router = express.Router();
const iotAuth = require("../middleware/iotAuth");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

/**
 * POST /api/iot/reading
 * Raspberry Pi posts sensor data here every N minutes
 * Requires: Authorization: Bearer <IOT_API_KEY>
 *
 * Body: {
 *   siteId: string,
 *   temperatureC?: number,
 *   gasPressureKpa?: number,
 *   phLevel?: number,
 *   gasFlowM3h?: number,
 *   ambientTempC?: number
 * }
 */
router.post("/reading", iotAuth, async (req, res) => {
  try {
    const { siteId, temperatureC, gasPressureKpa, phLevel, gasFlowM3h, ambientTempC } = req.body;

    if (!siteId) return res.status(400).json({ error: "siteId is required" });

    // Simple health check logic
    let healthStatus = "ok";
    let alertMessage = null;

    if (temperatureC !== undefined) {
      if (temperatureC < 20) { healthStatus = "warning"; alertMessage = `Low temperature: ${temperatureC}°C (ideal >30°C)`; }
      if (temperatureC < 10) { healthStatus = "critical"; alertMessage = `Critical low temperature: ${temperatureC}°C`; }
    }
    if (phLevel !== undefined) {
      if (phLevel < 6.5 || phLevel > 7.8) { healthStatus = "warning"; alertMessage = `pH out of range: ${phLevel} (ideal 6.8–7.2)`; }
      if (phLevel < 6.0) { healthStatus = "critical"; alertMessage = `Critical pH: ${phLevel} — risk of acidification`; }
    }

    const reading = await prisma.iotReading.create({
      data: { siteId, temperatureC, gasPressureKpa, phLevel, gasFlowM3h, ambientTempC, healthStatus, alertMessage }
    });

    res.status(201).json({ success: true, readingId: reading.id, healthStatus, alertMessage });
  } catch (err) {
    console.error("IoT reading error:", err);
    res.status(500).json({ error: "Failed to save reading" });
  }
});

/**
 * POST /api/iot/daily
 * Post daily feedstock and summary log
 */
router.post("/daily", iotAuth, async (req, res) => {
  try {
    const { siteId, date, foodWasteKg, cowDungKg, notes } = req.body;
    if (!siteId || !date) return res.status(400).json({ error: "siteId and date required" });

    const summary = await prisma.dailySummary.upsert({
      where: { siteId_date: { siteId, date: new Date(date) } },
      update: { foodWasteKg, cowDungKg, notes },
      create: { siteId, date: new Date(date), foodWasteKg, cowDungKg, notes },
    });

    res.status(200).json({ success: true, summaryId: summary.id });
  } catch (err) {
    res.status(500).json({ error: "Failed to save daily log" });
  }
});

module.exports = router;
