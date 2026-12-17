import { CATEGORY_SLUGS } from "./adminArticleOverview.js";

export class PlacementError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function childrenMap(relations) {
  const children = new Map();
  for (const { parentId, childId, sortOrder = 0 } of relations) {
    if (!children.has(parentId)) children.set(parentId, []);
    children.get(parentId).push({ childId, sortOrder });
  }
  for (const siblings of children.values()) {
    siblings.sort((a, b) => a.sortOrder - b.sortOrder || a.childId.localeCompare(b.childId));
  }
  return children;
}

// Brug samme gruppegrænser som artikeloversigten.
export function makePlacementOptions({ topics, lifeStages, topicRelations }) {
  const byId = new Map(topics.map((topic) => [topic.id, topic]));
  const bySlug = new Map(topics.map((topic) => [topic.slug, topic]));
  const categoryRoots = CATEGORY_SLUGS.map((slug) => bySlug.get(slug)).filter(Boolean);
  const boundaries = new Set([
    ...categoryRoots.map((topic) => topic.id),
    ...lifeStages.map((stage) => bySlug.get(stage.slug)?.id).filter(Boolean),
  ]);
  const children = childrenMap(topicRelations);
  const categories = categoryRoots.map((root) => {
    const paths = new Map([[root.id, [root.id]]]);
    const queue = [root.id];
    for (let i = 0; i < queue.length; i++) {
      const current = queue[i];
      for (const { childId } of children.get(current) || []) {
        if (!byId.has(childId) || boundaries.has(childId) || paths.has(childId)) continue;
        paths.set(childId, [...paths.get(current), childId]);
        queue.push(childId);
      }
    }
    const subtopics = [...paths.entries()]
      .filter(([id]) => id !== root.id)
      .map(([id, path]) => ({
        id,
        title: byId.get(id).title,
        label: path.slice(1).map((partId) => byId.get(partId).title).join(" / "),
        path,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, "da"));
    return { id: root.id, title: root.title, slug: root.slug, subtopics };
  });
  return { categories, lifeStages };
}

// Tilføj kun manglende livsfaserelationer. Flyt aldrig eksisterende emner.
export function planLifeStageLinks({
  topics, lifeStages, topicRelations, lifeStageRelations,
  categoryPath, selectedStageIds, newTopicId,
}) {
  const selected = new Set(selectedStageIds);
  const byId = new Map(topics.map((topic) => [topic.id, topic]));
  const parentId = categoryPath.at(-1);
  const children = childrenMap(topicRelations);

  function reachesParent(rootIds) {
    const seen = new Set(rootIds);
    const queue = [...rootIds];
    for (let i = 0; i < queue.length; i++) {
      if (queue[i] === parentId) return true;
      for (const { childId } of children.get(queue[i]) || []) {
        if (seen.has(childId)) continue;
        seen.add(childId);
        queue.push(childId);
      }
    }
    return false;
  }

  const pending = [];

  for (const stage of lifeStages) {
    const links = lifeStageRelations
      .filter((link) => link.lifeStageId === stage.id)
      .map((link) => ({ ...link }));

    // Den offentlige livsfase-route bruger globalt fallback, hvis der ikke
    // er et scoped hierarki. Undgå at ændre synligheden utilsigtet.
    if (
      categoryPath.length > 0 && links.length && !links.some((link) => link.parentTopicId !== null) &&
      (selected.has(stage.id) || reachesParent(links.map((link) => link.topicId)))
    ) {
      throw new PlacementError(
        `Livsfasen "${stage.title}" har ikke et specifikt hierarki. Dens placeringer skal afklares først.`,
        409,
      );
    }

    if (!selected.has(stage.id)) continue;

    const existing = new Map(links.map((link) => [link.topicId, link]));
    const deepestIndex = categoryPath.findLastIndex((id) => existing.has(id));

    // Eksisterende scoped rødder, der matcher selve livsfasens slug,
    // er skjult på jeres offentlige livsfase-route.
    if (deepestIndex >= 0) {
      let current = categoryPath[deepestIndex];
      const seen = new Set();
      while (current !== null) {
        if (seen.has(current) || !existing.has(current)) {
          throw new PlacementError(`Livsfasen "${stage.title}" har et ugyldigt hierarki.`, 409);
        }
        seen.add(current);
        const link = existing.get(current);
        if (link.parentTopicId === null && byId.get(current)?.slug === stage.slug) {
          throw new PlacementError(`Overemnet er skjult i livsfasen "${stage.title}".`, 409);
        }
        current = link.parentTopicId;
      }
    }

    function addLink(topicId, scopedParentId) {
      const maxSortOrder = links
        .filter((link) => link.parentTopicId === scopedParentId)
        .reduce((max, link) => Math.max(max, link.sortOrder ?? 0), -1);
      const link = {
        lifeStageId: stage.id,
        topicId,
        parentTopicId: scopedParentId,
        sortOrder: maxSortOrder + 1,
      };
      links.push(link);
      existing.set(topicId, link);
      pending.push(link);
    }

    let currentParent = deepestIndex >= 0 ? categoryPath[deepestIndex] : null;
    for (const id of categoryPath.slice(deepestIndex + 1)) {
      addLink(id, currentParent);
      currentParent = id;
    }
    addLink(newTopicId, currentParent);
  }

  return pending;
}