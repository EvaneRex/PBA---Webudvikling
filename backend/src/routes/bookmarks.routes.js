import { Router } from "express";
import { Prisma } from "../lib/primsa.js"
import { requireAuth } from "../middleware/auth.middleware.js"

const router = Router();

router.use("/bookmarks", requireAuth);

router.get("/bookmarks", async (req,res,next) => {
    try {
        const userId = req.user.id;

        const [savedTopics, savedArticles] = await Promise.all({
            prisma.favoriteTopic.findMany({
                where: {user.id},
                include: {
                    topic: {
                        select: {
                            id: true,
                            titile: true,
                            slug: true,
                        },
                    },
                    category: {
                        select: {
                            id: true,
                            title: true,
                            slug: true,
                        },
                    },
                },
                orderBy: {createdAt: "desc" },
            }),

            prisma.favorite.findMany({
                where: {userId},
                include, {
                    content: {
                        select: {
                            id: true,
                            title: true,
                            slug: true,
                        },
                    },
                    category:{
                        select: {
                            id: true,
                            title: true,
                            slug: true,
                        },
                    },
                },
            }),
        });

        res.json({
            data: {
                topics: savedTopics.map((favorite) => ({
                    type: "topic",
                    ...favorite.topic,
                    category: favorite.category,
                })),

                articles: savedArticles.map((favorite) => ({
                    type: "article",
                    ...favorite.content,
                    category: favorite.category,
                })),
            },
        });
    } catch (error) {
        next(error)
    }
});

router.post("/bookmarks", async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { type, id, categoryId } = req.body;

    if (
      !["topic", "article"].includes(type) ||
      typeof id !== "string" ||
      !id.trim() ||
      typeof categoryId !== "string" ||
      !categoryId.trim()
    ) {
      return res.status(400).json({
        message: "Ugyldige bogmærkeoplysninger.",
      });
    }

    const category = await prisma.topic.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });

    if (!category) {
      return res.status(404).json({
        message: "Kategorien blev ikke fundet.",
      });
    }

    if (type === "topic") {
      const topic = await prisma.topic.findUnique({
        where: { id },
        select: { id: true },
      });

      if (!topic) {
        return res.status(404).json({
          message: "Underemnet blev ikke fundet.",
        });
      }

      await prisma.favoriteTopic.upsert({
        where: {
          userId_topicId_categoryId: {
            userId,
            topicId: id,
            categoryId,
          },
        },
        create: {
          userId,
          topicId: id,
          categoryId,
        },
        update: {},
      });
    }

    if (type === "article") {
      const article = await prisma.content.findFirst({
        where: {
          id,
          published: true,
        },
        select: { id: true },
      });

      if (!article) {
        return res.status(404).json({
          message: "Artiklen blev ikke fundet.",
        });
      }

      await prisma.favorite.upsert({
        where: {
          userId_contentId: {
            userId,
            contentId: id,
          },
        },
        create: {
          userId,
          contentId: id,
          categoryId,
        },
        update: {
          categoryId,
        },
      });
    }

    res.status(200).json({
      message: "Bogmærket er gemt.",
    });
  } catch (error) {
    next(error);
  }
});

router.delete("/bookmarks", async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { type, id, categoryId } = req.body;

    if (
      !["topic", "article"].includes(type) ||
      typeof id !== "string" ||
      !id.trim()
    ) {
      return res.status(400).json({
        message: "Ugyldige bogmærkeoplysninger.",
      });
    }

    if (type === "topic") {
      if (typeof categoryId !== "string" || !categoryId.trim()) {
        return res.status(400).json({
          message: "Kategori mangler.",
        });
      }

      await prisma.favoriteTopic.deleteMany({
        where: {
          userId,
          topicId: id,
          categoryId,
        },
      });
    }

    if (type === "article") {
      await prisma.favorite.deleteMany({
        where: {
          userId,
          contentId: id,
        },
      });
    }

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;