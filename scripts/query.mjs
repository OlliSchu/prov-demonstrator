import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Store } from "oxigraph";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const QUERY_DIR = path.join(ROOT, "queries");
const RESULTS_DIR = path.join(ROOT, "results");

// queries/direct/cq-p1-current.sparql -> results/direct/cq-p1-current.csv
export function defaultCsvPath(queryPath) {
  const relative = path.relative(QUERY_DIR, path.resolve(queryPath));
  const name = relative.startsWith("..") ? path.basename(queryPath) : relative;
  return path.join(RESULTS_DIR, name.replace(/\.sparql$/, ".csv"));
}

// Runs a SELECT query on a Turtle graph in an in-memory store. Returns the
// rows for the terminal and the result in the SPARQL 1.1 CSV format.
export function runQuery(graphPath, queryPath) {
  const store = new Store();
  store.load(readFileSync(graphPath, "utf8"), { format: "text/turtle" });
  const query = readFileSync(queryPath, "utf8");
  const { head, results } = JSON.parse(
    store.query(query, { results_format: "application/sparql-results+json" }),
  );
  if (!results) throw new Error("CSV export requires a SPARQL SELECT query.");
  const rows = results.bindings.map((binding) =>
    Object.fromEntries(
      head.vars.map((name) => [name, termText(binding[name])]),
    ),
  );
  const csv = store.query(query, { results_format: "text/csv" });
  return { columns: head.vars, rows, csv };
}

function termText(term) {
  if (!term) return "";
  if (term.type === "triple") {
    const { subject, predicate, object } = term.value;
    return `<<( ${termText(subject)} ${termText(predicate)} ${termText(object)} )>>`;
  }
  return term.value;
}

export function writeCsv(csvPath, csv) {
  mkdirSync(path.dirname(csvPath), { recursive: true });
  writeFileSync(csvPath, csv);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [graphPath, queryPath, csvPath, ...extra] = process.argv.slice(2);
  if (!graphPath || !queryPath || extra.length) {
    console.error(
      "Usage: npm run query -- <graph.ttl> <query.sparql> [result.csv]",
    );
    process.exit(1);
  }
  try {
    const { columns, rows, csv } = runQuery(graphPath, queryPath);
    const output = csvPath ?? defaultCsvPath(queryPath);
    writeCsv(output, csv);
    console.table(rows, columns);
    console.log(`CSV saved to ${path.relative(process.cwd(), output)}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
