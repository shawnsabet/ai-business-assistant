# AI Business Assistant

A local-first business productivity portfolio project combining a React dashboard, FastAPI service, deterministic offline task templates, and optional OpenAI Responses API integration.

**Portfolio:** [Shawn Sabet](https://shawnsabet.com) · [LinkedIn](https://www.linkedin.com/in/shawn-sabet/)

## What it does

| Tool | Purpose |
|---|---|
| Business assistant | Frame a decision or construct a practical action plan |
| Summarize | Extract key sentences from pasted text |
| Email draft | Generate a business correspondence draft from a brief |
| Report | Organize supplied information into a structured report |
| Workflow | Propose process steps and automation controls |

The workspace includes saved request/response history (reopen, delete, clear), text export, a responsive interface, and usage monitoring. No client-side API keys are required.

## Screenshots

![Workspace showing a completed demo summary](docs/workspace.png)

[Usage dashboard](docs/usage.png) · [Mobile layout](docs/mobile.png)

## Two modes

- **Demo (default):** deterministic local extractive summaries and structured templates. No language model, API key, network request, or token charge.
- **Live AI (optional):** calls the OpenAI Responses API using a server-side key, with a configurable model. Input is transmitted to the provider; usage may be billable. This project does not estimate cost. Review outputs before operational use.

## Quick start — Docker Desktop

Prerequisites: Docker Desktop with Docker Compose, or Docker Engine with Compose.

```bash
docker compose up --build
```

Open http://localhost:8000. The published port binds to the loopback interface only. Data persists in the named Compose volume. Stop with `docker compose down`; do not use `-v` unless you intend to erase the stored database.

## Development without Docker

Prerequisites: Python 3.12, Node.js 22 (or compatible).

```bash
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# Linux/macOS: source .venv/bin/activate
python -m pip install -r requirements.txt
cd frontend
npm ci
npm run build
cd ..
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Open http://localhost:8000. Alternatively, run the API on port 8000 and `npm run dev` in a second terminal from the frontend directory. Vite proxies API requests during development.

## Optional live mode

Copy `.env.example` to `.env` for Docker Compose. Set `ENABLE_LIVE_AI=true`, supply your own `OPENAI_API_KEY`, and set `OPENAI_MODEL` to a model available to your API project (default: gpt-4.1-mini). Never commit the .env file. For a non-Docker run, set these variables in your shell before starting Uvicorn. The application does not automatically load .env in non-Docker mode.

The server limits attempts to 20 per UTC day, each with up to 1,000 output tokens. Failed calls count toward the attempt limit. Clearing history does not reset attempts. Set a provider-side spending limit as well; local limits are not guaranteed cost controls.

## Architecture

```mermaid
flowchart LR
  UI[React + TypeScript dashboard] --> API[FastAPI REST service]
  API --> Demo[Local template and summary engine]
  API --> Live[Optional OpenAI Responses API]
  API --> DB[(SQLite history and usage)]
```

The UI calls same-origin REST endpoints. Provider selection, input validation, usage accounting and persistence live in the backend; the key is never returned to the browser. See [architecture notes](docs/architecture.md).

## API

| Method | Path | Function |
|---|---|---|
| GET | /api/health | Connection status and live availability |
| POST | /api/generate | Execute one task |
| GET | /api/history | Latest 100 entries |
| DELETE | /api/history/{id} | Remove an entry |
| DELETE | /api/history | Clear saved requests |
| GET | /api/usage | Saved request counts, actual token totals and daily attempts |

Interactive API documentation: http://localhost:8000/docs

## Tests

```bash
python -m unittest discover -s tests -v
cd frontend
npm ci
npm run build
```

Backend tests cover all five demo tools, validation, history deletion, disabled live mode, cross-origin write blocking, mocked live integration and the persistent daily limit. The production frontend build checks TypeScript and bundles the UI. CI is configured for both. Version 1.0 passed seven backend tests, the production frontend build, and a local browser smoke test covering summary generation, saved history, usage monitoring and mobile layout.

## Limitations and security

This is a **single-user, local-only portfolio demonstration**, not a production SaaS service. There is no user authentication, tenant separation, or encryption at rest. Never expose its port on the public internet without adding authentication, network protections, TLS and appropriate data controls. Saved text is stored in SQLite; deletion is not a secure erasure guarantee. Do not submit confidential information. Live provider responses may be inaccurate or incomplete; always review them. The live integration is tested with a mocked response, not a real paid request. Docker configuration is provided; verify the build on your machine before deployment.

Only pasted plain text is supported; PDF/DOCX attachment parsing and multi-turn chat are not included in v1.0. The history contains independent tasks. The demo mode is deliberately labeled and does not claim to be AI.

## Credits

Original portfolio application developed with AI-assisted tooling. No private client code, real customer data, or credentials are included. Review and customize the source, and be prepared to explain its design when presenting it.

MIT License.
