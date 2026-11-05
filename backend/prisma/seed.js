import { readFile } from "node:fs/promises";

const data = JSON.parse(
  await readFile(new URL("./seed-content.json", import.meta.url), "utf8"),
);
const dryRun = process.argv.includes("--dry-run");