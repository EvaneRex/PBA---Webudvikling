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
import { formatName } from "../lib/formatName.js";
import { createSecurityLog } from "../lib/securityLog.js";

const router = Router();

// Når en bruger opretter en profil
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
          name: formatName(name),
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

      await createSecurityLog({
        req,
        userId: user.id,
        email: user.email,
        action: "USER_CREATED",
        status: "GENNEMFØRT",
        severity: "INFO",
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

// Login
router.post("/login", loginRatelimit, validateLogin, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: {
        email: email.trim().toLowerCase(),
      },
    });

    const passwordHash = user?.passwordHash ?? process.env.DUMMY_PASSWORD_HASH; // Bruger en dummy hash hvis brugeren ikke findes, så adgangskode verifikationen stadig bliver kørt.

    if (!passwordHash) {
      throw new Error("Dummy hash mangler");
    }

    const passwordIsValid = await verifyPassword(passwordHash, password);

    if (!user || !passwordIsValid) {
      await createSecurityLog({
        req,
        email: email.trim().toLowerCase(),
        action: "LOGIN_FAILED",
        status: "AFVIST",
        severity: "WARNING",
      });

      return res.status(401).json({
        message: "Forkert email eller adgangskode",
      });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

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

    await createSecurityLog({
      req,
      userId: user.id,
      email: user.email,
      action: "LOGIN_SUCCESS",
      status: "GENNEMFØRT",
      severity: "INFO",
    });

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    });
  } catch (error) {
    next(error);
  }
});

// Henter brugeroplysninger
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
        role: true,
        mustChangePassword: true,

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
      role: user.role,
      lifeStages: user.lifeStages.map((item) => item.lifeStage),
      mustChangePassword: user.mustChangePassword,
    });
  } catch (error) {
    next(error);
  }
});

// Hent brugerens aktive emner
router.get("/me/active-topics", requireAuth, async (req, res, next) => {
  try {
    const activeTopics = await prisma.userActiveTopic.findMany({
      where: {
        userId: req.user.id,
      },
      orderBy: [{ sortOrder: "asc" }, { activatedAt: "asc" }],
      select: {
        topic: {
          select: {
            id: true,
            title: true,
            slug: true,
            description: true,
          },
        },
      },
    });

    res.json({
      data: activeTopics.map((item) => item.topic),
    });
  } catch (error) {
    next(error);
  }
});

// Tilføj et emne til dashboardet
router.post("/me/active-topics", requireAuth, async (req, res, next) => {
  try {
    const { topicId } = req.body ?? {};

    if (typeof topicId !== "string" || !topicId.trim()) {
      return res.status(400).json({
        message: "Ugyldigt emne",
      });
    }

    const topic = await prisma.topic.findUnique({
      where: { id: topicId },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
      },
    });

    if (!topic) {
      return res.status(404).json({
        message: "Emnet blev ikke fundet",
      });
    }

    await prisma.userActiveTopic.upsert({
      where: {
        userId_topicId: {
          userId: req.user.id,
          topicId: topic.id,
        },
      },
      update: {},
      create: {
        userId: req.user.id,
        topicId: topic.id,
      },
    });

    res.json({
      message: "Emnet er tilføjet til dashboardet",
      data: topic,
    });
  } catch (error) {
    next(error);
  }
});

// Fjern et emne fra dashboardet
router.delete(
  "/me/active-topics/:topicId",
  requireAuth,
  async (req, res, next) => {
    try {
      await prisma.userActiveTopic.deleteMany({
        where: {
          userId: req.user.id,
          topicId: req.params.topicId,
        },
      });

      res.json({
        message: "Emnet er fjernet fra dashboardet",
      });
    } catch (error) {
      next(error);
    }
  },
);

// Når brugeren logger ud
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

    await createSecurityLog({
      req,
      action: "LOGOUT",
      status: "GENNEMFØRT",
      severity: "INFO",
    });

    res.json({
      message: "Logget ud",
    });
  } catch (error) {
    next(error);
  }
});

// Når livsfaserene opdateres af brugeren under 'min profil'
router.put("/me/life-stages", requireAuth, async (req, res, next) => {
  try {
    const { lifeStages } = req.body;

    if (
      !Array.isArray(lifeStages) ||
      lifeStages.length > 10 ||
      !lifeStages.every(
        (slug) =>
          typeof slug === "string" && slug.length > 0 && slug.length <= 100,
      )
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

// Når brugeren ændrer sin adgangskode
router.put("/me/password", requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const passwordRegex =
      /^(?=.*[a-zæøå])(?=.*[A-ZÆØÅ])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      currentPassword.length > 200 ||
      newPassword.length > 200
    ) {
      return res.status(400).json({
        message: "Adgangskodeoplysningerne er ugyldige",
      });
    }

    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        message:
          "Adgangskoden skal have mindst 8 tegn, stort og lille bogstav, et tal og et specialtegn.",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(401).json({
        message: "Brugeren blev ikke fundet",
      });
    }

    const currentPasswordIsValid = await verifyPassword(
      user.passwordHash,
      currentPassword,
    );

    if (!currentPasswordIsValid) {
      return res.status(400).json({
        message: "Den nuværende adgangskode er forkert, prøv igen",
      });
    }

    const isSamePassword = await verifyPassword(user.passwordHash, newPassword);

    if (isSamePassword) {
      return res.status(400).json({
        message: "Adgangskoden har været anvendt tidligere, lav en ny",
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        passwordHash: await hashPassword(newPassword),
        mustChangePassword: false,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        mustChangePassword: true,
      },
    });

    await createSecurityLog({
      req,
      userId: req.user.id,
      email: user.email,
      action: "PASSWORD_CHANGED",
      status: "GENNEMFØRT",
      severity: "INFO",
    });

    const currentSessionToken = req.cookies?.[SESSION_COOKIE_NAME];

    if (!isValidSessionToken(currentSessionToken)) {
      throw new Error("Den aktuelle session er ugyldig");
    }

    await prisma.session.deleteMany({
      where: {
        userId: req.user.id,
        tokenHash: {
          not: hashSessionToken(currentSessionToken),
        },
      },
    });

    res.json(updatedUser);
  } catch (error) {
    next(error);
  }
});

