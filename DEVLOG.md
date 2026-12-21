# Development record

The first version priced standard and Batch requests from four OpenAI models. Testing caught a wrong expected value in the example. The support job costs $270 and the summary job costs $140. Their combined standard price is $410. Applying Batch to just the summary job saves $70.

The first hosted release introduced an offline sentence parser alongside the optional local LLM. The deployment check exercised its preview at the public URL. The six-provider extension keeps provider-specific Batch eligibility in the engine so switching a saved line to an unsupported model cannot grant an unverified discount.

See [daily entries](BUILD_LOG.md) and [source rates](PRICING_SOURCES.md).
