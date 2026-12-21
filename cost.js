const rates = {
  "GPT-6.3 Astra": [8, 40],
  "GPT-6.2 Sol": [2, 10],
  "GPT-6.1 Terra": [1, 5],
  "GPT-6 Luna": [0.1, 0.5],
};
function valid(w) {
  return (
    w &&
    typeof w.name === "string" &&
    w.name.trim().length > 0 &&
    w.name.length <= 60 &&
    Object.hasOwn(rates, w.model) &&
    typeof w.model === "string" &&
    ["calls", "input", "output"].every(
      (k) =>
        Number.isSafeInteger(w[k]) &&
        w[k] >= (k === "output" ? 0 : 1) &&
        w[k] <= (k === "calls" ? 1e9 : 1000000),
    ) &&
    typeof w.batch === "boolean"
  );
}
function estimate(rows) {
  if (!rows.length || !rows.every(valid)) throw Error("Check workload values");
  let input = 0,
    output = 0,
    saved = 0;
  const costs = rows.map((w) => {
    const [a, b] = rates[w.model],
      i = (w.calls * w.input * a) / 1e6,
      o = (w.calls * w.output * b) / 1e6;
    input += i;
    output += o;
    if (w.batch) saved += (i + o) / 2;
    return i + o;
  });
  return {
    input,
    output,
    saved,
    costs,
    total: input + output,
    plan: input + output - saved,
  };
}
if (typeof module !== "undefined") module.exports = { valid, estimate, rates };
