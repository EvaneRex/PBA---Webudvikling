import { Router } from "express";
import rateLimit from "express-rate-limit";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import mailTransporter from "../lib/mail.js";
import {
  validatePasswordResetRequest,
  validatePasswordResetConfirm,
} from "../middleware/validatePasswordReset.js";

const router = Router();

const requestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

const confirmLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

async function processPasswordResetRequest(email) {
  const user = email
    ? await prisma.user.findUnique({
        where: { email },
        select: { id: true, email: true },
      })
    : null;

  if (user) {
    const token = randomBytes(32).toString("hex");
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.passwordResetToken.upsert({
      where: { userId: user.id },
      create: { userId: user.id, tokenHash, expiresAt },
      update: { tokenHash, expiresAt },
    });

    const resetUrl = new URL(
      "/nulstil-adgangskode",
      process.env.FRONTEND_URL || "http://localhost:5173",
    );
    resetUrl.searchParams.set("token", token);

    await mailTransporter.sendMail({
      from: process.env.SMTP_USER,
      to: user.email,
      subject: "Nulstil din adgangskode",
      text: `Brug dette link inden for 15 minutter:\n\n${resetUrl}`,
    });
  }
}

router.post(
  "/password-reset/request",
  requestLimiter,
  validatePasswordResetRequest,
  (req, res) => {
    const { email } = req.body;

    res.status(202).json({
      message: "Hvis emailadressen findes, sender vi et link til nulstilling.",
    });

    setImmediate(() => {
      processPasswordResetRequest(email).catch((error) => {
        console.error("Kunne ikke behandle nulstilling af adgangskode:", error);
      });
    });
  },
);

router.post(
  "/password-reset/confirm",
  confirmLimiter,
  validatePasswordResetConfirm,
  async (req, res, next) => {
    try {
      const { token, newPassword } = req.body ?? {};

      if (
        typeof token !== "string" ||
        !/^[a-f0-9]{64}$/.test(token) ||
        typeof newPassword !== "string" ||
        newPassword.length > 200
      ) {
        return res.status(400).json({
          message: "Nulstillingslinket eller adgangskoden er ugyldig.",
        });
      }

      const passwordRegex =
        /^(?=.*[a-zæøå])(?=.*[A-ZÆØÅ])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;

      if (!passwordRegex.test(newPassword)) {
        return res.status(400).json({
          message:
            "Adgangskoden skal have mindst 8 tegn, stort og lille bogstav, et tal og et specialtegn.",
        });
      }

      const tokenHash = hashToken(token);
      const resetToken = await prisma.passwordResetToken.findUnique({
        where: { tokenHash },
      });

      if (!resetToken || resetToken.expiresAt <= new Date()) {
        return res.status(400).json({
          message: "Nulstillingslinket er ugyldigt eller udløbet.",
        });
      }

      const user = await prisma.user.findUnique({
        where: { id: resetToken.userId },
        select: { passwordHash: true },
      });

      if (!user) {
        return res.status(400).json({
          message: "Nulstillingslinket er ugyldigt eller udløbet.",
        });
      }

      if (await verifyPassword(user.passwordHash, newPassword)) {
        return res.status(400).json({
          message: "Adgangskoden har været anvendt tidligere, lav en ny.",
        });
      }

      const passwordHash = await hashPassword(newPassword);

      const resetSucceeded = await prisma.$transaction(async (tx) => {
        const consumedToken = await tx.passwordResetToken.deleteMany({
          where: {
            userId: resetToken.userId,
            tokenHash,
            expiresAt: { gt: new Date() },
          },
        });

        if (consumedToken.count !== 1) return false;

        await tx.user.update({
          where: { id: resetToken.userId },
          data: { passwordHash, mustChangePassword: false },
        });

        await tx.session.deleteMany({
          where: { userId: resetToken.userId },
        });

        return true;
      });

      if (!resetSucceeded) {
        return res.status(400).json({
          message: "Nulstillingslinket er ugyldigt eller udløbet.",
        });
      }

      res.json({ message: "Adgangskoden er ændret. Du kan nu logge ind." });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
