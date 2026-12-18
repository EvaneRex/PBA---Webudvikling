import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import {
  requireAuth,
  requireAdmin,
  requireAdminOrEditor,
} from "../middleware/auth.middleware.js";
import { createSecurityLog } from "../lib/securityLog.js";
import validateAdminRoles from "../middleware/validateAdminRoles.js";
import { createHash, randomBytes } from "node:crypto";
import { hashPassword } from "../lib/password.js";
import mailTransporter from "../lib/mail.js";

const router = Router();
function hashResetToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

// Brugeroversigten
router.get(
  "/admin/users",
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    try {
      const users = await prisma.user.findMany({
        where: {
          role: "USER",
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          mustChangePassword: true,
          createdAt: true,
          lastLoginAt: true,
        },
      });

      res.json({ data: users });
    } catch (error) {
      next(error);
    }
  },
);

// Admin oversigten
router.get(
  "/admin/admins",
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    try {
      const admins = await prisma.user.findMany({
        where: {
          role: {
            in: ["ADMIN", "EDITOR"],
          },
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          mustChangePassword: true,
          createdAt: true,
          lastLoginAt: true,
        },
      });

      res.json({ data: admins });
    } catch (error) {
      next(error);
    }
  },
);

// Admin tvinger brugere til at skifte adgangskode
router.patch(
  "/admin/users/:id/force-password-change",
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.params.id },
        select: {
          role: true,
          email: true,
        },
      });

      if (!user) {
        return res.status(404).json({
          message: "Brugeren blev ikke fundet",
        });
      }

      if (user.role === "ADMIN") {
        return res.status(403).json({
          message: "Adgangskodeskift kan ikke kræves for administratorer",
        });
      }

      await prisma.user.update({
        where: { id: req.params.id },
        data: { mustChangePassword: true },
      });

      await createSecurityLog({
        req,
        userId: req.params.id,
        email: user.email,
        action: "PASSWORD_CHANGE_FORCED",
        status: "GENNEMFØRT",
        severity: "WARNING",
      });

      res.json({
        message: "Brugeren skal skifte adgangskode ved næste login",
      });
    } catch (error) {
      next(error);
    }
  },
);

// Sletning af brugere
router.delete(
  "/admin/users/:id",
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.params.id },
        select: { role: true, email: true },
      });

      if (!user) {
        return res.status(404).json({
          message: "Brugeren blev ikke fundet",
        });
      }

      if (user.role === "ADMIN") {
        return res.status(403).json({
          message: "Administratorer kan ikke slettes her",
        });
      }

      await prisma.user.delete({
        where: { id: req.params.id },
      });

      await createSecurityLog({
        req,
        userId: null,
        email: user.email,
        action: "USER_DELETED_BY_ADMIN",
        status: "GENNEMFØRT",
        severity: "WARNING",
      });

      res.json({
        message: "Brugeren er slettet",
      });
    } catch (error) {
      next(error);
    }
  },
);

// Admin dashboard
router.get(
  "/admin/dashboard",
  requireAuth,
  requireAdminOrEditor,
  async (req, res, next) => {
    try {
      const userCount = await prisma.user.count({
        where: { role: "USER" },
      });

      // Søgeordne bliver slettet fra db, når de er en måned gammel.
      const oneMonthAgo = new Date();
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

      await prisma.searchLog.deleteMany({
        where: {
          searchedAt: {
            lt: oneMonthAgo,
          },
        },
      });

      const unsuccessfulSearchLogs = await prisma.searchLog.findMany({
        where: { resultCount: 0 },
        select: { query: true },
      });

      const groupedSearches = new Map();

      for (const { query } of unsuccessfulSearchLogs) {
        const normalizedQuery = query.trim().toLowerCase();

        if (!normalizedQuery) continue;

        const existing = groupedSearches.get(normalizedQuery);

        if (existing) {
          existing.count += 1;
        } else {
          groupedSearches.set(normalizedQuery, {
            query: normalizedQuery,
            count: 1,
          });
        }
      }

      const unsuccessfulSearches = [...groupedSearches.values()]
        .map(({ query, count }) => {
          const [firstCharacter = "", ...remainingCharacters] = query;

          return {
            query: firstCharacter.toUpperCase() + remainingCharacters.join(""),
            count,
          };
        })
        .sort((a, b) => b.count - a.count || a.query.localeCompare(b.query))
        .slice(0, 10);

      res.json({
        data: {
          userCount,
          unsuccessfulSearches,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

// Sikkerhedslogs
router.get(
  "/admin/security-logs",
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    try {
      const oneMonthAgo = new Date();
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

      await prisma.securityLog.deleteMany({
        where: {
          createdAt: {
            lt: oneMonthAgo,
          },
        },
      });

      const logs = await prisma.securityLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
      });

      res.json({ data: logs });
    } catch (error) {
      next(error);
    }
  },
);

// Admin roller oprettelse
router.post(
  "/admin/admins",
  requireAuth,
  requireAdmin,
  validateAdminRoles,
  async (req, res, next) => {
    try {
      const { name, email, role } = req.body;

      const token = randomBytes(32).toString("hex");
      const tokenHash = hashResetToken(token);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      const user = await prisma.user.create({
        data: {
          name,
          email,
          role,
          mustChangePassword: true,
          passwordHash: await hashPassword(
            randomBytes(32).toString("base64url"),
          ),
          passwordResetToken: {
            create: { tokenHash, expiresAt },
          },
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      });

      await createSecurityLog({
        req,
        userId: user.id,
        email: user.email,
        action: "ADMIN_ACCOUNT_CREATED",
        status: "GENNEMFØRT",
        severity: "WARNING",
      });

      const resetUrl = new URL(
        "/nulstil-adgangskode",
        process.env.FRONTEND_URL || "http://localhost:5173",
      );
      resetUrl.searchParams.set("token", token);

      try {
        await mailTransporter.sendMail({
          from: process.env.SMTP_USER,
          to: user.email,
          subject: "Opret din adgangskode",
          text: `Din konto er oprettet. Brug linket inden for 15 minutter til at vælge en adgangskode:\n\n${resetUrl}`,
        });
      } catch (error) {
        console.error(
          "Kontoen blev oprettet, men mailen kunne ikke sendes:",
          error,
        );

        return res.status(502).json({
          message:
            "Kontoen blev oprettet, men mailen kunne ikke sendes. Brugeren kan anmode om et nulstillingslink.",
        });
      }

      res.status(201).json({
        message: "Kontoen er oprettet, og nulstillingslinket er sendt.",
        data: user,
      });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "Der findes allerede en konto med den e-mailadresse.",
        });
      }

      next(error);
    }
  },
);

export default router;
