import assert from "node:assert/strict";
import test from "node:test";

import { namedNode } from "oxigraph";

import { countSteps, loadSnapshot, STEPS } from "../scripts/counts.mjs";

const REIFIES = namedNode("http://www.w3.org/1999/02/22-rdf-syntax-ns#reifies");

// [added, removed, domain, prov, total] for steps 1 to 4, as in the chapter.
const EXPECTED = {
  direct: [
    [137, 0, 108, 29, 137],
    [41, 0, 132, 46, 178],
    [21, 0, 137, 62, 199],
    [13, 0, 142, 70, 212],
  ],
  reified: [
    [137, 0, 108, 29, 137],
    [41, 4, 108, 66, 174],
    [52, 7, 102, 117, 219],
    [11, 1, 102, 127, 229],
  ],
};

function consecutive(variant) {
  const stores = STEPS.map((step) => loadSnapshot(variant, step));
  return stores.slice(1).map((next, i) => [stores[i], next]);
}

test("triple counts per step", () => {
  for (const [variant, expected] of Object.entries(EXPECTED)) {
    const actual = countSteps()
      .filter((row) => row.variant === variant)
      .map((row) => [row.added, row.removed, row.domain, row.prov, row.total]);
    assert.deepEqual(actual, expected, variant);
  }
});

test("Direct keeps every earlier triple", () => {
  for (const [previous, next] of consecutive("direct")) {
    assert.ok(previous.match().every((triple) => next.has(triple)));
  }
});

test("Reified keeps each removed triple as the triple term of one reifier", () => {
  assert.equal(loadSnapshot("reified", 1).match(null, REIFIES).length, 0);
  for (const [previous, next] of consecutive("reified")) {
    for (const triple of previous.match().filter((t) => !next.has(t))) {
      assert.equal(next.match(null, REIFIES, triple).length, 1);
    }
  }
});
