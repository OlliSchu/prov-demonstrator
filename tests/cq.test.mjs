import assert from "node:assert/strict";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

import { Store } from "oxigraph";

const ROOT = path.resolve(import.meta.dirname, "..");
const QUERY_DIR = path.join(ROOT, "queries");
const DATA_DIR = path.join(ROOT, "data");

// Keep the existing text format for the expected rows.
function termText(term) {
  switch (term.termType) {
    case "NamedNode":
      return term.value;
    case "Literal":
      return term.datatype.value ===
        "http://www.w3.org/2001/XMLSchema#string" || term.language
        ? term.value
        : `${term.value}^^${term.datatype.value}`;
    case "Quad":
      return `<<( ${nested(term.subject)} ${nested(term.predicate)} ${nested(term.object)} )>>`;
    default:
      return `${term.termType}:${term.value}`;
  }
}

function nested(term) {
  if (term.termType === "NamedNode") return `<${term.value}>`;
  if (term.termType === "Literal")
    return `"${term.value}"^^<${term.datatype.value}>`;
  return termText(term);
}

test("competency questions CQ-P1 to CQ-P4", async (t) => {
  const datasets = (await readdir(QUERY_DIR, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  assert.ok(datasets.length > 0, "No query folders found");

  for (const dataset of datasets) {
    const store = new Store();
    store.load(await readFile(path.join(DATA_DIR, `${dataset}.ttl`), "utf8"), {
      format: "text/turtle",
    });
    const queryFiles = (await readdir(path.join(QUERY_DIR, dataset)))
      .filter((name) => name.endsWith(".sparql"))
      .sort();

    for (const queryFile of queryFiles) {
      await t.test(`${dataset}/${queryFile}`, async () => {
        const query = await readFile(
          path.join(QUERY_DIR, dataset, queryFile),
          "utf8",
        );
        const rows = store
          .query(query)
          .map((binding) =>
            Object.fromEntries(
              [...binding].map(([variable, term]) => [
                variable,
                termText(term),
              ]),
            ),
          );

        const expectedPath = path.join(
          QUERY_DIR,
          dataset,
          queryFile.replace(/\.sparql$/, ".expected.json"),
        );
        if (process.env.CQ_UPDATE === "1") {
          await writeFile(expectedPath, `${JSON.stringify(rows, null, 2)}\n`);
        }
        const expected = JSON.parse(await readFile(expectedPath, "utf8"));
        // Some queries have no ORDER BY, so the comparison ignores row order.
        const key = (row) => JSON.stringify(Object.entries(row).sort());
        assert.deepEqual(rows.map(key).sort(), expected.map(key).sort());
      });
    }
  }
});
