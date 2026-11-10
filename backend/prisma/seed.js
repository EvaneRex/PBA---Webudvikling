import { readFile } from "node:fs/promises";

const data = JSON.parse(
  await readFile(new URL("./seed-content.json", import.meta.url), "utf8"),
);
const dryRun = process.argv.includes("--dry-run");

function ensureValidData() {
  for (const field of ["lifeStages", "topics", "topicRelations", "lifeStageTopics", "contents"]) {
    if (!Array.isArray(data[field])) {
      throw new Error(`Ugyldigt seed-data: ${field} mangler`);
    }
  }
  if (new Set(data.topics.map((topic) => topic.slug)).size !== data.topics.length) {
    throw new Error("Der er dubletter i topic-slugs");
  }
  if (new Set(data.contents.map((content) => content.slug)).size !== data.contents.length) {
    throw new Error("Der er dubletter i content-slugs");
  }
  const topicSlugs = new Set(data.topics.map((topic) => topic.slug));
  const stageSlugs = new Set(data.lifeStages.map((stage) => stage.slug));

  const globalGraph = new Map();

  for (const { parentSlug, childSlug } of data.topicRelations) {
    if (!topicSlugs.has(parentSlug) || !topicSlugs.has(childSlug)) {
      throw new Error(`Ukendt emneforbindelse: ${parentSlug} -> ${childSlug}`);
    }
    globalGraph.set(parentSlug, [...(globalGraph.get(parentSlug) ?? []), childSlug]);
  }

const stageTopicLinks = new Map();

for (const { lifeStageSlug, topicSlug, parentTopicSlug = null } of data.lifeStageTopics) {

  if (!stageSlugs.has(lifeStageSlug) || !topicSlugs.has(topicSlug)) {
    throw new Error(
      `Ukendt livsfaseforbindelse: ${lifeStageSlug} -> ${topicSlug}`
    );
  }

  if (parentTopicSlug !== null && !topicSlugs.has(parentTopicSlug)) {
    throw new Error(
      `Ukendt overemne: ${lifeStageSlug} -> ${parentTopicSlug}`
    );
  }

  if (parentTopicSlug === topicSlug) {
    throw new Error(
      `Et emne kan ikke være sit eget overemne: ${topicSlug}`
    );
  }

  const key = `${lifeStageSlug}:${topicSlug}`;

  if (stageTopicLinks.has(key)) {
    throw new Error(
      `Dublet i livsfaseforbindelser: ${key}`
    );
  }

  stageTopicLinks.set(key, parentTopicSlug);
}

  for (const [key, parentTopicSlug] of stageTopicLinks) {
    if (parentTopicSlug === null) continue
    const lifeStageSlug = key.slice(0, key.indexOf(':'))
    if (!stageTopicLinks.has(`${lifeStageSlug}:${parentTopicSlug}`)) {
      throw new Error(`Overemnet '${parentTopicSlug}' er ikke knyttet til '${lifeStageSlug}'`)
    }
  }

  for (const content of data.contents) {
    for (const topicSlug of content.topicSlugs ?? []) {
      if (!topicSlugs.has(topicSlug)) {
        throw new Error(`Ukendt emne for artikel '${content.title}': ${topicSlug}`)
      }
    }
  }

  function checkCycles(graph, allNodes, description) {
    const visited = new Set();
    const active = new Set();

    function visit(node) {
      if (active.has(node)) throw new Error(`Cirkel i ${description}: ${node}`)
      if (visited.has(node)) return
      active.add(node);
      for (const child of graph.get(node) ?? []) visit(child);
      active.delete(node);
      visited.add(node);
    }

    for (const node of allNodes) visit(node);
  }


  checkCycles(globalGraph, topicSlugs,'emneforbindelser');

  const stageGraph = new Map()
  for (const [key, parentTopicSlug] of stageTopicLinks) {
    if (parentTopicSlug === null) continue
    const lifeStageSlug = key.slice(0, key.indexOf(':'))
    const parentKey = `${lifeStageSlug}:${parentTopicSlug}`
    stageGraph.set(parentKey, [...(stageGraph.get(parentKey) ?? []), key])
  }
  checkCycles(stageGraph, stageTopicLinks.keys(), 'livsfasehierarkier')
}

ensureValidData()


  if (dryRun) {
    console.log("SEED-FORHÅNDSVISNING (ingen databaseændringer):");
    console.log(`Livsfaser: ${data.lifeStages.length}`);
    console.log(`Unikke emner: ${data.topics.length}`);
    console.log(`Unikke artikler: ${data.contents.length}`);
    console.log(`Forbindelser mellem emner: ${data.topicRelations.length}`);
    console.log(`Forbindelser fra livsfaser: ${data.lifeStageTopics.length}`);
    console.log(`Kilder: ${data.contents.reduce((n, c) => n + c.sources.length, 0)}`);
    process.exit(0);
  }

