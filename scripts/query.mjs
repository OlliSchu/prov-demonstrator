import { readFileSync } from "node:fs";

import { Store } from "oxigraph";

const [dataset, query, extra] = process.argv.slice(2);
if (!dataset || !query || extra) {
  console.error("Usage: npm run query -- <graph.ttl> <query.sparql>");
  process.exit(1);
}

const store = new Store();
store.load(readFileSync(dataset, "utf8"), { format: "text/turtle" });
const result = store.query(readFileSync(query, "utf8"), {
  results_format: "application/sparql-results+json",
});
console.log(JSON.stringify(JSON.parse(result), null, 2));
