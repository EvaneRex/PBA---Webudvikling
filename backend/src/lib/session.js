import { randomBytes, createHash } from "node:crypto";

export const SESSION_COOKIE_NAME = "sessionToken";

// Sessionen gælder i 7 dage
export const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

export function generateSessionToken() {
  return randomBytes(32).toString("hex");
}

export function hashSessionToken(token) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export function isValidSessionToken(token) {
  return (
    typeof token === "string" &&
    /^[a-f0-9]{64}$/.test(token)
  );
}