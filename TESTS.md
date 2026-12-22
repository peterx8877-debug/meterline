# Calculator tests

Run `node --test test.cjs`. CI runs this command and checks JavaScript syntax. The tests cover standard token pricing, mixed Batch eligibility, invalid fields, fractions of a cent, sentence extraction, unsupported-provider Batch pricing, Gemini Batch pricing, non-GPT intake and rejection of unknown models. The two validation cases protect the schema boundary shared with model intake. Browser checks cover local draft recovery, form validation, report export, preview acceptance and how the app handles an unavailable local model.

The suite also checks privacy-preserving report serialization, malformed fragments, mixed Batch/cache attribution, and zero cache savings on traffic already counted at the Batch price.
