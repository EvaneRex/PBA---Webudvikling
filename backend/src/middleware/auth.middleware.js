import { prisma } from "../lib/prisma.js";

import {
  SESSION_COOKIE_NAME,
  hashSessionToken,
  isValidSessionToken,
} from "../lib/session.js";

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME];

    if (!isValidSessionToken(token)) {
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

export function requireAdmin(req, res, next) {
  if (req.user.role !== "ADMIN") {
    return res.status(403).json({
      message: "Adgang nægtet",
    });
  }
  next();
}
