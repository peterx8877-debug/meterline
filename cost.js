const rates = {
  "Claude Opus 5.5": [4, 20],
  "Claude Sonnet 5.5": [2, 10],
  "Claude Haiku 5.5": [0.1, 0.5],
  "Gemini Carbon": [4, 20],
  "Gemini Neon": [3, 15],
  "Gemini Hydrogen": [1.5, 7.5],
  "Mistral Large 4": [0.7, 2.1],
  "Mistral 5 Flash": [0.21, 0.6],
  "Mistral 5 Nano": [0.105, 0.3],
  "DeepSeek V4 Pro (peak)": [1.32, 3.96],
  "DeepSeek V4.1 Flash (peak)": [0.3, 1.2],
  "Groq GPT OSS 120B": [0.33, 0.71],
  "Groq GPT OSS 20B": [0.17, 0.36],
  "Groq Qwen3.8 27B": [0.8, 4],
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
    if (w.batch && /^(GPT-|Gemini )/.test(w.model)) saved += (i + o) / 2;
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
function parseLines(text) {
  const lines = text
    .trim()
    .split(/\r?\n/)
    .filter((s) => s.trim());
  if (!lines.length || lines.length > 10) throw Error();
  return lines.map((line, i) => {
    const match = line
      .trim()
      .match(
        /^(.+?)(?: handles|:)? ([\d,]+) (?:requests|calls) (?:per month|monthly) with ([\d,]+) input and ([\d,]+) output tokens(?: each)?\.?$/i,
      );
    if (!match) throw Error();
    const model = Object.keys(rates).find(
      (m) => m.toLowerCase() === match[1].toLowerCase(),
    );
    const [calls, input, output] = match.slice(2).map((n) => {
      if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(n)) throw Error();
      return Number(n.replaceAll(",", ""));
    });
    const row = {
      name: "Workload " + (i + 1),
      model,
      calls,
      input,
      output,
      batch: false,
    };
    if (!valid(row)) throw Error();
    return row;
  });
}
if (typeof module !== "undefined")
  module.exports = { valid, estimate, rates, parseLines };
