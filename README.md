# Meterline

[Open the live calculator](https://peterx8877-debug.github.io/meterline/). The hosted version uses a browser-only parser. Choose **Describe usage**, then **Use example** and edit the numbers. Use one sentence per line, up to ten workloads. Free-form extraction with Ollama is available locally.

Open [index.html](index.html) in Chrome. Select **Clear samples** before entering your own numbers, or edit the two examples. Count all billed output tokens. Check **Can run as Batch** only for jobs that can wait. The standard and proposed monthly costs update as you type.

Valid drafts save in browser storage on this device. File URLs and localhost have separate storage. Avoid confidential names on shared devices. Download the text report to share the cost totals without workload identifiers. The totals themselves can still be sensitive.

## Optional plain English input

With Node 22+ and Ollama running locally with qwen2.5:3b installed, run `node server.cjs` from this directory and open [Meterline](http://127.0.0.1:4173). To use another installed structured-output model, set OLLAMA_MODEL before launch. No paid API key is needed.

Select **Describe usage** and include the exact model, monthly request count and average input and output tokens per request. The local server sends the description to Ollama on loopback. Review all values before accepting. Validation checks structure and ranges, and cannot establish whether the model understood your meaning. Batch starts unchecked. Manual mode works independently.

## Verification and scope

Run `node --test test.cjs`. The rate table in cost.js covers 18 models from six providers. See [pricing sources](PRICING_SOURCES.md) for the rates and assumptions. Recheck rates and the Batch multiplier before using an estimate for budgeting. The tool does not check context eligibility or predict output quality.

See [build log](BUILD.md) for progress and [buyer interview guide](INTERVIEWS.md) for research still needed.


## Walkthrough

[Watch the 23-second calculator demo](https://peterx8877-debug.github.io/meterline/media/demo.mp4).

![Workload editor with standard and Batch cost totals](media/overview.png)
![Review extracted usage before accepting it](media/review.png)
![Updated estimate after selecting Batch](media/estimate.png)

## Decisions

1. Calculate costs locally so the estimator can work offline.
2. Ask for usage per workload because a single average hides which requests can wait.
3. Save only valid drafts so a half-entered number cannot become a saved estimate.
4. Show an editable preview before applying extracted usage because a plausible token count can still be wrong.
5. Apply Batch savings only where the catalog supports them to avoid overstating savings.

To deploy, publish the repository root from main using GitHub Pages. Static deployment requires no environment variables. Local Ollama model selection uses OLLAMA_MODEL.

## Report links and optimization scenarios

Expand the task and quality options inside a workload to model routing, delayed work, repeated cache hits or a capacity commitment. The optimization section prices the resulting monthly spend and attributes each saving in order. The upper summary isolates Batch for the current models. Create a shareable link to reproduce the scenario. The URL fragment contains model names, quantities and scenario settings. Custom workload names and free text are excluded. Anyone with the link can inspect the included usage figures.

## Full-service deployment

See [hosting instructions](HOSTING.md) for PostgreSQL storage, server-generated social cards, transactional email and model-assisted intake. The public GitHub Pages demo uses the browser-only path. Run `npm ci`, `npm run lint`, `npm run typecheck` and `npm test` to reproduce CI.
