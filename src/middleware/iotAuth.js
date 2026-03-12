/**
 * IoT Authentication Middleware
 * Raspberry Pi must include: Authorization: Bearer <IOT_API_KEY>
 */
module.exports = function iotAuth(req, res, next) {
  const authHeader = req.headers["authorization"];
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing IoT API key" });
  }
  const key = authHeader.split(" ")[1];
  if (key !== process.env.IOT_API_KEY) {
    return res.status(403).json({ error: "Invalid IoT API key" });
  }
  next();
};
