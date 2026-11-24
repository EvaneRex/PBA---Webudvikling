import { prisma } from "./prisma.js";

export async function createSecurityLog({
  req,
  userId = null,
  email = null,
  action,
  status,
  severity = "INFO",
}) {
  await prisma.securityLog.create({
    data: {
      userId,
      email,
      action,
      status,
      severity,
      ipAddress: req.ip,
      route: req.originalUrl,
    },
  });
}
