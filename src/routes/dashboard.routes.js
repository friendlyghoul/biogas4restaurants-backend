const express = require("express");
const router = express.Router();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

/**
 * GET /api/dashboard/live/:siteId
 * Returns the latest IoT reading for the live dashboard widget
 */
router.get("/live/:siteId", async (req, res) => {
  try {
    const reading = await prisma.iotReading.findFirst({
      where: { siteId: req.params.siteId },
      orderBy: { recordedAt: "desc" },
    });
    if (!reading) return res.status(404).json({ error: "No readings found" });
    res.json(reading);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch live data" });
  }
});

/**
 * GET /api/dashboard/history/:siteId?days=30
 * Returns daily summaries for trend charts
 */
router.get("/history/:siteId", async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const since = new Date();
    since.setDate(since.getDate() - days);

    const summaries = await prisma.dailySummary.findMany({
      where: { siteId: req.params.siteId, date: { gte: since } },
      orderBy: { date: "asc" },
      select: {
        date: true,
        totalGasM3: true,
        avgTemperatureC: true,
        avgPhLevel: true,
        lpgCylindersEquivalent: true,
        estimatedSavingsInr: true,
        foodWasteKg: true,
        cowDungKg: true,
      },
    });

    res.json(summaries);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch history" });
  }
});

/**
 * GET /api/dashboard/stats/:siteId
 * Returns cumulative pilot stats (total gas, total savings, uptime)
 */
router.get("/stats/:siteId", async (req, res) => {
  try {
    const agg = await prisma.dailySummary.aggregate({
      where: { siteId: req.params.siteId },
      _sum: { totalGasM3: true, lpgCylindersEquivalent: true, estimatedSavingsInr: true, foodWasteKg: true },
      _count: { id: true },
      _avg: { avgTemperatureC: true, avgPhLevel: true },
    });

    res.json({
      totalDays: agg._count.id,
      totalGasM3: agg._sum.totalGasM3 || 0,
      totalLpgSaved: agg._sum.lpgCylindersEquivalent || 0,
      totalSavingsInr: agg._sum.estimatedSavingsInr || 0,
      totalFoodWasteKg: agg._sum.foodWasteKg || 0,
      avgTemperatureC: agg._avg.avgTemperatureC || 0,
      avgPhLevel: agg._avg.avgPhLevel || 0,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

/**
 * GET /api/dashboard/sites
 * Returns all active pilot sites (for multi-site dashboard)
 */
router.get("/sites", async (req, res) => {
  try {
    const sites = await prisma.pilotSite.findMany({
      where: { isActive: true },
      select: { id: true, name: true, city: true, state: true, climate: true, createdAt: true },
    });
    res.json(sites);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch sites" });
  }
});

module.exports = router;
