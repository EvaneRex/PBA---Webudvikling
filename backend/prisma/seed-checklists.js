import "dotenv/config";
import { readFile } from "node:fs/promises";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const definitions = JSON.parse(
  await readFile(new URL("./seed-checklists.json", import.meta.url), "utf8"),
);
const dryRun = process.argv.includes("--dry-run");

const slugs = new Set();
for (const definition of definitions) {
  if (!definition.slug || slugs.has(definition.slug))
    throw new Error(`Dublet/manglende checklist-slug: ${definition.slug}`);
  slugs.add(definition.slug);
  if (Boolean(definition.lifeStageSlug) === Boolean(definition.topicSlug))
    throw new Error(
      `En tjekliste skal høre til præcis én type: ${definition.slug}`,
    );
  if (!Array.isArray(definition.items) || !definition.items.length)
    throw new Error(`Ingen punkter: ${definition.slug}`);
  const keys = definition.items.map((item) => item.key);
  if (keys.some((key) => !key) || new Set(keys).size !== keys.length)
    throw new Error(`Dublet/manglende punkt-key: ${definition.slug}`);
}

if (dryRun) {
  process.exit(0);
}

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL mangler");
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

try {
  await prisma.$transaction(
    async (tx) => {
      for (const definition of definitions) {
        const lifeStage = definition.lifeStageSlug
          ? await tx.lifeStage.findUnique({
              where: { slug: definition.lifeStageSlug },
              select: { id: true },
            })
          : null;
        const topic = definition.topicSlug
          ? await tx.topic.findUnique({
              where: { slug: definition.topicSlug },
              select: { id: true },
            })
          : null;
        if (definition.lifeStageSlug && !lifeStage)
          throw new Error(`Ukendt livsfase: ${definition.lifeStageSlug}`);
        if (definition.topicSlug && !topic)
          throw new Error(`Ukendt emne: ${definition.topicSlug}`);

        const checklist = await tx.checklist.upsert({
          where: { slug: definition.slug },
          create: {
            slug: definition.slug,
            title: definition.title,
            lifeStageId: lifeStage?.id ?? null,
            topicId: topic?.id ?? null,
          },
          update: {
            title: definition.title,
            lifeStageId: lifeStage?.id ?? null,
            topicId: topic?.id ?? null,
          },
          select: { id: true },
        });
        for (const [sortOrder, item] of definition.items.entries()) {
          await tx.checklistItem.upsert({
            where: {
              checklistId_key: { checklistId: checklist.id, key: item.key },
            },
            create: {
              checklistId: checklist.id,
              key: item.key,
              text: item.text,
              sortOrder,
            },
            update: { text: item.text, sortOrder },
          });
        }
      }
    },
    { maxWait: 10000, timeout: 120000 },
  );
} catch (error) {
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
