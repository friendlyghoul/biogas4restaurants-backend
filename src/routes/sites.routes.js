const express = require("express");
const router = express.Router();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// GET all sites
router.get("/", async (req, res) => {
  try {
    const sites = await prisma.pilotSite.findMany({ orderBy: { createdAt: "desc" } });
    res.json(sites);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch sites" });
  }
});

// POST create a new pilot site
router.post("/", async (req, res) => {
  try {
    const { name, city, state, climate } = req.body;
    if (!name || !city || !state) return res.status(400).json({ error: "name, city, state required" });
    const site = await prisma.pilotSite.create({ data: { name, city, state, climate: climate || "warm" } });
    res.status(201).json(site);
  } catch (err) {
    res.status(500).json({ error: "Failed to create site" });
  }
});

module.exports = router;