await import("dotenv/config");
const [{ PrismaClient }, { PrismaPg }] = await Promise.all([
  import("@prisma/client"),
  import("@prisma/adapter-pg"),
]);

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL mangler i backend/.env");

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function seed() {
  return prisma.$transaction(async (tx) => {
    await tx.lifeStage.createMany({ data: data.lifeStages, skipDuplicates: true });
    await tx.topic.createMany({ data: data.topics, skipDuplicates: true });
    await tx.content.createMany({
      data: data.contents.map(({ title, slug, body, description }) => ({
        title, slug, body, description, published: true,
      })),
      skipDuplicates: true,
    });

     await tx.content.updateMany({
      where: { slug: { in: data.contents.map((content) => content.slug) } },
      data: { published: true },
    })

    const stageRows = await tx.lifeStage.findMany({
      where: { slug: { in: data.lifeStages.map((item) => item.slug) } },
      select: { id: true, slug: true },
    });
    const topicRows = await tx.topic.findMany({
      where: { slug: { in: data.topics.map((item) => item.slug) } },
      select: { id: true, slug: true },
    });
    const contentRows = await tx.content.findMany({
      where: { slug: { in: data.contents.map((item) => item.slug) } },
      select: { id: true, slug: true },
    });

    const stages = new Map(stageRows.map((row) => [row.slug, row.id]));
    const topics = new Map(topicRows.map((row) => [row.slug, row.id]));
    const contents = new Map(contentRows.map((row) => [row.slug, row.id]));

    if (stages.size !== data.lifeStages.length ||
        topics.size !== data.topics.length ||
        contents.size !== data.contents.length) {
      throw new Error("Kunne ikke finde alle indsatte rækker i databasen");
    }

    const topicRelations = data.topicRelations.map(({ parentSlug, childSlug, sortOrder }) => ({
      parentId: topics.get(parentSlug),
      childId: topics.get(childSlug),
      sortOrder: sortOrder ?? 0,
    }));
    const stageRelations = data.lifeStageTopics.map(({ lifeStageSlug, topicSlug, parentTopicSlug = null, sortOrder }) => ({
      lifeStageId: stages.get(lifeStageSlug),
      topicId: topics.get(topicSlug),
      parentTopicId: parentTopicSlug ? topics.get(parentTopicSlug) : null,
      sortOrder: sortOrder ?? 0,
    }));
    const topicContents = data.contents.flatMap((item) =>
  (item.topicSlugs ?? []).map((topicSlug) => ({
    topicId: topics.get(topicSlug),
    contentId: contents.get(item.slug),
    sortOrder: 0,
  }))
);

    await tx.topicRelation.createMany({ data: topicRelations, skipDuplicates: true });

    for (const relation of stageRelations) {
      await tx.topicLifeStage.upsert({
        where: {
          lifeStageId_topicId: {
            lifeStageId: relation.lifeStageId,
            topicId: relation.topicId,
          },
        },
        create: relation,
        update: {
          parentTopicId: relation.parentTopicId,
          sortOrder: relation.sortOrder,
        },
      })
    }

    await tx.topicContent.createMany({ data: topicContents, skipDuplicates: true });

    const existingSources = await tx.source.findMany({
      where: { contentId: { in: [...contents.values()] } },
      select: { contentId: true, url: true },
    });
    const knownSources = new Set(existingSources.map(({ contentId, url }) =>
      JSON.stringify([contentId, url])));
    const sourcesToCreate = [];

    for (const article of data.contents) {
      const contentId = contents.get(article.slug);
      for (const source of article.sources ?? []) {
        const key = JSON.stringify([contentId, source.url]);
        if (knownSources.has(key)) continue;
        knownSources.add(key);
        sourcesToCreate.push({ title: source.title, url: source.url, contentId });
      }
    }
    if (sourcesToCreate.length) {
      await tx.source.createMany({ data: sourcesToCreate, skipDuplicates: true });
    }

    return {
      stages: stages.size,
      topics: topics.size,
      contents: contents.size,
      topicRelations: topicRelations.length,
      stageRelations: stageRelations.length,
      topicContents: topicContents.length,
      newSources: sourcesToCreate.length,
    };
  }, { maxWait: 10_000, timeout: 120_000 });
}

try {
  const result = await seed();
  console.log(`Færdig: ${result.stages} livsfaser, ${result.topics} emner, ${result.contents} artikler.`);
  console.log(`${result.topicRelations} emneforbindelser, ${result.stageRelations} livsfaseforbindelser, ${result.topicContents} artikelkoblinger.`);
  console.log(`Nye kildehenvisninger: ${result.newSources}`);
  console.log("Eksisterende artikler er ikke blevet overskrevet; ingen poster er slettet.");
} catch (error) {
  console.error("Seed kunne ikke gennemføres:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
