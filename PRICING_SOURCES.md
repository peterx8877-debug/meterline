# Text inference rates
Checked 21 December 2026. Each pair is standard input / output USD per million text tokens. Use billed output, including thinking tokens. Calculations assume the published base context tier. Regional premiums, tools and cache storage are outside this table.

| Provider | Models and rates | Source |
|---|---|---|
| OpenAI | Astra 8/40, Sol 2/10, Terra 1/5, Luna 0.10/0.50 | [API pricing](https://developers.openai.com/api/docs/pricing/) |
| Anthropic | Opus 5.5 4/20, Sonnet 5.5 2/10, Haiku 5.5 0.10/0.50 for prompts up to 100k | [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing) |
| Google | Carbon 4/20, Neon 3/15, Hydrogen 1.50/7.50 | [Gemini pricing](https://aistudio.google.com/docs/pricing) |
| Mistral | Large 4 0.70/2.10, 5 Flash 0.21/0.60, 5 Nano 0.105/0.30 | [Inference pricing](https://docs.mistral.ai/inference/pricing?currency=usd) |
| DeepSeek | V4 Pro peak 1.32/3.96, V4.1 Flash peak 0.30/1.20 | [Cache-miss and peak pricing](https://api-docs.deepseek.com/quick_start/pricing/) |
| Groq | GPT OSS 120B 0.33/0.71, GPT OSS 20B 0.17/0.36, Qwen3.8 27B 0.80/4 | [Hosted models](https://console.groq.com/docs/models) |

DeepSeek lists two direct model families. Legacy aliases resolve to existing models. Groq's Qwen entry is a preview. Check availability before moving production traffic. The calculator currently applies a verified 50% Batch scenario only to OpenAI and Gemini models.
