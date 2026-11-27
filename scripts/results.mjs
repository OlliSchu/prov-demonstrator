import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { COUNTS_CSV, countSteps, countsCsv } from "./counts.mjs";
import { defaultCsvPath, runQuery, writeCsv } from "./query.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

// Lists each competency question with the final graph of its variant.
export function competencyQuestions() {
  const queryDir = path.join(ROOT, "queries");
  return readdirSync(queryDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) =>
      readdirSync(path.join(queryDir, entry.name))
        .filter((name) => name.endsWith(".sparql"))
        .sort()
        .map((name) => ({
          graph: path.join(ROOT, "data", `${entry.name}.ttl`),
          query: path.join(queryDir, entry.name, name),
        })),
    );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const { graph, query } of competencyQuestions()) {
    const output = defaultCsvPath(query);
    writeCsv(output, runQuery(graph, query).csv);
    console.log(`CSV saved to ${path.relative(process.cwd(), output)}`);
  }
  writeCsv(COUNTS_CSV, countsCsv(countSteps()));
  console.log(`CSV saved to ${path.relative(process.cwd(), COUNTS_CSV)}`);
}
