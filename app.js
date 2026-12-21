const $ = (id) => document.getElementById(id);
const money = (n) =>
  n > 0 && n < 0.005
    ? "<$0.01"
    : n.toLocaleString("en-US", { style: "currency", currency: "USD" });
let rows = [
  {
    name: "Support assistant",
    model: "GPT-6.2 Sol",
    calls: 50000,
    input: 1200,
    output: 300,
    batch: false,
  },
  {
    name: "Document summaries",
    model: "GPT-6.1 Terra",
    calls: 20000,
    input: 4000,
    output: 600,
    batch: true,
  },
];
let sample = true;
try {
  const draft = JSON.parse(localStorage.getItem("meterline.1"));
  if (Array.isArray(draft) && draft.length && draft.every(valid)) {
    rows = draft;
    sample = false;
  }
} catch {}
function calculate() {
  $("fresh").hidden = !sample;
  const ok = rows.every(valid);
  $("share").disabled = !ok;
  $("error").textContent = ok
    ? ""
    : "Enter a name, 1–1 billion monthly requests, 1–1 million input tokens and 0–1 million output tokens. Use whole numbers.";
  const result = ok ? estimate(rows) : null;
  for (const [id, key] of Object.entries({
    total: "total",
    inCost: "input",
    outCost: "output",
    plan: "plan",
  }))
    $(id).textContent = ok ? money(result[key]) : "—";
  $("portion").style.width =
    (ok ? (100 * result.input) / result.total : 0) + "%";
  $("saving").textContent = ok
    ? "Monthly savings   " +
      money(result.saved) +
      " (" +
      Math.round((100 * result.saved) / result.total) +
      "%)"
    : "";
  document
    .querySelectorAll(".subtotal")
    .forEach(
      (el, i) =>
        (el.textContent = ok ? money(result.costs[i]) + " standard" : "—"),
    );
  $("status").textContent = sample ? "Sample data" : "Unsaved changes";
  if (ok && !sample)
    try {
      localStorage.setItem("meterline.1", JSON.stringify(rows));
      $("status").textContent = "✓ Saved on this device";
    } catch {
      $("status").textContent = "Storage unavailable";
    }
}
function card(w, remove, change) {
  const el = document.createElement("article");
  el.innerHTML =
    '<div class="row"><input class="name" aria-label="Workload name" maxlength="60"><select class="model" aria-label="Model"></select><button class="delete" aria-label="Remove workload">×</button></div><div class="fields"></div><div class="row"><label class="check"><input type="checkbox">Can run as Batch</label><b class="subtotal"></b></div>';
  const q = (s) => el.querySelector(s);
  for (const m of Object.keys(rates)) q("select").add(new Option(m, m));
  function bind(field, k) {
    field.value = w[k];
    field.oninput = () => {
      w[k] = field.type === "number" ? field.valueAsNumber : field.value;
      change();
    };
  }
  bind(q(".name"), "name");
  bind(q("select"), "model");
  for (const [k, title] of Object.entries({
    calls: "Requests / month",
    input: "Input / request",
    output: "Output / request",
  })) {
    const label = document.createElement("label");
    label.textContent = title;
    const field = document.createElement("input");
    field.type = "number";
    field.min = k === "output" ? 0 : 1;
    field.max = k === "calls" ? 1e9 : 1e6;
    field.required = true;
    bind(field, k);
    label.append(field);
    q(".fields").append(label);
  }
  const box = q("[type=checkbox]");
  box.checked = w.batch;
  box.onchange = () => {
    w.batch = box.checked;
    change();
  };
  q(".delete").hidden = !remove;
  q(".delete").onclick = remove;
  return el;
}
function edited() {
  sample = false;
  calculate();
}
function render() {
  $("lines").replaceChildren(
    ...rows.map((w, i) =>
      card(
        w,
        rows.length > 1
          ? () => {
              rows.splice(i, 1);
              sample = false;
              render();
            }
          : null,
        edited,
      ),
    ),
  );
  calculate();
}
$("add").onclick = () => {
  rows.push({
    name: "Workload " + (rows.length + 1),
    model: "GPT-6.2 Sol",
    calls: 1000,
    input: 1000,
    output: 200,
    batch: false,
  });
  sample = false;
  render();
  $("lines").lastChild.querySelector("input").select();
};
$("fresh").onclick = () => {
  rows = [
    {
      name: "Workload 1",
      model: "GPT-6.2 Sol",
      calls: null,
      input: null,
      output: null,
      batch: false,
    },
  ];
  sample = false;
  render();
  $("lines").querySelector("input").select();
};
$("share").onclick = () => {
  const r = estimate(rows);
  const report = [
    "Meterline | Monthly estimate (USD)",
    "Standard: " + money(r.total),
    "Input: " + money(r.input),
    "Output: " + money(r.output),
    "With selected Batch jobs: " + money(r.plan),
    "Potential savings: " + money(r.saved),
    "",
    "Short-context text pricing, 21 Dec 2026. Batch assumes 50% off eligible jobs. Excludes caching, tools, regional premiums and taxes.",
    "https://developers.openai.com/api/docs/pricing/",
  ].join("\n");
  const a = document.createElement("a");
  a.download = "meterline-estimate.txt";
  a.href = URL.createObjectURL(new Blob([report], { type: "text/plain" }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
let pending = [];
const useServer = location.origin === "http://127.0.0.1:4173";
if (!useServer) {
  $("note").textContent =
    "Use the example format, one workload per line. Parsed here in your browser.";
  const example = document.createElement("button");
  example.textContent = "Use example";
  example.onclick = () => {
    clearPreview();
    $("promptBox").value = $("promptBox").placeholder;
  };
  $("promptBox").after(example);
}
$("describe").onclick = () => $("modal").showModal();
$("closeBtn").onclick = () => $("modal").close();
function clearPreview() {
  pending = [];
  $("preview").replaceChildren();
  $("confirmBtn").hidden = true;
}
$("promptBox").oninput = clearPreview;
$("parse").onclick = async () => {
  clearPreview();
  $("parse").disabled = $("promptBox").disabled = true;
  $("note").textContent = useServer ? "Reading with Ollama…" : "Reading…";
  try {
    const res = useServer
      ? await fetch("/parse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: $("promptBox").value }),
        })
      : null;
    const data = useServer
      ? await res.json()
      : parseLines($("promptBox").value);
    if (
      res?.ok === false ||
      !Array.isArray(data) ||
      !data.length ||
      !data.every(valid)
    )
      throw Error();
    pending = data;
    $("note").textContent =
      "Review each value. Adding replaces untouched sample data.";
    $("preview").replaceChildren(
      ...pending.map((w) =>
        card(w, null, () => {
          $("confirmBtn").disabled = !pending.every(valid);
        }),
      ),
    );
    $("confirmBtn").hidden = $("confirmBtn").disabled = false;
  } catch {
    $("note").textContent = !useServer
      ? "Use the example format with whole numbers and a listed model, one job per line."
      : "Could not extract complete workloads. Check Ollama and your description, or close this window to enter values manually.";
  } finally {
    $("parse").disabled = $("promptBox").disabled = false;
  }
};
$("confirmBtn").onclick = () => {
  if (!pending.length || !pending.every(valid)) return;
  rows = sample ? pending : rows.concat(pending);
  sample = false;
  clearPreview();
  $("promptBox").value = "";
  $("modal").close();
  render();
};
for (const [m, [a, b]] of Object.entries(rates)) {
  const tr = $("prices").insertRow();
  for (const v of [m, money(a), money(b)]) tr.insertCell().textContent = v;
}
render();
