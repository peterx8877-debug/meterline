const $ = (id) => document.getElementById(id);
const hosted = document.documentElement.dataset.hosted === "1";
let reportId;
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
let shared = false;
let reportError = "";
if (location.hash.startsWith("#v1=")) {
  try {
    rows = decodeReport(location.hash.slice(4));
    sample = false;
    shared = true;
  } catch {
    reportError =
      "This report link could not be read. Showing your usual workspace.";
  }
}
function calculate() {
  $("fresh").hidden = !sample;
  const ok = rows.every(valid);
  $("share").disabled = !ok;
  $("makeLink").disabled = !ok;
  $("reportLinkBox").hidden = true;
  $("mailForm").hidden = true;
  reportId = undefined;
  $("error").textContent = ok
    ? ""
    : "Enter a name, 1–1 billion monthly requests, 1–1 million input tokens and 0–1 million output tokens. Use whole numbers.";
  const result = ok ? estimate(rows) : null;
  if (reportError) $("error").textContent = reportError;
  $("annual").textContent = ok ? money(12 * result.saved) : "—";
  renderForecast(ok);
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
  if (shared)
    $("status").textContent = "Shared report · separate from your draft";
  if (ok && !sample && !shared)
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
  const options = document.createElement("details");
  options.className = "scenario";
  const summary = document.createElement("summary");
  summary.textContent = "Task, quality and savings assumptions";
  options.append(summary);
  function setting(key, title, values, fallback) {
    const label = document.createElement("label");
    label.textContent = title;
    const field = document.createElement(values ? "select" : "input");
    if (values) for (const value of values) field.add(new Option(value, value));
    else {
      field.type = "number";
      field.min = 0;
      field.max = 100;
    }
    field.value = w[key] ?? fallback;
    field.oninput = () => {
      w[key] = values ? field.value : field.valueAsNumber;
      change();
    };
    label.append(field);
    options.append(label);
    return field;
  }
  setting("task", "Task type", tasks, tasks[0]);
  setting("quality", "Quality requirement", qualityLevels, qualityLevels[0]);
  const delay = setting(
    "delay",
    "Requests that can wait 24 hours (%)",
    null,
    w.batch ? 100 : 0,
  );
  box.addEventListener("change", () => {
    delay.value = w.delay = box.checked ? 100 : 0;
    change();
  });
  setting("cache", "Input served as repeated-prefix cache hits (%)", null, 0);
  setting("easy", "Requests verified as easy enough for Haiku (%)", null, 0);
  const commitment = document.createElement("label"),
    toggle = document.createElement("input");
  toggle.type = "checkbox";
  toggle.checked = w.commit ?? false;
  toggle.onchange = () => {
    w.commit = toggle.checked;
    change();
  };
  commitment.append(toggle, " Model a 20% capacity commitment");
  options.append(commitment);
  el.append(options);
  return el;
}
function renderForecast(ok) {
  const root = $("forecast");
  root.replaceChildren();
  if (!ok) return;
  function add(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    root.append(el);
    return el;
  }
  const plans = rows.map(compareLine),
    baseline = plans.reduce((n, p) => n + p.initial, 0),
    final = plans.reduce((n, p) => n + p.final, 0);
  add(
    "h3",
    money(final) +
      " estimated per month · " +
      money(12 * (baseline - final)) +
      " annual savings",
  );
  for (const [index, plan] of plans.entries()) {
    add(
      "h4",
      rows[index].name + " · " + rows[index].model + " → " + plan.model,
    );
    add(
      "p",
      money(plan.initial) +
        " → " +
        money(plan.final) +
        " per month. The scenario starts with the lowest standard price among the current model and eligible comparison models.",
    );
    add(
      "p",
      "Standard-price candidates: " +
        plan.options.map((o) => o.model + " " + money(o.monthly)).join(" · "),
    );
  }
  for (const key of Object.keys(plans[0].changes)) {
    const amount = plans.reduce((n, p) => n + p.changes[key], 0),
      line = add("div", "");
    line.className = "lever";
    const bar = document.createElement("progress");
    bar.max = baseline;
    bar.value = amount;
    bar.setAttribute("aria-label", key + " savings");
    line.append(key, bar, money(amount));
  }
  add(
    "p",
    baseline - final < 50
      ? "This scenario saves less than $50 per month. Check whether an engineering change is worth the time."
      : "Review the workload splits and quality assumptions before budgeting the savings.",
  );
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
$("makeLink").onclick = async () => {
  const fragment = encodeReport(rows);
  if (fragment.length > 32000) {
    $("error").textContent =
      "This report exceeds the link size limit. Download the summary instead.";
    return;
  }
  $("reportLink").value =
    "https://peterx8877-debug.github.io/meterline/#v1=" + fragment;
  if (hosted) {
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fragment }),
      });
      if (!response.ok) throw Error();
      const report = await response.json();
      if (!rows.every(valid) || fragment !== encodeReport(rows)) return;
      reportId = report.id;
      $("reportLink").value = report.url;
      $("mailForm").hidden = false;
    } catch {
      $("error").textContent =
        "Report storage is unavailable. You can still copy the browser-based link.";
    }
  }
  $("reportLinkBox").hidden = false;
  $("reportLink").select();
};
$("mailForm").onsubmit = async (event) => {
  event.preventDefault();
  const button = $("mailForm").querySelector("button");
  button.disabled = true;
  try {
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: reportId, email: $("reportEmail").value }),
    });
    $("mailStatus").textContent = response.ok
      ? "Email accepted for delivery."
      : "Email unavailable. Copy your report link above.";
  } catch {
    $("mailStatus").textContent =
      "Email unavailable. Copy your report link above.";
  } finally {
    button.disabled = false;
  }
};
$("share").onclick = () => {
  const r = estimate(rows);
  const optimized = rows.reduce((total, workload) => total + compareLine(workload).final, 0);
  const report = [
    "Meterline | Monthly estimate (USD)",
    "Standard: " + money(r.total),
    "Input: " + money(r.input),
    "Output: " + money(r.output),
    "With selected Batch jobs: " + money(r.plan),
    "Batch-only monthly savings: " + money(r.saved),
    "Optimized scenario per month: " + money(optimized),
    "Scenario monthly savings: " + money(r.total - optimized),
    "Scenario annual savings: " + money(12 * (r.total - optimized)),
    "",
    "Pricing checked 21 Dec 2026. The optimized scenario uses the selected quality, routing, Batch, cache-hit and commitment assumptions. It excludes tools, cache-write and storage fees, regional premiums and taxes.",
    "https://github.com/peterx8877-debug/meterline/blob/main/PRICING_SOURCES.md",
  ].join("\n");
  const a = document.createElement("a");
  a.download = "meterline-estimate.txt";
  a.href = URL.createObjectURL(new Blob([report], { type: "text/plain" }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
let pending = [];
const useServer = hosted || location.origin === "http://127.0.0.1:4173";
if (hosted)
  $("note").textContent =
    "Groq processes the description to suggest workload values. Omit personal or confidential details. Review all quantities before adding them.";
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
  $("note").textContent = "Reading your description…";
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
  for (const v of [m, "$" + a, "$" + b]) tr.insertCell().textContent = v;
}
render();
