import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/me/checklists", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const [selectedStages, activeTopics] = await Promise.all([
      prisma.userLifeStage.findMany({
        where: { userId },
        select: { lifeStageId: true },
      }),
      prisma.userActiveTopic.findMany({
        where: { userId },
        select: { topicId: true },
      }),
    ]);
    const stageIds = selectedStages.map((row) => row.lifeStageId);
    const topicIds = activeTopics.map((row) => row.topicId);

    const checklists = await prisma.checklist.findMany({
      where: {
        OR: [{ lifeStageId: { in: stageIds } }, { topicId: { in: topicIds } }],
      },
      select: {
        id: true,
        slug: true,
        title: true,
        lifeStageId: true,
        topicId: true,
        items: {
          orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
          select: {
            id: true,
            key: true,
            text: true,
            progress: { where: { userId }, select: { completedAt: true } },
          },
        },
      },
    });

    res.json({
      data: checklists.map((checklist) => ({
        id: checklist.id,
        slug: checklist.slug,
        title: checklist.title,
        lifeStageId: checklist.lifeStageId,
        topicId: checklist.topicId,
        items: checklist.items.map(({ progress, ...item }) => ({
          ...item,
          completed: progress.length > 0,
        })),
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.put(
  "/me/checklist-items/:itemId",
  requireAuth,
  async (req, res, next) => {
    try {
      if (typeof req.body?.completed !== "boolean") {
        return res
          .status(400)
          .json({ message: "completed skal være true eller false" });
      }
      const userId = req.user.id;
      const itemId = req.params.itemId;
      const item = await prisma.checklistItem.findUnique({
        where: { id: itemId },
        select: { checklist: { select: { lifeStageId: true, topicId: true } } },
      });
      if (!item)
        return res.status(404).json({ message: "Punktet findes ikke" });

      const { lifeStageId, topicId } = item.checklist;
      const allowed = lifeStageId
        ? await prisma.userLifeStage.findUnique({
            where: { userId_lifeStageId: { userId, lifeStageId } },
          })
        : topicId
          ? await prisma.userActiveTopic.findUnique({
              where: { userId_topicId: { userId, topicId } },
            })
          : null;
      if (!allowed)
        return res
          .status(403)
          .json({ message: "Tjeklisten er ikke aktiv på dit dashboard" });

      if (req.body.completed) {
        await prisma.userChecklistItem.upsert({
          where: { userId_itemId: { userId, itemId } },
          create: { userId, itemId },
          update: {},
        });
      } else {
        await prisma.userChecklistItem.deleteMany({
          where: { userId, itemId },
        });
      }
      res.json({ data: { itemId, completed: req.body.completed } });
    } catch (error) {
      next(error);
    }
  },
);
export default router;
