# System design
```text
Browser form ──────────────────────────┐
Structured sentence → browser parser ──┼→ editable lines → validation → cost engine → report
Free text → local Node → Ollama → JSON ┘                       ↓
                                                      local browser draft
```
The hosted calculator runs from GitHub Pages. Vanilla JavaScript keeps the complete calculation available offline. Browser storage holds the latest valid form. Rendering uses browser form controls and textContent for user-entered text. Static hosting serves identical scripts to every visitor. Each device performs its own calculations, so 10,000 reports per day primarily affects bandwidth.

The optional Node adapter binds to loopback and accepts same-origin JSON. It limits input to 2,000 characters, requests at most ten workload lines and times out after 60 seconds. A local model avoids metered API charges. A hosted intake service would need server-side quotas, a daily budget and monitoring before accepting public requests. Lead storage, transactional mail and public report metadata still need a backend.

The deployable Node service now accepts same-origin requests and writes rate budgets, sanitized reports and lead records into PostgreSQL. It renders public HTML metadata and a per-report PNG on the server. Inference and delivery credentials remain server-side. See [deployment settings and quotas](HOSTING.md). Local integration tests run with a PostgreSQL-compatible engine. Production service configuration is pending.
