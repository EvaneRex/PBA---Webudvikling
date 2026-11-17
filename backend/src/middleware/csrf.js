const unsafeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function requireSameOrigin(req, res, next) {
  if (!unsafeMethods.has(req.method)) {
    return next();
  }

  const allowedOrigin = process.env.FRONTEND_URL || "http://localhost:5173";

  const origin = req.get("origin");

  if (origin !== allowedOrigin) {
    return res.status(403).json({
      message: "Ugyldig oprindelse",
    });
  }

  next();
}
