# AI App Builder

Local AI app builder with a Next.js 16 frontend, a FastAPI backend, and Ollama-backed agent streaming.

## Stack

- Next.js 16 + React 19 + Tailwind CSS 4
- FastAPI + Pydantic + `aiofiles`
- NDJSON streaming for agent responses
- Project-scoped file tools guarded by backend path validation

## What This Branch Includes

- Project index with a merged shell and topbar experience
- Builder workspace with file tree, preview, and structured chat blocks
- Next.js proxy route at `POST /api/agent` for streaming backend responses
- Local and cloud Ollama model catalog support

## Project Layout

```text
builder-up/
|-- src/
|   |-- app/
|   |   |-- api/agent/route.ts
|   |   |-- builder/[id]/page.tsx
|   |   |-- layout.tsx
|   |   `-- page.tsx
|   |-- components/
|   |   |-- ai/
|   |   |-- shell/
|   |   `-- ui/
|   |-- lib/api.ts
|   `-- types.ts
|-- backend/
|   |-- agent.py
|   |-- config.py
|   |-- file_tools.py
|   |-- main.py
|   |-- models.py
|   |-- ollama.py
|   `-- README.md
|-- projects/
|-- .env.example
`-- run_backend.py
```

## Prerequisites

- Node.js 20+
- Python 3.11+ recommended
- Ollama running locally, or an Ollama Cloud API key

## Environment

Create `.env` in the repo root if you need to override frontend proxy values:

```bash
cp .env.example .env
```

Create `backend/.env` for backend settings:

```bash
cp backend/.env.example backend/.env
```

## Run The App

### Frontend

```bash
npm install
npm run dev
```

Frontend runs at `http://localhost:3000`.

### Backend

From the repo root:

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
cd ..
python run_backend.py
```

Backend runs at `http://localhost:8000`.
Swagger UI is available at `http://localhost:8000/docs`.

### Local Ollama

```bash
ollama serve
ollama pull mistral
```

### Ollama Cloud

Set `OLLAMA_PROVIDER=cloud` and provide `OLLAMA_API_KEY` in `backend/.env`, or enter the key in the builder settings panel for the current session.

## How The App Flows

1. Create a project from `/`.
2. Open `/builder/[id]`.
3. Browse files via backend-scoped file endpoints.
4. Send a message from the chat panel.
5. The frontend posts to `POST /api/agent`.
6. The Next.js route proxies the request to `POST /agent/stream` on the backend.
7. The backend streams NDJSON events such as `assistant_delta`, `tool_call`, `tool_result`, `code_block`, `error`, and `done`.

## API Overview

### Frontend proxy

- `POST /api/agent` - Proxies chat requests to the backend stream endpoint

### Backend project endpoints

- `POST /api/projects` - Create a project
- `GET /api/projects` - List projects
- `GET /api/projects/{project_id}` - Get one project
- `POST /api/projects/{project_id}/files/list` - List files under a project path
- `POST /api/projects/{project_id}/files/read` - Read a file
- `POST /api/projects/{project_id}/files/write` - Write a file
- `POST /api/projects/{project_id}/files/patch` - Replace one text segment in a file
- `GET /api/projects/{project_id}/export` - Download a ZIP export

### Backend agent and model endpoints

- `POST /agent/stream` - Stream NDJSON agent events
- `POST /api/chat` - Non-streaming chat aggregation endpoint
- `POST /api/ollama/models` - Fetch local and cloud model catalogs
- `GET /health` - Health check

## Notes

- File operations are limited to each project's directory.
- Hidden files are skipped during directory listing unless directly addressed.
- Large files over the backend limits are rejected.
- The frontend build is self-contained and does not rely on remote font fetches.

## Verification

- `npm run lint`
- `npm run build`

## Known Environment Caveat

The current Windows environment in this worktree cannot launch the configured Python executables cleanly, so backend runtime verification may require fixing the local Python installation or recreating the virtual environment.
