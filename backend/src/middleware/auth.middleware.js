import { prisma } from "../lib/prisma.js";

import {
  SESSION_COOKIE_NAME,
  hashSessionToken,
  isValidSessionToken,
} from "../lib/session.js";

import { createSecurityLog } from "../lib/securityLog.js";

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME];

    if (!isValidSessionToken(token)) {
      await createSecurityLog({
        req,
        action: "UNAUTHORIZED_API_ACCESS",
        status: "AFVIST",
        severity: "DANGER",
      });
      return res.status(401).json({
        message: "Du skal være logget ind",
      });
    }

    const session = await prisma.session.findUnique({
      where: {
        tokenHash: hashSessionToken(token),
      },
      select: {
        expiresAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!session || session.expiresAt <= new Date()) {
      await createSecurityLog({
        req,
        action: "SESSION_EXPIRED",
        status: "AFVIST",
        severity: "WARNING",
      });
      return res.status(401).json({
        message: "Din session er udløbet eller ugyldig",
      });
    }

    req.user = session.user;

    next();
  } catch (error) {
    next(error);
  }
}

export async function requireAdmin(req, res, next) {
  if (req.user.role !== "ADMIN") {
    await createSecurityLog({
      req,
      userId: req.user.id,
      email: req.user.email,
      action: "UNAUTHORIZED_API_ACCESS",
      status: "AFVIST",
      severity: "DANGER",
    });

    return res.status(403).json({
      message: "Adgang nægtet",
    });
  }

  next();
}

export async function requireAdminDashboardAccess(req, res, next) {
  if (["ADMIN", "EDITOR"].includes(req.user.role)) {
    return next();
  }

  await createSecurityLog({
    req,
    userId: req.user.id,
    email: req.user.email,
    action: "UNAUTHORIZED_API_ACCESS",
    status: "AFVIST",
    severity: "DANGER",
  });

  return res.status(403).json({
    message: "Adgang nægtet",
  });
}
