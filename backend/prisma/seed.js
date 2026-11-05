import { readFile } from "node:fs/promises";

const data = JSON.parse(
  await readFile(new URL("./seed-content.json", import.meta.url), "utf8"),
);
const dryRun = process.argv.includes("--dry-run");

function ensureValidData() {
  for (const field of ["lifeStages", "topics", "topicRelations", "lifeStageTopics", "contents"]) {
    if (!Array.isArray(data[field])) throw new Error(`Ugyldigt seed-data: ${field} mangler`);
  }
  if (new Set(data.topics.map((t) => t.slug)).size !== data.topics.length) {
    throw new Error("Der er dubletter i topic-slugs");
  }
  if (new Set(data.contents.map((c) => c.slug)).size !== data.contents.length) {
    throw new Error("Der er dubletter i content-slugs");
  }
  const topicSlugs = new Set(data.topics.map((t) => t.slug));
  const stageSlugs = new Set(data.lifeStages.map((s) => s.slug));
  const graph = new Map();
  for (const { parentSlug, childSlug } of data.topicRelations) {
    if (!topicSlugs.has(parentSlug) || !topicSlugs.has(childSlug)) {
      throw new Error(`Ukendt emneforbindelse: ${parentSlug} -> ${childSlug}`);
    }
    graph.set(parentSlug, [...(graph.get(parentSlug) ?? []), childSlug]);
  }
  for (const { lifeStageSlug, topicSlug } of data.lifeStageTopics) {
    if (!stageSlugs.has(lifeStageSlug) || !topicSlugs.has(topicSlug)) {
      throw new Error(`Ukendt livsfaseforbindelse: ${lifeStageSlug} -> ${topicSlug}`);
    }
  }
  for (const item of data.contents) {
    for (const topicSlug of item.topicSlugs ?? []) {
      if (!topicSlugs.has(topicSlug)) {
        throw new Error(`Ukendt emne for artikel '${item.title}': ${topicSlug}`);
      }
    }
  }
  const visited = new Set();
  const active = new Set();
  function visit(topicSlug) {
    if (active.has(topicSlug)) throw new Error(`Emneforbindelser danner en cirkel ved: ${topicSlug}`);
    if (visited.has(topicSlug)) return;
    active.add(topicSlug);
    for (const child of graph.get(topicSlug) ?? []) visit(child);
    active.delete(topicSlug);
    visited.add(topicSlug);
  }
  for (const topicSlug of topicSlugs) visit(topicSlug);
}

ensureValidData();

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
        title, slug, body, description, published: false,
      })),
      skipDuplicates: true,
    });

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
      sortOrder,
    }));
    const stageRelations = data.lifeStageTopics.map(({ lifeStageSlug, topicSlug, sortOrder }) => ({
      lifeStageId: stages.get(lifeStageSlug),
      topicId: topics.get(topicSlug),
      sortOrder,
    }));
    const topicContents = data.contents.flatMap((item) => item.topicSlugs.map((topicSlug) => ({
      topicId: topics.get(topicSlug),
      contentId: contents.get(item.slug),
      sortOrder: 0,
    })));

    await tx.topicRelation.createMany({ data: topicRelations, skipDuplicates: true });
    await tx.topicLifeStage.createMany({ data: stageRelations, skipDuplicates: true });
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
