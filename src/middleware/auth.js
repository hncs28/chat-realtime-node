import jwt from "jsonwebtoken";

const getSecret = () => process.env.JWT_SECRET || "dev_jwt_secret";

export const requireAuth = (req, res, next) => {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({ message: "Authorization Bearer token required" });
  }

  try {
    const payload = jwt.verify(token, getSecret());
    req.user = { id: payload.id, email: payload.email };
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
