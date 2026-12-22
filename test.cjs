const test = require("node:test"),
  assert = require("node:assert/strict");
const { estimate, valid } = require("./cost.js");
const job = {
  name: "A",
  model: "GPT-6.2 Sol",
  calls: 1000000,
  input: 1,
  output: 2,
  batch: false,
};
test("standard prices per million", () =>
  assert.deepEqual(estimate([job]), {
    input: 2,
    output: 20,
    costs: [22],
    total: 22,
    saved: 0,
    plan: 22,
  }));
test("only selected jobs get the Batch discount", () =>
  assert.equal(estimate([job, { ...job, batch: true }]).plan, 33));
test("reject invalid fields", () => {
  for (const bad of [
    { calls: 0 },
    { input: 1.5 },
    { output: -1 },
    { name: "" },
    { batch: "false" },
    { model: "constructor" },
    { calls: Infinity },
    { input: "55" },
  ])
    assert.equal(valid({ ...job, ...bad }), false);
});
test("keep subcent precision", () =>
  assert.equal(estimate([{ ...job, calls: 1, output: 0 }]).total, 0.000002));
const { parseLines } = require("./cost.js");
const sampleLine =
  "GPT-6.2 Sol handles 20,000 requests per month with 900 input and 150 output tokens each.";
require("node:test")(
  "parse offline descriptions without guessing missing values",
  () => {
    const check = require("node:assert/strict");
    check.equal(parseLines(sampleLine + "\n" + sampleLine).length, 2);
    check.equal(parseLines(sampleLine)[0].calls, 20000);
    check.throws(() => parseLines(sampleLine.replace("20,000", "20,00")));
    check.throws(() => parseLines(sampleLine.replace("per month", "per day")));
  },
);
test("unsupported model cannot collect Batch savings", () =>
  assert.equal(
    estimate([{ ...job, model: "DeepSeek V4 Pro (peak)", batch: true }]).saved,
    0,
  ));
test("Gemini Carbon charges verified Batch price once", () =>
  assert.equal(
    estimate([{ ...job, model: "Gemini Carbon", batch: true }]).plan,
    22,
  ));
test("non-GPT model survives sentence review", () =>
  assert.equal(
    parseLines(sampleLine.replace("GPT-6.2 Sol", "Mistral 5 Nano"))[0].model,
    "Mistral 5 Nano",
  ));
test("unlisted model fails workload validation", () =>
  assert.equal(valid({ ...job, model: "Unknown" }), false));

test("report links retain numeric choices and discard all free text", () => {
  const { encodeReport, decodeReport } = require("./cost.js");
  const row = { ...job, name: "Confidential", email: "Private", batch: true };
  const fragment = encodeReport([row]);
  assert(!decodeURIComponent(fragment).includes("Confidential"));
  assert(!decodeURIComponent(fragment).includes("Private"));
  assert.equal(estimate(decodeReport(fragment)).plan, estimate([row]).plan);
  assert.throws(() => decodeReport("%"));
  assert.throws(() => decodeReport("[]"));
  assert.throws(() =>
    decodeReport(
      encodeURIComponent(JSON.stringify([["bogus", 1, 1, 1, true]])),
    ),
  );
});
test("non-overlapping discount attribution reconciles to final cost", () => {
  const { compareLine } = require("./cost.js");
  const result = compareLine({
    ...job,
    model: "Gemini Hydrogen",
    cache: 100,
    delay: 50,
    easy: 0,
    commit: true,
  });
  assert.equal(result.changes.Batch, 4.125);
  assert.equal(result.changes["Cache hits"], 0.7125);
  assert(
    Math.abs(
      result.final +
        Object.values(result.changes).reduce((a, b) => a + b, 0) -
        result.initial,
    ) < 1e-9,
  );
});
test("fully batched requests earn no second cache discount", () => {
  const { compareLine } = require("./cost.js");
  const result = compareLine({
    ...job,
    model: "Gemini Hydrogen",
    cache: 100,
    delay: 100,
    commit: true,
  });
  assert.equal(result.changes["Cache hits"], 0);
  assert.equal(result.final, 6.6);
});
