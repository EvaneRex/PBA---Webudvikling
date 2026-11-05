import { Router } from "express";
import { prisma } from "../lib/prisma.js";

const router = Router();

router.post("/users", async (req, res) => {
  const { name, email, password } = req.body;

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: password,
    },
  });

  res.status(201).json(user);
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || user.passwordHash !== password) {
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
