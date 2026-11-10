import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import validateRegistration from "../middleware/validateRegister.js";
import validateLogin from "../middleware/validateUser.js";
import { loginRatelimit, registerRatelimit } from "../middleware/ratelimit.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION,
  sessionCookieOptions,
  generateSessionToken,
  hashSessionToken,
  isValidSessionToken,
} from "../lib/session.js";

const router = Router();

router.post(
  "/users",
  registerRatelimit,
  validateRegistration,
  async (req, res, next) => {
    try {
      const { name, email, password, lifeStages } = req.body;
      const passwordHash = await hashPassword(password);

      const user = await prisma.user.create({
        data: {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          passwordHash,
          lifeStages: {
            create: lifeStages.map((slug) => ({
              lifeStage: {
                connect: { slug },
              },
            })),
          },
        },
      });

      res.status(201).json({
        id: user.id,
        name: user.name,
        email: user.email,
      });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(400).json({
          code: "REGISTRERING_FEJLET",
          message: "Profilen kunne ikke oprettes.",
        });
      }

      next(error);
    }
  },
);

router.post("/login", loginRatelimit, validateLogin, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: {
        email: email.trim().toLowerCase(),
      },
    });

    const passwordIsValid =
      user && (await verifyPassword(user.passwordHash, password));

    if (!passwordIsValid) {
      return res.status(401).json({
        message: "Forkert email eller adgangskode",
      });
    }

    const token = generateSessionToken();

    await prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: hashSessionToken(token),
        expiresAt: new Date(Date.now() + SESSION_DURATION),
      },
    });

    res.cookie(SESSION_COOKIE_NAME, token, {
      ...sessionCookieOptions,
      maxAge: SESSION_DURATION,
    });

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
    });
  } catch (error) {
    next(error);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: req.user.id,
      },

      select: {
        id: true,
        name: true,
        email: true,

        lifeStages: {
          select: {
            lifeStage: {
              select: {
                id: true,
                title: true,
                slug: true,
                description: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      return res.status(401).json({
        message: "Brugeren blev ikke fundet",
      });
    }

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,

      lifeStages: user.lifeStages.map((item) => item.lifeStage),
    });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", async (req, res, next) => {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME];

    if (isValidSessionToken(token)) {
      await prisma.session.deleteMany({
        where: {
          tokenHash: hashSessionToken(token),
        },
      });
    }

    res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions);

    res.json({
      message: "Logget ud",
    });
  } catch (error) {
    next(error);
  }
});

router.put("/me/life-stages", requireAuth, async (req, res, next) => {
  try {
    const { lifeStages } = req.body;

    if (
      !Array.isArray(lifeStages) ||
      !lifeStages.every((slug) => typeof slug === "string")
    ) {
      return res.status(400).json({
        message: "Ugyldige livsfaser",
      });
    }

    const uniqueSlugs = [...new Set(lifeStages)];

    const validLifeStages = await prisma.lifeStage.findMany({
      where: {
        slug: {
          in: uniqueSlugs,
        },
      },
      select: {
        id: true,
      },
    });

    if (validLifeStages.length !== uniqueSlugs.length) {
      return res.status(400).json({
        message: "Ugyldige livsfaser",
      });
    }

    await prisma.$transaction([
      prisma.userLifeStage.deleteMany({
        where: {
          userId: req.user.id,
        },
      }),
      prisma.userLifeStage.createMany({
        data: validLifeStages.map((lifeStage) => ({
          userId: req.user.id,
          lifeStageId: lifeStage.id,
        })),
      }),
    ]);

    res.json({
      message: "Livsfaser gemt",
    });
  } catch (error) {
    next(error);
  }
});

export default router;
