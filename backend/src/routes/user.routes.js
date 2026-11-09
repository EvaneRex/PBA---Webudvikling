import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import validateRegistration from "../../Middleware/validateRegister.js";
import validateLogin from "../../Middleware/validateUser.js";

const router = Router();

router.post("/users", validateRegistration, async (req, res, next) => {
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
    next(error);
  }
});

router.post("/login", validateLogin, async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({
    where: {
      email: email.trim().toLowerCase(),
    },
  });

  const passwordIsValid =
    user && (await verifyPassword(password, user.passwordHash));

  if (!passwordIsValid) {
    return res.status(401).json({
      message: "Forkert email eller adgangskode",
    });
  }

  req.session.userId = user.id;

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
  });
});

router.post("/logout", (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        message: "Kunne ikke logge ud",
      });
    }

    res.json({
      message: "Logget ud",
    });
  });
});

export default router;
