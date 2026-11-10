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

router.get("/life-stages", async (_req, res) => {
  const stages = await prisma.lifeStage.findMany({
    orderBy: { title: "asc" },
    select: stageSelect,
  });

  res.json({ data: stages.map(presentStage) });
});

router.get("/life-stages/:slug", async (req, res, next) => {
  try {
    const { slug } = req.params;

    const lifeStage = await prisma.lifeStage.findUnique({
      where: { slug },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,

        topics: {
          orderBy: {
            sortOrder: "asc",
          },
          select: {
            topicId: true,
            sortOrder: true,
          },
        },
      },
    });

    if (!lifeStage) {
      return res.status(404).json({
        message: "Livsfasen blev ikke fundet",
      });
    }

    const topicRelations = await prisma.topicRelation.findMany({
      select: {
        parentId: true,
        childId: true,
        sortOrder: true,
      },
      orderBy: [
        { sortOrder: "asc" },
        { childId: "asc" },
      ],
    });

    const childrenByParent = new Map();

    for (const relation of topicRelations) {
      if (!childrenByParent.has(relation.parentId)) {
        childrenByParent.set(relation.parentId, []);
      }

      childrenByParent.get(relation.parentId).push(relation);
    }

    const rootTopicIds = lifeStage.topics.map(
      (relation) => relation.topicId
    );

    const reachableIds = new Set(rootTopicIds);
    const queue = [...rootTopicIds];

    for (let index = 0; index < queue.length; index++) {
      const topicId = queue[index];
      const children = childrenByParent.get(topicId) || [];

      for (const relation of children) {
        if (!reachableIds.has(relation.childId)) {
          reachableIds.add(relation.childId);
          queue.push(relation.childId);
        }
      }
    }

    const allTopicIds = [...reachableIds];

    const topics = await prisma.topic.findMany({
      where: {
        id: {
          in: allTopicIds,
        },
      },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
      },
    });

    const topicContents = await prisma.topicContent.findMany({
      where: {
        topicId: {
          in: allTopicIds,
        },
        content: {
          is: {
            published: true,
          },
        },
      },
      select: {
        topicId: true,
        sortOrder: true,

        content: {
          select: {
            id: true,
            title: true,
            slug: true,
            description: true,
            body: true,
          },
        },
      },
      orderBy: [
        { sortOrder: "asc" },
        { contentId: "asc" },
      ],
    });

    const topicsById = new Map(
      topics.map((topic) => [topic.id, topic])
    );

    const contentsByTopic = new Map();

    for (const relation of topicContents) {
      if (!contentsByTopic.has(relation.topicId)) {
        contentsByTopic.set(relation.topicId, []);
      }

      contentsByTopic
        .get(relation.topicId)
        .push(relation.content);
    }
    function buildTopic(topicId, ancestors = new Set()) {
      // Beskyt mod cirkulære relationer
      if (ancestors.has(topicId)) {
        return null;
      }

      const topic = topicsById.get(topicId);

      if (!topic) {
        return null;
      }

      const nextAncestors = new Set(ancestors);
      nextAncestors.add(topicId);

      const relations = childrenByParent.get(topicId) || [];

      const children = relations
        .map((relation) =>
          buildTopic(relation.childId, nextAncestors)
        )
        .filter(Boolean);

      return {
        ...topic,
        contents: contentsByTopic.get(topicId) || [],
        children,
      };
    }

    const topicTree = lifeStage.topics
      .map((relation) => buildTopic(relation.topicId))
      .filter(Boolean);

    res.json({
      data: {
        id: lifeStage.id,
        title: lifeStage.title,
        slug: lifeStage.slug,
        description: lifeStage.description,
        topics: topicTree,
      },
    });

  } catch (error) {
    next(error);
  }
});

router.get("/topics", async (_req, res) => {
  const topics = await prisma.topic.findMany({
    orderBy: { title: "asc" },
    select: topicSummary,
  });

  res.json({ data: topics });
});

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

router.get("/life-stages/:slug", async (req, res, next) => {
  try {
    const { slug } = req.params;

    const lifeStage = await prisma.lifeStage.findUnique({
      where: { slug },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
      },
    });

    if (!lifeStage) {
      return res.status(404).json({
        message: "Livsfasen blev ikke fundet",
      });
    }

    const topicLinks = await prisma.topicLifeStage.findMany({
      where: {
        lifeStageId: lifeStage.id,
      },
      select: {
        topicId: true,
      },
    });

    const topicIds = [
      ...new Set(topicLinks.map((link) => link.topicId)),
    ];

    const topics = await prisma.topic.findMany({
      where: {
        id: {
          in: topicIds,
        },
      },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
      },
      orderBy: {
        title: "asc",
      },
    });

    const contentLinks = await prisma.contentTopic.findMany({
      where: {
        topicId: {
          in: topicIds,
        },
      },
      select: {
        topicId: true,
        contentId: true,
      },
    });

    const contentIds = [
      ...new Set(contentLinks.map((link) => link.contentId)),
    ];

    // 5. Hent artiklerne
    const contents = await prisma.content.findMany({
      where: {
        id: {
          in: contentIds,
        },
      },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        body: true,
      },
    });


    const contentById = new Map(
      contents.map((content) => [content.id, content])
    );

    const contentsByTopic = new Map(
      topicIds.map((id) => [id, []])
    );

    for (const link of contentLinks) {
      const content = contentById.get(link.contentId);

      if (content) {
        contentsByTopic.get(link.topicId)?.push(content);
      }
    }

    const topicsWithContents = topics.map((topic) => ({
      ...topic,
      contents: (contentsByTopic.get(topic.id) || []).sort(
        (a, b) => a.title.localeCompare(b.title, "da")
      ),
    }));

    res.json({
      data: {
        ...lifeStage,
        topics: topicsWithContents,
      },
    });

  } catch (error) {
    next(error);
  }
});

export default router;
