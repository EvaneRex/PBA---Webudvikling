import crypto from "node:crypto";
import argon2 from "argon2";

const pepper = process.env.PASSWORD_PEPPER;

if (!pepper) {
  throw new Error("PASSWORD_PEPPER mangler i miljøvariablerne");
}

const pepperPassword = (password) =>
  crypto.createHmac("sha256", pepper).update(password).digest();

export function hashPassword(password) {
  return argon2.hash(pepperPassword(password), {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
}

export function verifyPassword(passwordHash, password) {
  return argon2.verify(passwordHash, pepperPassword(password));
}
