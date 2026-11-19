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

