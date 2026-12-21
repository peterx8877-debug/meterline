# Quality evaluation

The current estimator supports user-selected models. It does not yet label cheaper models as validated substitutes. For a first classification trial, compare Claude Haiku 5.5 with Sonnet on a labeled sample. Measure per-class recall for rare urgent tickets before considering savings. Anthropic describes Haiku as suitable for high-volume classification and extraction. For multi-step code changes, compare Opus and Sonnet with the same repository snapshot, test suite and tool budget. [Claude model guidance](https://platform.claude.com/docs/en/about-claude/pricing)

For open-weight agentic tasks, Groq documents reasoning and structured output for GPT OSS 120B. Evaluate end-to-end tool success and latency on the buyer's examples. Token throughput alone cannot establish answer quality. [Groq model card](https://console.groq.com/docs/model/openai/gpt-oss-120b)

A sourced task-by-task tier matrix and automated recommendations remain open.
