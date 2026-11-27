import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { Store } from "oxigraph";

const ROOT = new URL("../", import.meta.url);
const COUNT_QUERY = readFileSync(
  new URL("queries/triple-counts.sparql", ROOT),
  "utf8",
);

export const VARIANTS = ["direct", "reified"];
export const STEPS = [1, 2, 3, 4];

function snapshotPath(variant, step) {
  return step === 4
    ? `data/${variant}.ttl`
    : `data/steps/${variant}/step-${step}.ttl`;
}

export function loadSnapshot(variant, step) {
  const store = new Store();
  store.load(readFileSync(new URL(snapshotPath(variant, step), ROOT), "utf8"), {
    format: "text/turtle",
  });
  return store;
}

// Returns one row per variant and step. Each row has the triples that the
// step added and removed, and the domain, provenance, and total counts.
export function countSteps() {
  const rows = [];
  for (const variant of VARIANTS) {
    let previous;
    for (const step of STEPS) {
      const store = loadSnapshot(variant, step);
      const [binding] = store.query(COUNT_QUERY);
      const triples = store.match();
      rows.push({
        variant,
        step,
        added: previous
          ? triples.filter((triple) => !previous.has(triple)).length
          : triples.length,
        removed: previous
          ? previous.match().filter((triple) => !store.has(triple)).length
          : 0,
        domain: Number(binding.get("domain").value),
        prov: Number(binding.get("prov").value),
        total: Number(binding.get("total").value),
      });
      previous = store;
    }
  }
  return rows;
}

function formatTable(rows) {
  const lines = [
    "| Step | Direct +/− | Domain | Prov | Σ | Reified +/− | Domain | Prov | Σ |",
    "| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];
  for (const step of STEPS) {
    const cells = VARIANTS.flatMap((variant) => {
      const row = rows.find((r) => r.variant === variant && r.step === step);
      return [
        `+${row.added} / −${row.removed}`,
        row.domain,
        row.prov,
        row.total,
      ];
    });
    lines.push(`| ${step} | ${cells.join(" | ")} |`);
  }
  return lines.join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(formatTable(countSteps()));
}
