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
const tasks = [
  "Chat",
  "Classification / extraction",
  "Summarisation",
  "Code generation",
  "RAG / Q&A",
  "Agentic / multi-step",
];
const qualityLevels = [
  "Must stay frontier",
  "Good enough is fine",
  "Cheapest that works",
];
const cacheHitRates = {
  "GPT-6.3 Astra": 0.4,
  "GPT-6.2 Sol": 0.1,
  "GPT-6.1 Terra": 0.05,
  "GPT-6 Luna": 0.01,
  "Gemini Carbon": 0.2,
  "Gemini Neon": 0.15,
  "Gemini Hydrogen": 0.075,
  "DeepSeek V4 Pro (peak)": 0.044,
  "DeepSeek V4.1 Flash (peak)": 0.006,
  "Mistral Large 4": 0.07,
  "Mistral 5 Flash": 0.025,
  "Mistral 5 Nano": 0.0125,
  "Groq GPT OSS 120B": 0.17,
};
function tokenRates(model, inputTokens) {
  return model === "Claude Haiku 5.5" && inputTokens > 100000
    ? [0.5, 2.5]
    : rates[model];
}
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
    typeof w.batch === "boolean" &&
    (w.task === undefined || tasks.includes(w.task)) &&
    (w.quality === undefined || qualityLevels.includes(w.quality)) &&
    ["cache", "delay", "easy"].every(
      (k) =>
        w[k] === undefined ||
        (Number.isInteger(w[k]) && w[k] >= 0 && w[k] <= 100),
    ) &&
    (w.commit === undefined || typeof w.commit === "boolean")
  );
}
function estimate(rows) {
  if (!rows.length || !rows.every(valid)) throw Error("Check workload values");
  let input = 0,
    output = 0,
    saved = 0;
  const costs = rows.map((w) => {
    const [a, b] = tokenRates(w.model, w.input),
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
function compareLine(w) {
  if (!valid(w)) throw Error("Invalid workload");
  const task = w.task ?? tasks[0],
    quality = w.quality ?? qualityLevels[0];
  const complex = [
    "Code generation",
    "Agentic / multi-step",
    "RAG / Q&A",
  ].includes(task);
  const eligible = ["Claude Opus 5.5"];
  if (quality !== qualityLevels[0]) eligible.push("Claude Sonnet 5.5");
  if (
    quality === qualityLevels[2] ||
    (!complex && task === tasks[1] && quality === qualityLevels[1])
  )
    eligible.push("Claude Haiku 5.5");
  const dollars = (model) => {
    const [i, o] = tokenRates(model, w.input);
    return (w.calls * (w.input * i + w.output * o)) / 1e6;
  };
  const alternatives = [...new Set([w.model, ...eligible])].sort(
    (a, b) => dollars(a) - dollars(b),
  );
  const model = alternatives[0],
    initial = dollars(w.model),
    selected = dollars(model);
  const cheaper = dollars("Claude Haiku 5.5");
  const easy =
    quality !== qualityLevels[0] && cheaper < selected
      ? (w.easy ?? 0) / 100
      : 0;
  const routed = selected * (1 - easy) + cheaper * easy;
  const delay = /^(GPT-|Gemini )/.test(model)
    ? (w.delay ?? (w.batch ? 100 : 0)) / 100
    : 0;
  const batch = selected * (1 - easy) * delay * 0.5;
  const cached = cacheHitRates[model] ?? rates[model][0];
  const cache =
    ((((w.calls * w.input) / 1e6) *
      (rates[model][0] - cached) *
      (w.cache ?? 0)) /
      100) *
    (1 - easy) *
    (1 - delay);
  const remainder = routed - cache - batch,
    commitment = w.commit ? remainder * 0.2 : 0;
  return {
    model,
    options: alternatives
      .slice(0, 3)
      .map((model) => ({ model, monthly: dollars(model) })),
    initial,
    final: remainder - commitment,
    changes: {
      "Model change": initial - selected,
      "Easy requests": selected - routed,
      Batch: batch,
      "Cache hits": cache,
      Commitment: commitment,
    },
  };
}
function encodeReport(rows) {
  if (!rows.length || !rows.every(valid)) throw Error("Invalid report");
  return encodeURIComponent(
    JSON.stringify(
      rows.map(
        ({
          model,
          calls,
          input,
          output,
          batch,
          task,
          quality,
          delay,
          cache,
          easy,
          commit,
        }) => [
          model,
          calls,
          input,
          output,
          batch,
          task ?? tasks[0],
          quality ?? qualityLevels[0],
          delay ?? (batch ? 100 : 0),
          cache ?? 0,
          easy ?? 0,
          commit ?? false,
        ],
      ),
    ),
  );
}
function decodeReport(fragment) {
  if (fragment.length > 32000) throw Error("Report is too large");
  const data = JSON.parse(decodeURIComponent(fragment));
  if (!Array.isArray(data) || !data.length)
    throw Error("Invalid workload list");
  const rows = data.map((line, i) => {
    if (!Array.isArray(line) || ![5, 11].includes(line.length))
      throw Error("Invalid workload");
    const [
      model,
      calls,
      input,
      output,
      batch,
      task,
      quality,
      delay,
      cache,
      easy,
      commit,
    ] = line;
    return {
      name: "Shared workload " + (i + 1),
      model,
      calls,
      input,
      output,
      batch,
      task,
      quality,
      delay,
      cache,
      easy,
      commit,
    };
  });
  if (!rows.every(valid)) throw Error("Invalid workload values");
  return rows;
}
if (typeof module !== "undefined")
  module.exports = {
    valid,
    estimate,
    rates,
    parseLines,
    encodeReport,
    decodeReport,
    compareLine,
  };
