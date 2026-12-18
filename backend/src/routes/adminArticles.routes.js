import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import {
  requireAuth,
  requireAdminOrEditor,
} from "../middleware/auth.middleware.js";
import { buildAdminArticleOverview } from "../lib/adminArticleOverview.js";
import { validateArticleInput } from "../lib/adminArticleValidation.js";

const router = Router();
const topicSummary = { id: true, title: true, slug: true };
const articleSummary = {
  id: true,
  title: true,
  slug: true,
  published: true,
  updatedAt: true,  
  primaryCategoryId: true,
  topics: { select: { topic: { select: topicSummary } } },
};

// Artikeloversigt – både publicerede artikler og kladder.
router.get(
  "/admin/articles",
  requireAuth,
  requireAdminOrEditor,
  async (_req, res, next) => {
    try {
      const [topics, lifeStages, topicRelations, lifeStageRelations, articles] =
        await prisma.$transaction([
          prisma.topic.findMany({ select: topicSummary }),
          prisma.lifeStage.findMany({
            select: topicSummary,
            orderBy: { title: "asc" },
          }),
          prisma.topicRelation.findMany({
            select: { parentId: true, childId: true, sortOrder: true },
          }),
          prisma.topicLifeStage.findMany({
            select: {
              lifeStageId: true,
              topicId: true,
              parentTopicId: true,
              sortOrder: true,
            },
            orderBy: [{ sortOrder: "asc" }, { topicId: "asc" }],
          }),
          prisma.content.findMany({ select: articleSummary }),
        ]);

      res.json({
        data: buildAdminArticleOverview({
          topics,
          lifeStages,
          topicRelations,
          lifeStageRelations,
          articles,
        }),
      });
    } catch (error) {
      next(error);
    }
  },
);

// Søg efter underemnets titel, aldrig efter brødtekst eller beskrivelse.
router.get(
  "/admin/articles/search",
  requireAuth,
  requireAdminOrEditor,
  async (req, res, next) => {
    try {
      const q =
        typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
      if (!q) return res.json({ data: [] });

      const articles = await prisma.content.findMany({
        where: {
          topics: {
            some: {
              topic: { is: { title: { contains: q, mode: "insensitive" } } },
            },
          },
        },
        orderBy: { title: "asc" },
        select: articleSummary,
      });

      res.json({ data: articles });
    } catch (error) {
      next(error);
    }
  },
);

// Hent den originale artikel – id'et er Content.id.
router.get(
  "/admin/articles/:id",
  requireAuth,
  requireAdminOrEditor,
  async (req, res, next) => {
    try {
      const article = await prisma.content.findUnique({
        where: { id: req.params.id },
        select: {
          id: true,
          title: true,
          slug: true,
          description: true,
          body: true, 
          bodyFormat: true,
          published: true,
          createdAt: true,
          updatedAt: true,
          sources: { select: { id: true, title: true, url: true } },
          topics: {
            select: {
              topic: {
                select: {
                  ...topicSummary,
                  parentRelations: {
                    select: { parent: { select: topicSummary } },
                  },
                  lifeStages: {
                    select: {
                      lifeStage: { select: topicSummary },
                      parentTopicId: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (!article)
        return res.status(404).json({ message: "Artiklen blev ikke fundet" });
      res.json({ data: article });
    } catch (error) {
      next(error);
    }
  },
);

// Opdatér indholdet på den originale artikel (ikke dens emnerelationer).
router.patch(
  "/admin/articles/:id",
  requireAuth,
  requireAdminOrEditor,
  async (req, res, next) => {
    try {
      const validation = validateArticleInput(req.body, {
        requireVersion: true,
      });

      if (validation.error) {
        return res.status(400).json({ message: validation.error });
      }

      const { sources, expectedUpdatedAt, ...fields } = validation.data;
      const id = req.params.id;

      const updated = await prisma.$transaction(async (tx) => {
        // Beskyt mod at overskrive en anden admins nyere ændringer.
        const previousArticle = await tx.content.findUnique({
            where: { id },
            select: {
                title: true,
                slug: true,
            },
        });

            if (!previousArticle) return null;
        const result = await tx.content.updateMany({
          where: { id, updatedAt: expectedUpdatedAt },
          data: fields,
        });

        if (result.count === 0) return null;        

        await tx.topic.updateMany({
        where: {
            contents: {
            some: { contentId: id },
            every: { contentId: id },
            },

            childRelations: {
            none: {},
            },

            OR: [
            {
                slug: previousArticle.slug.replace(/^artikel-/, ""),
            },
            {
                title: previousArticle.title,
                lifeStageChildren: {
                none: {},
                },
            },
            ],
        },

        data: {
            title: fields.title,
        },
        });

        // Fjern kun kilder, der ikke længere er i formularen.
        await tx.source.deleteMany({
          where: {
            contentId: id,
            ...(sources.length
              ? { url: { notIn: sources.map((source) => source.url) } }
              : {}),
          },
        });

        for (const source of sources) {
          await tx.source.upsert({
            where: {
              contentId_url: { contentId: id, url: source.url },
            },
            create: {
              contentId: id,
              ...source,
            },
            update: { title: source.title },
          });
        }

        // Log den administrative ændring sammen med selve opdateringen.
        await tx.securityLog.create({
          data: {
            userId: req.user.id,
            email: req.user.email,
            action: "ARTICLE_UPDATED_BY_ADMIN",
            status: "GENNEMFØRT",
            severity: "INFO",
            ipAddress: req.ip,
            route: req.originalUrl,
          },
        });

        return tx.content.findUnique({
          where: { id },
          select: { id: true, title: true, updatedAt: true },
        });
      });

      if (!updated) {
        return res.status(409).json({
          message:
            "Artiklen er blevet ændret eller slettet. Hent den igen, og kontrollér ændringerne.",
        });
      }

      res.json({
        message: "Artiklen er opdateret",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
