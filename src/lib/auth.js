// lib/auth.js
import jwt from "jsonwebtoken";
import cookie from "cookie";

const JWT_SECRET = process.env.JWT_SECRET || "changeme";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

export function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
}

export function setTokenCookie(res, token) {
  const cookieStr = cookie.serialize("token", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
    // secure: process.env.NODE_ENV === "production", // enable in prod
  });
  res.setHeader("Set-Cookie", cookieStr);
}

export function clearTokenCookie(res) {
  const cookieStr = cookie.serialize("token", "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });
  res.setHeader("Set-Cookie", cookieStr);
}

export function parseCookies(req) {
  const header = req.headers.cookie || "";
  return cookie.parse(header || "");
}
