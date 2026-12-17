# Design notes

## Boundaries

- React/TypeScript task workspace, local history and usage screens.
- FastAPI validates task, mode and input length, chooses deterministic or live provider, persists completed requests.
- SQLite stores request/output data and actual provider token totals; a separate attempt table tracks the UTC-day limit.
- A transaction reserves an attempt before calling the provider. Failed and rejected provider attempts are counted; clearing the history does not remove the attempt table.
- Live key and model are server environment variables. The request uses the OpenAI Responses API with store=false; this flag is not a guarantee of no provider-side retention.
- Trusted host and cross-origin write checks reduce local browser attack surface. They do not replace authentication.
- Docker Compose publishes only to localhost. No shared/public deployment is supported by this version.

## Trade-offs

SQLite simplifies local setup. API calls are bounded and synchronous, and output remains plain text rather than trusting rendered model HTML. Demo outputs are deterministic and explicitly labeled. Live usage reports tokens from the provider and does not estimate prices. No automatic retry of paid requests is attempted. Input is treated as untrusted text; no tools, external actions or file execution are available.

## Future work

Authenticated multi-user access, streaming output, conversation context, PDF and DOCX parsing, configurable per-user usage quotas, advanced workflows, automated browser tests, and deployment monitoring.
