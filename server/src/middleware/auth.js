import { verifyToken } from "../utils/jwt.js";

export function requireAuth(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Missing Bearer token"
    });
  }

  const token = authorization.slice("Bearer ".length);

  try {
    const payload = verifyToken(token);

    req.auth = {
      userId: payload.sub
    };

    next();
  } catch {
    return res.status(401).json({
      error: "Invalid or expired token"
    });
  }
}
