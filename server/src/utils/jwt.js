import jwt from "jsonwebtoken";

function getSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return secret;
}

export function signToken(payload) {
  return jwt.sign(payload, getSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || "2h"
  });
}

export function verifyToken(token) {
  return jwt.verify(token, getSecret());
}
