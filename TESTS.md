# Calculator tests

Run `node --test test.cjs`. CI runs this command and checks JavaScript syntax. The tests cover standard token pricing, mixed Batch eligibility, invalid fields, fractions of a cent, sentence extraction, unsupported-provider Batch pricing, Gemini Batch pricing, non-GPT intake and rejection of unknown models. The two validation cases protect the schema boundary shared with model intake. Browser checks cover local draft recovery, form validation, report export, preview acceptance and how the app handles an unavailable local model.

The suite also checks privacy-preserving report serialization, malformed fragments, mixed Batch/cache attribution, and zero cache savings on traffic already counted at the Batch price.

Run `npm test` to include hosted.test.cjs. It starts the HTTP service and a fresh PGlite database, checks SQL persistence, rich report metadata and PNG output, verifies public/private field separation, rejects invalid report input and cross-origin writes, and exercises the model budget and email path with simulated provider responses. Run `npm run lint` for the repository JavaScript rules and `npm run typecheck` for the cost engine.

A mobile Lighthouse run on the public GitHub Pages URL scored 100 for performance, 100 for accessibility and 96 for best practices on December 22. These are lab scores for one run. See the [timestamped audit summary](media/mobile-audit.json). Repeat after switching to a backend origin.