// Når brugerne opdatere oplysninger som navn/email/adgangskode
router.put("/me", requireAuth, async (req, res, next) => {
  try {
    const { name, email, currentPassword, newPassword } = req.body;

    const trimmedName = typeof name === "string" ? formatName(name) : "";

    if (trimmedName.length < 2) {
      return res.status(400).json({
        message: "Navnet skal være mindst 2 tegn",
      });
    }

    const normalizedEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";

    const nameRegex = /^[\p{L}\p{M} .'-]+$/u;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const passwordRegex =
      /^(?=.*[a-zæøå])(?=.*[A-ZÆØÅ])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;

    if (!nameRegex.test(trimmedName)) {
      return res.status(400).json({
        message:
          "Navnet må kun indeholde bogstaver, mellemrum, punktum, bindestreger og apostrof",
      });
    }

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Indtast en gyldig emailadresse",
      });
    }

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      (currentPassword !== undefined && typeof currentPassword !== "string") ||
      (newPassword !== undefined && typeof newPassword !== "string") ||
      name.length > 100 ||
      email.length > 254 ||
      currentPassword?.length > 200 ||
      newPassword?.length > 200
    ) {
      return res.status(400).json({
        message: "Profiloplysningerne er ugyldige",
      });
    }

    if (newPassword && !passwordRegex.test(newPassword)) {
      return res.status(400).json({
        message:
          "Adgangskoden skal have mindst 8 tegn, stort og lille bogstav, et tal og et specialtegn.",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(401).json({
        message: "Profilen kunne ikke opdateres",
      });
    }
    const emailChanged = normalizedEmail !== user.email;
    const passwordChanged = Boolean(newPassword);

    if (user.role === "ADMIN" && emailChanged) {
      return res.status(403).json({
        message: "Administratorer kan ikke ændre emailadresse",
      });
    }

    if ((emailChanged || passwordChanged) && !currentPassword) {
      return res.status(400).json({
        message: "Indtast din nuværende adgangskode",
      });
    }

    if (emailChanged || passwordChanged) {
      const currentPasswordIsValid = await verifyPassword(
        user.passwordHash,
        currentPassword,
      );

      if (!currentPasswordIsValid) {
        return res.status(400).json({
          message: "Den nuværende adgangskode er forkert, prøv igen",
        });
      }
    }

    if (passwordChanged) {
      const isSamePassword = await verifyPassword(
        user.passwordHash,
        newPassword,
      );

      if (isSamePassword) {
        return res.status(400).json({
          message: "Adgangskoden har været anvendt tidligere, lav en ny",
        });
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name: trimmedName,
        email: normalizedEmail,
        ...(passwordChanged && {
          passwordHash: await hashPassword(newPassword),
          mustChangePassword: false,
        }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    if (passwordChanged) {
      const currentSessionToken = req.cookies?.[SESSION_COOKIE_NAME];

      if (!isValidSessionToken(currentSessionToken)) {
        throw new Error("Den aktuelle session er ugyldig");
      }

      await prisma.session.deleteMany({
        where: {
          userId: req.user.id,
          tokenHash: {
            not: hashSessionToken(currentSessionToken),
          },
        },
      });
    }

    res.json(updatedUser);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(400).json({
        message: "Profilen kunne ikke opdateres",
      });
    }

    next(error);
  }
});

// Når brugeren sletter sin konto
router.delete("/me", requireAuth, async (req, res, next) => {
  try {
    const { password } = req.body;

    if (
      typeof password !== "string" ||
      password.length === 0 ||
      password.length > 200
    ) {
      return res.status(400).json({
        message: "Adgangskoden skal udfyldes korrekt",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user || !(await verifyPassword(user.passwordHash, password))) {
      return res.status(400).json({
        message: "Forkert adgangskode",
      });
    }

    await prisma.user.delete({
      where: { id: req.user.id },
    });

    await createSecurityLog({
      req,
      userId: user.id,
      email: user.email,
      action: "USER_DELETED",
      status: "GENNEMFØRT",
      severity: "INFO",
    });

    res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions);

    res.json({
      message: "Kontoen er slettet",
    });
  } catch (error) {
    next(error);
  }
});

export default router;
