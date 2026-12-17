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
    where: { parentTopicId: null },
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
    topics: stage.topics
      .map(({ topic }) => topic)
      .filter((topic) => topic.slug !== stage.slug),
  };
}

router.get("/life-stages", async (_req, res, next) => {
  try {
    const stages = await prisma.lifeStage.findMany({
      orderBy: { title: "asc" },
      select: stageSelect,
    });
    res.json({ data: stages.map(presentStage) });
  } catch (error) {
    next(error);
  }
});

router.get("/life-stages/:slug", async (req, res, next) => {
  try {
    const lifeStage = await prisma.lifeStage.findUnique({
      where: { slug: req.params.slug },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,

        topics: {
          orderBy: [{ sortOrder: "asc" }, { topicId: "asc" }],
          select: {
            topicId: true,
            parentTopicId: true,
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

    const hasScopedHierarchy = lifeStage.topics.some(
      (link) => link.parentTopicId !== null,
    );

    const childrenByParent = new Map();
    let allTopicIds;
    let rootTopicIds;

    function addChild(parentId, childId, sortOrder) {
      if (!childrenByParent.has(parentId)) childrenByParent.set(parentId, []);
      childrenByParent.get(parentId).push({ childId, sortOrder });
    }

    if (hasScopedHierarchy) {
      allTopicIds = lifeStage.topics.map((link) => link.topicId);
      const selectedIds = new Set(allTopicIds);

      rootTopicIds = lifeStage.topics
        .filter((link) => link.parentTopicId === null)
        .map((link) => link.topicId);

      for (const link of lifeStage.topics) {
        if (link.parentTopicId === null) continue;
        if (!selectedIds.has(link.parentTopicId)) continue;

        addChild(link.parentTopicId, link.topicId, link.sortOrder);
      }
    } else {
      rootTopicIds = lifeStage.topics.map((link) => link.topicId);
      const globalLinks = await prisma.topicRelation.findMany({
        select: { parentId: true, childId: true, sortOrder: true },
        orderBy: [{ sortOrder: "asc" }, { childId: "asc" }],
      });

      for (const link of globalLinks) {
        addChild(link.parentId, link.childId, link.sortOrder);
      }
      const reachableIds = new Set(rootTopicIds);
      const queue = [...rootTopicIds];

      for (let index = 0; index < queue.length; index++) {
        const children = childrenByParent.get(queue[index]) || [];

        for (const { childId } of children) {
          if (reachableIds.has(childId)) continue;
          reachableIds.add(childId);
          queue.push(childId);
        }
      }

      allTopicIds = [...reachableIds];
    }

    const [topics, topicContents] = await Promise.all([
      prisma.topic.findMany({
        where: { id: { in: allTopicIds } },
        select: topicSummary,
      }),
      prisma.topicContent.findMany({
        where: {
          topicId: { in: allTopicIds },
          content: { is: { published: true } },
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
              bodyFormat: true,
            },
          },
        },
        orderBy: [{ sortOrder: "asc" }, { contentId: "asc" }],
      }),
    ]);

    const topicsById = new Map(topics.map((topic) => [topic.id, topic]));
    const contentsByTopic = new Map();

    for (const link of topicContents) {
      if (!contentsByTopic.has(link.topicId))
        contentsByTopic.set(link.topicId, []);
      contentsByTopic.get(link.topicId).push(link.content);
    }

    for (const children of childrenByParent.values()) {
      children.sort(
        (a, b) =>
          a.sortOrder - b.sortOrder ||
          (topicsById.get(a.childId)?.title ?? "").localeCompare(
            topicsById.get(b.childId)?.title ?? "",
            "da",
          ),
      );
    }

    function buildTopic(topicId, ancestors = new Set()) {
      if (ancestors.has(topicId)) return null;
      const topic = topicsById.get(topicId);
      if (!topic) return null;

      const nextAncestors = new Set(ancestors);
      nextAncestors.add(topicId);

      const children = (childrenByParent.get(topicId) || [])
        .map(({ childId }) => buildTopic(childId, nextAncestors))
        .filter(Boolean);

      return {
        ...topic,
        contents: contentsByTopic.get(topicId) || [],
        children,
      };
    }
    const topicTree = rootTopicIds
      .filter(
        (topicId) =>
          !hasScopedHierarchy ||
          topicsById.get(topicId)?.slug !== lifeStage.slug,
      )
      .map((topicId) => buildTopic(topicId))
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

router.get("/topics", async (_req, res, next) => {
  try {
    const topics = await prisma.topic.findMany({
      orderBy: { title: "asc" },
      select: topicSummary,
    });
    res.json({ data: topics });
  } catch (error) {
    next(error);
  }
});

router.get("/topics/:slug/tree", async (req, res, next) => {
  try {
    const root = await prisma.topic.findUnique({
      where: { slug: req.params.slug },
      select: topicSummary,
    });

    if (!root) {
      return res.status(404).json({
        message: "Emnet blev ikke fundet",
      });
    }

    const relations = await prisma.topicRelation.findMany({
      select: {
        parentId: true,
        childId: true,
        sortOrder: true,
      },
      orderBy: [{ sortOrder: "asc" }, { childId: "asc" }],
    });

    const childrenByParent = new Map();

    for (const relation of relations) {
      if (!childrenByParent.has(relation.parentId)) {
        childrenByParent.set(relation.parentId, []);
      }

      childrenByParent.get(relation.parentId).push(relation.childId);
    }

    // Find alle underemner, også dem der ligger flere niveauer nede
    const reachableIds = new Set([root.id]);
    const queue = [root.id];

    for (let index = 0; index < queue.length; index++) {
      const children = childrenByParent.get(queue[index]) || [];

      for (const childId of children) {
        if (reachableIds.has(childId)) continue;

        reachableIds.add(childId);
        queue.push(childId);
      }
    }

    const ids = [...reachableIds];

    const [topics, topicContents] = await Promise.all([
      prisma.topic.findMany({
        where: { id: { in: ids } },
        select: topicSummary,
      }),

      prisma.topicContent.findMany({
        where: {
          topicId: { in: ids },
          content: {
            is: { published: true },
          },
        },
        select: {
          topicId: true,
          content: {
            select: {
              id: true,
              title: true,
              slug: true,
              description: true,
              body: true,
              bodyFormat: true,
            },
          },
        },
        orderBy: [{ sortOrder: "asc" }, { contentId: "asc" }],
      }),
    ]);

    const topicsById = new Map(topics.map((topic) => [topic.id, topic]));

    const contentsByTopic = new Map();

    for (const link of topicContents) {
      if (!contentsByTopic.has(link.topicId)) {
        contentsByTopic.set(link.topicId, []);
      }

      contentsByTopic.get(link.topicId).push(link.content);
    }

    function buildTopic(topicId, ancestors = new Set()) {
      if (ancestors.has(topicId)) return null;

      const topic = topicsById.get(topicId);
      if (!topic) return null;

      const nextAncestors = new Set(ancestors);
      nextAncestors.add(topicId);

      const children = (childrenByParent.get(topicId) || [])
        .map((childId) => buildTopic(childId, nextAncestors))
        .filter(Boolean);

      return {
        ...topic,
        contents: contentsByTopic.get(topicId) || [],
        children,
      };
    }

    res.json({
      data: buildTopic(root.id),
    });
  } catch (error) {
    next(error);
  }
});

router.get("/topics/:slug", async (req, res, next) => {
  try {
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
  } catch (error) {
    next(error);
  }
});

router.get("/contents", async (req, res, next) => {
  try {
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
                { body: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { title: "asc" },
      take: 50,
      select: articleSummary,
    });

    const shouldLog = req.query.log === "true";

    if (q.length >= 3 && shouldLog) {
      await prisma.searchLog.create({
        data: {
          query: q.toLowerCase(),
          resultCount: contents.length,
        },
      });
    }

    res.json({ data: contents });
  } catch (error) {
    next(error);
  }
});

router.get("/contents/:slug", async (req, res, next) => {
  try {
    const content = await prisma.content.findFirst({
      where: { slug: req.params.slug, published: true },
      select: {
        ...articleSummary,
        body: true,
        bodyFormat: true,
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
        bodyFormat: content.bodyFormat,
        updatedAt: content.updatedAt,
        sources: content.sources,
        topics: content.topics.map(({ topic }) => topic),
      },
    });
  } catch (error) {
    next(error);
  }
});

// Hent alle kilder fra publicerede artikler
router.get("/sources", async (req, res, next) => {
  try {
    const sources = await prisma.source.findMany({
      where: {
        content: {
          is: {
            published: true,
          },
        },
      },
      select: {
        id: true,
        title: true,
        url: true,
      },
    });

    sources.sort((a, b) =>
      a.title.localeCompare(b.title, "da")
    );

    // Fjern dubletter baseret på URL
    const uniqueSources = [
      ...new Map(
        sources.map((source) => [source.url, source])
      ).values(),
    ];

    res.json({
      data: uniqueSources,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
