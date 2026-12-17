// Disse slugs svarer til categoryIcons i jeres frontend.
export const CATEGORY_SLUGS = [
  "barsel", "oekonomi", "bolig", "boern",
  "forsikringer", "kaeledyr", "rejser-udland", "transport",
];

// Adminens primære placering, når et underemne passer i flere grupper.
// Relationerne i databasen ændres ikke.
const PREFERRED_GROUP = {
  "faelles-budget-og-konti": "oekonomi",
  "rejseforsikring": "rejser-udland",
  "rejse-med-kaeledyr": "rejser-udland",
  "barnets-foerste-sygedag": "boern",
  "huslaan": "bolig",
  "huskoeb": "bolig",
  "indboforsikring": "bolig",
  "boligstoette": "bolig",
  "hvilke-udgifter-er-der-ved-en-bil": "transport",
  "barselsdagpenge-og-oekonomi": "barsel",
  "udgifter-ved-at-have-kaeledyr": "kaeledyr",
  "forsikringer-til-kaeledyr": "kaeledyr",
  "pas-og-rejser-med-kaeledyr": "kaeledyr",
  "praktiksoegning": "studerende",
  "jobsoegning-og-cv": "arbejdsliv",
  "jobsamtale": "arbejdsliv",
};

const compare = (a, b) => a.localeCompare(b, "da");

export function buildAdminArticleOverview({
  topics, lifeStages, topicRelations, lifeStageRelations, articles,
}) {
  const topicsById = new Map(topics.map((topic) => [topic.id, topic]));
  const topicsBySlug = new Map(topics.map((topic) => [topic.slug, topic]));
  const categoryTopics = CATEGORY_SLUGS.map((slug) => topicsBySlug.get(slug))
    .filter(Boolean);

  // Et andet hovedemne eller en livsfase skal ikke sluges af et hovedemnes træ.
  const boundaries = new Set([
    ...categoryTopics.map((topic) => topic.id),
    ...lifeStages.map((stage) => topicsBySlug.get(stage.slug)?.id).filter(Boolean),
  ]);

  function collectPaths(startIds, relations, allowedBoundaryId) {
    const childrenByParent = new Map();

    for (const { parentId, childId, sortOrder = 0 } of relations) {
      if (!childrenByParent.has(parentId)) childrenByParent.set(parentId, []);
      childrenByParent.get(parentId).push({ childId, sortOrder });
    }

    for (const children of childrenByParent.values()) {
      children.sort((a, b) => a.sortOrder - b.sortOrder ||
        compare(topicsById.get(a.childId)?.title || "", topicsById.get(b.childId)?.title || ""));
    }

    const paths = new Map();
    const queue = [];

    function add(id, path) {
      if (!topicsById.has(id) || paths.has(id)) return;
      if (boundaries.has(id) && id !== allowedBoundaryId) return;

      paths.set(id, path);
      queue.push(id);
    }

    for (const id of startIds) add(id, [id]);

    // Besøger kun hvert emne én gang og undgår dermed cirkler.
    for (let i = 0; i < queue.length; i++) {
      const parentId = queue[i];

      for (const { childId } of childrenByParent.get(parentId) || []) {
        add(childId, [...paths.get(parentId), childId]);
      }
    }

    return paths;
  }

  const categoryGroups = categoryTopics.map((topic) => ({
    id: `topic:${topic.id}`,
    kind: "topic",
    slug: topic.slug,
    title: topic.title,
    paths: collectPaths([topic.id], topicRelations, topic.id),
    articles: [],
  }));

  const stageGroups = lifeStages.map((stage) => {
    const stageTopic = topicsBySlug.get(stage.slug);
    const links = lifeStageRelations.filter((link) => link.lifeStageId === stage.id);

    // Brug både de globale relationer og den specifikke livsfases struktur.
    const globalPaths = stageTopic
      ? collectPaths([stageTopic.id], topicRelations, stageTopic.id)
      : new Map();

    const scopedPaths = collectPaths(
      links.filter((link) => link.parentTopicId === null).map((link) => link.topicId),
      links.filter((link) => link.parentTopicId !== null).map((link) => ({
        parentId: link.parentTopicId,
        childId: link.topicId,
        sortOrder: link.sortOrder,
      })),
      stageTopic?.id,
    );

    return {
      id: `stage:${stage.id}`,
      kind: "stage",
      slug: stage.slug,
      title: stage.title,
      paths: new Map([...globalPaths, ...scopedPaths]),
      articles: [],
    };
  });

  const groups = [...categoryGroups, ...stageGroups];
  const unassigned = { id: "unassigned", kind: "unassigned", title: "Uplacerede artikler", articles: [] };

  for (const article of articles) {
    const articleTopics = article.topics.map(({ topic }) => topic);

    const candidates = groups.flatMap((group) =>
      articleTopics
        .filter((topic) => group.paths.has(topic.id))
        .map((topic) => ({
          group,
          topic,
          path: group.paths.get(topic.id),
        })),
    );

    // Hovedemner før livsfaser. Derefter faglig prioritering ved overlap.
    const primaryGroupId = article.primaryCategoryId
        ? `topic:${article.primaryCategoryId}`
        : null;

    candidates.sort((a, b) =>
      Number(a.group.id === primaryGroupId) - Number(b.group.id === primaryGroupId) ||
      Number(b.group.kind === "topic") - Number(a.group.kind === "topic") ||
      Number(PREFERRED_GROUP[b.topic.slug] === b.group.slug) -
        Number(PREFERRED_GROUP[a.topic.slug] === a.group.slug) ||
      a.path.length - b.path.length ||
      compare(a.group.slug, b.group.slug) ||
      compare(a.topic.slug, b.topic.slug),
    );

    const selected = candidates[0];

    let pathIds = selected?.path || [];
    if (selected && topicsById.get(pathIds[0])?.slug === selected.group.slug) {
      pathIds = pathIds.slice(1);
    }

    const { topics: _relations, ...summary } = article;

    (selected?.group || unassigned).articles.push({
      ...summary,
      topicTitle: selected?.topic.title || articleTopics[0]?.title || article.title,
      topicTitles: articleTopics.map((topic) => topic.title),
      path: pathIds.map((id) => topicsById.get(id)?.title).filter(Boolean),
      alternativeGroups: [...new Set(candidates.map(({ group }) => group.title))]
        .filter((title) => title !== selected?.group.title),
    });
  }

  return [...stageGroups, ...categoryGroups, unassigned]
    .filter((group) => group.kind !== "unassigned" || group.articles.length)
    .map(({ paths: _paths, ...group }) => ({
      ...group,
      articles: group.articles.sort((a, b) =>
        compare(a.topicTitle, b.topicTitle) || compare(a.title, b.title) || compare(a.id, b.id),
      ),
    }));
}