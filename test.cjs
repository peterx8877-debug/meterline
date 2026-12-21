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
