# Hosted service

## Railway deployment

Deploy the root of this repository as a web service using the included Dockerfile. Add a PostgreSQL service to the same Railway project and reference its private DATABASE_URL from the web service. Generate a public domain for the web service. Meterline uses RAILWAY_PUBLIC_DOMAIN automatically, or PUBLIC_ORIGIN for a custom domain. Set the deployment health check to `/health`; it checks database connectivity. Configure the AI and email credentials as private service variables. Verify the public health endpoint, then create a report and open its link in a fresh browser session.

Run Node 22 or later and provision PostgreSQL with persistent storage. From the repository root run `npm ci`, set the variables below in the host's secret settings, then run `npm start`. Serve this process over HTTPS. Use a dedicated deployment origin. GitHub Pages remains the static edition.

| Setting | Purpose |
| --- | --- |
| PUBLIC_ORIGIN | Canonical HTTPS origin used for request checks, email links and social cards |
| PORT | Assigned by the host, defaults to 8080 |
| DATABASE_URL | Private PostgreSQL connection URL. The service creates reports, leads and quotas at startup |
| GROQ_API_KEY | Dedicated server-side intake credential |
| RESEND_API_KEY and MAIL_FROM | Resend credential and a verified sending address |
| TRUST_PROXY_HOPS | Set only to the verified number of trusted reverse proxy hops if network access is restricted to that proxy |

POST /api/reports stores only the allowlisted scenario fields. A shared report URL serves Open Graph metadata and links to the interactive estimate. The social card is a 1200 × 630 PNG rendered from recomputed savings. Email addresses are stored separately and sent only to the configured mail provider when a visitor submits the email form.

The service caps intake at 40 requests per UTC day using an atomic PostgreSQL update before the provider call. Each call targets Groq GPT OSS 20B, limits the description to 2,000 characters and the completion to 1,400 tokens. Even charging the entire 131,072-token context as input for each request, at $0.17 per million input and $0.36 per million output, the maximum modeled daily inference charge is under $0.92. Recheck the bound whenever prices or models change. The cap covers this service using a dedicated key. The app also limits requests per IP and caps mail and report creation across the deployment. When inference is unavailable, visitors can still use the workload form.

Local integration tests use PGlite with the same schema and SQL. External inference and mail responses are simulated. A configured deployment must verify a real provider response, email receipt and social crawler access before submission.
