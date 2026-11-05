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

export default router;
