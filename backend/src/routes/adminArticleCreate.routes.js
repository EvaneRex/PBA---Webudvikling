import { Router } from "express";
import { randomUUID } from "node:crypto";
import { prisma } from "../lib/prisma.js";
import {
  requireAuth,
  requireAdmin,
  requireAdminOrEditor,
} from "../middleware/auth.middleware.js";
import { validateArticleInput } from "../lib/adminArticleValidation.js";
import {
  makePlacementOptions,
  planLifeStageLinks,
  PlacementError,
} from "../lib/adminArticlePlacement.js";

const router = Router();
const topicSummary = { id: true, title: true, slug: true };

async function readPlacementData(db) {
  const [topics, lifeStages, topicRelations] = await Promise.all([
    db.topic.findMany({ select: topicSummary }),
    db.lifeStage.findMany({ select: topicSummary, orderBy: { title: "asc" } }),
    db.topicRelation.findMany({
      select: { parentId: true, childId: true, sortOrder: true },
    }),
  ]);
  return { topics, lifeStages, topicRelations };
}

function slugify(title) {
  return (
    title
      .toLocaleLowerCase("da-DK")
      .replace(/æ/g, "ae")
      .replace(/ø/g, "oe")
      .replace(/å/g, "aa")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 100)
      .replace(/-+$/g, "") || "artikel"
  );
}

async function makeUniqueSlug(tx, title) {
  const base = slugify(title);
  let slug = base;
  while (
    (await tx.topic.findUnique({ where: { slug }, select: { id: true } })) ||
    (await tx.content.findUnique({
      where: { slug: `artikel-${slug}` },
      select: { id: true },
    }))
  ) {
    slug = `${base}-${randomUUID().slice(0, 8)}`;
  }
  return slug;
}

// Valgmuligheder til oprettelsesformularen.
router.get(
  "/admin/article-options",
  requireAuth,
  requireAdminOrEditor,
  async (_req, res, next) => {
    try {
      const data = await readPlacementData(prisma);
      const { categories, lifeStages } = makePlacementOptions(data);
      res.json({
        data: {
          categories: categories.map((category) => ({
            ...category,
            subtopics: category.subtopics.map(
              ({ path: _path, ...subtopic }) => subtopic,
            ),
          })),
          lifeStages,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

// Opret ny artikel og dens relationer i én transaktion.
router.post(
  "/admin/articles",
  requireAuth,
  requireAdminOrEditor,
  async (req, res, next) => {
    try {
      const validation = validateArticleInput(req.body);
      if (validation.error)
        return res.status(400).json({ message: validation.error });

      const {
        categoryId = null,
        subtopicId = null,
        lifeStageIds = [],
      } = req.body;

      // Maksimalt én kategori
      if (
        categoryId !== null &&
        (typeof categoryId !== "string" || !categoryId.trim())
      ) {
        return res.status(400).json({
          message: "Der kan maksimalt vælges én kategori",
        });
      }

      // Validering af underemne
      if (
        subtopicId !== null &&
        (typeof subtopicId !== "string" || !subtopicId.trim())
      ) {
        return res.status(400).json({
          message: "Ugyldigt underemne",
        });
      }

      // Validering af livsfaser
      if (
        !Array.isArray(lifeStageIds) ||
        lifeStageIds.some((id) => typeof id !== "string" || !id.trim())
      ) {
        return res.status(400).json({
          message: "Ugyldige livsfaser",
        });
      }

      const selectedStageIds = [...new Set(lifeStageIds)];

      // Mindst én placering er påkrævet
      if (!categoryId && selectedStageIds.length === 0) {
        return res.status(400).json({
          message: "Vælg mindst én kategori eller livsfase",
        });
      }

      // Et underemne kræver en kategori
      if (subtopicId && !categoryId) {
        return res.status(400).json({
          message: "Du skal vælge en kategori for at vælge et underemne",
        });
      }

      const {
        sources,
        expectedUpdatedAt: _version,
        ...fields
      } = validation.data;

      const article = await prisma.$transaction(
        async (tx) => {
          const data = await readPlacementData(tx);
          const options = makePlacementOptions(data);
          const category = categoryId
            ? options.categories.find((item) => item.id === categoryId)
            : null;
          if (categoryId && !category) {
            throw new PlacementError("Den valgte kategori findes ikke");
          }

          const subtopic = subtopicId
            ? category?.subtopics.find((item) => item.id === subtopicId)
            : null;
          if (subtopicId && !subtopic) {
            throw new PlacementError(
              "Underemnet tilhører ikke den valgte kategori",
            );
          }
          if (
            selectedStageIds.some(
              (id) => !data.lifeStages.some((stage) => stage.id === id),
            )
          ) {
            throw new PlacementError("En eller flere livsfaser findes ikke");
          }

          const categoryPath = category ? subtopic?.path || [category.id] : [];
          const parentId = categoryPath.at(-1);
          const slug = await makeUniqueSlug(tx, fields.title);
          const newTopicId = randomUUID();
          const lifeStageRelations = await tx.topicLifeStage.findMany({
            select: {
              lifeStageId: true,
              topicId: true,
              parentTopicId: true,
              sortOrder: true,
            },
          });

          const stageLinks = planLifeStageLinks({
            ...data,
            lifeStageRelations,
            categoryPath,
            selectedStageIds,
            newTopicId,
          });

          const sortOrder =
            data.topicRelations
              .filter((relation) => relation.parentId === parentId)
              .reduce(
                (max, relation) => Math.max(max, relation.sortOrder ?? 0),
                -1,
              ) + 1;

          // Nyt Topic for hver ny artikel, så valgte livsfaser ikke ændrer eksisterende artiklers placeringer.
          await tx.topic.create({
            data: { id: newTopicId, title: fields.title, slug },
          });

          if (parentId) {
            await tx.topicRelation.create({
              data: { parentId, childId: newTopicId, sortOrder },
            });
          }

          const content = await tx.content.create({
            data: {
              ...fields,
              slug: `artikel-${slug}`,
              primaryCategoryId: category?.id ?? null,
              bodyFormat: "MANUAL",
            },
            select: { id: true, title: true, updatedAt: true },
          });

          await tx.topicContent.create({
            data: { topicId: newTopicId, contentId: content.id, sortOrder: 0 },
          });

          if (stageLinks.length)
            await tx.topicLifeStage.createMany({ data: stageLinks });

          if (sources.length) {
            await tx.source.createMany({
              data: sources.map((source) => ({
                ...source,
                contentId: content.id,
              })),
            });
          }

          await tx.securityLog.create({
            data: {
              userId: req.user.id,
              email: req.user.email,
              action: "ARTICLE_CREATED_BY_ADMIN",
              status: "GENNEMFØRT",
              severity: "INFO",
              ipAddress: req.ip,
              route: req.originalUrl,
            },
          });

          return content;
        },
        { isolationLevel: "Serializable" },
      );

      res.status(201).json({ message: "Artiklen er oprettet", data: article });
    } catch (error) {
      if (error instanceof PlacementError) {
        return res.status(error.status).json({ message: error.message });
      }
      if (error.code === "P2002" || error.code === "P2034") {
        return res.status(409).json({
          message:
            "Indholdet blev ændret samtidig. Prøv at oprette artiklen igen.",
        });
      }
      next(error);
    }
  },
);

export default router;
