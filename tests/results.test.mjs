import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

import { COUNTS_CSV, countSteps, countsCsv } from "../scripts/counts.mjs";
import { defaultCsvPath, runQuery } from "../scripts/query.mjs";
import { competencyQuestions } from "../scripts/results.mjs";

// If a test fails after an intended change, run `npm run results`.
test("the CSV files in results/ are up to date", async (t) => {
  const questions = competencyQuestions();
  assert.equal(questions.length, 8);
  for (const { graph, query } of questions) {
    const csvPath = defaultCsvPath(query);
    await t.test(path.relative("results", csvPath), () => {
      assert.equal(readFileSync(csvPath, "utf8"), runQuery(graph, query).csv);
    });
  }
  await t.test("triple-counts-by-step.csv", () => {
    assert.equal(readFileSync(COUNTS_CSV, "utf8"), countsCsv(countSteps()));
  });
});
