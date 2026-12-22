# Quality evaluation

The current estimator supports user-selected models. It does not yet label cheaper models as validated substitutes. For a first classification trial, compare Claude Haiku 5.5 with Sonnet on a labeled sample. Measure per-class recall for rare urgent tickets before considering savings. Anthropic describes Haiku as suitable for high-volume classification and extraction. For multi-step code changes, compare Opus and Sonnet with the same repository snapshot, test suite and tool budget. [Claude model guidance](https://platform.claude.com/docs/en/about-claude/pricing)

For open-weight agentic tasks, Groq documents reasoning and structured output for GPT OSS 120B. Evaluate end-to-end tool success and latency on the buyer's examples. Token throughput alone cannot establish answer quality. [Groq model card](https://console.groq.com/docs/model/openai/gpt-oss-120b)

A sourced task-by-task tier matrix and automated recommendations remain open.

## Eligibility and comparison order

Each line retains the current model as an option. The initial cross-provider comparison uses the documented Claude Opus, Sonnet and Haiku family. Frontier-only scenarios admit Opus and the current selection. Flexible quality admits Sonnet, and classification/extraction can also admit Haiku. Cheapest-that-works includes Haiku across tasks as a candidate for evaluation. These rules are engineering judgments based on the provider descriptions above. Actual migration requires a representative quality evaluation and compatible context/output limits. The model comparison currently covers a narrower set than the baseline pricing catalog.

Choose the candidate with the lowest standard cost. Route only the user-specified easy share to Haiku, and only where its unbatched cost is lower and the quality setting permits routing. Apply Batch only to the eligible delayed portion of the remaining traffic. Apply cache-read savings only to eligible input on the other portion. Cache percentage means actual hit tokens; cache-write, storage and warmup costs need a separate estimate. Finally apply the optional fictional 20% capacity discount to the remaining bill. The chart shows the marginal dollars at each step.
