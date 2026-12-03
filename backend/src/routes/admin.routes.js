import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireAdmin } from "../middleware/auth.middleware.js";
import { createSecurityLog } from "../lib/securityLog.js";

const router = Router();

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
        userId: req.params.id,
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
  requireAdmin,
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

      const securityLogs = await prisma.securityLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
      });

      res.json({
        data: {
          userCount,
          unsuccessfulSearches,
          securityLogs,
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

export default router;
