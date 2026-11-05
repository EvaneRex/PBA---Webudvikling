import { Router } from "express";
import { prisma } from "../lib/prisma.js";

const router = Router();

const topicSummary = {
  id: true,
  title: true,
  slug: true,
  description: true,
};

const articleSummary = {
  id: true,
  title: true,
  slug: true,
  description: true,
};

const stageSelect = {
  id: true,
  title: true,
  slug: true,
  description: true,
  topics: {
    orderBy: { sortOrder: "asc" },
    select: { topic: { select: topicSummary } },
  },
};

function presentStage(stage) {
  return {
    id: stage.id,
    title: stage.title,
    slug: stage.slug,
    description: stage.description,
    topics: stage.topics.map(({ topic }) => topic),
  };
}

// GET /api/life-stages
// De fem livsfaser, hver med de emner som er koblet direkte til den.
router.get("/life-stages", async (_req, res) => {
  const stages = await prisma.lifeStage.findMany({
    orderBy: { title: "asc" },
    select: stageSelect,
  });

  res.json({ data: stages.map(presentStage) });
});

// GET /api/life-stages/studerende
router.get("/life-stages/:slug", async (req, res) => {
  const stage = await prisma.lifeStage.findUnique({
    where: { slug: req.params.slug },
    select: stageSelect,
  });

  if (!stage)
    return res.status(404).json({ message: "Livsfasen blev ikke fundet" });
  res.json({ data: presentStage(stage) });
});

// GET /api/topics
router.get("/topics", async (_req, res) => {
  const topics = await prisma.topic.findMany({
    orderBy: { title: "asc" },
    select: topicSummary,
  });

  res.json({ data: topics });
});

// GET /api/topics/bolig
// Samme underemne kan vises under flere overemner uden at kopiere teksten.
router.get("/topics/:slug", async (req, res) => {
  const topic = await prisma.topic.findUnique({
    where: { slug: req.params.slug },
    select: {
      ...topicSummary,
      childRelations: {
        orderBy: { sortOrder: "asc" },
        select: { child: { select: topicSummary } },
      },
      parentRelations: {
        select: { parent: { select: topicSummary } },
      },
      contents: {
        where: { content: { is: { published: true } } },
        orderBy: { sortOrder: "asc" },
        select: { content: { select: articleSummary } },
      },
    },
  });

  if (!topic)
    return res.status(404).json({ message: "Emnet blev ikke fundet" });

  res.json({
    data: {
      id: topic.id,
      title: topic.title,
      slug: topic.slug,
      description: topic.description,
      subtopics: topic.childRelations.map(({ child }) => child),
      parents: topic.parentRelations.map(({ parent }) => parent),
      articles: topic.contents.map(({ content }) => content),
    },
  });
});

// GET /api/contents?q=bolig
// Kun publicerede artikler sendes til besøgende.
router.get("/contents", async (req, res) => {
  const q =
    typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
  const contents = await prisma.content.findMany({
    where: {
      published: true,
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { title: "asc" },
    take: 50,
    select: articleSummary,
  });

  res.json({ data: contents });
});

// GET /api/contents/artikel-boligstoette
router.get("/contents/:slug", async (req, res) => {
  const content = await prisma.content.findFirst({
    where: { slug: req.params.slug, published: true },
    select: {
      ...articleSummary,
      body: true,
      updatedAt: true,
      sources: { select: { title: true, url: true } },
      topics: { select: { topic: { select: topicSummary } } },
    },
  });

  if (!content)
    return res.status(404).json({ message: "Artiklen blev ikke fundet" });

  res.json({
    data: {
      id: content.id,
      title: content.title,
      slug: content.slug,
      description: content.description,
      body: content.body,
      updatedAt: content.updatedAt,
      sources: content.sources,
      topics: content.topics.map(({ topic }) => topic),
    },
  });
});

export default router;
