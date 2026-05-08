# Backend

FastAPI backend for the AI App Builder.

## Setup

From the repository root:

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
cd ..
python run_backend.py
```

The API starts on `http://localhost:8000` by default.

## Environment

Copy the template and adjust values as needed:

```bash
cp backend/.env.example backend/.env
```

Important settings:

```env
HOST=127.0.0.1
PORT=8000
DEBUG=True
PROJECTS_DIR=./projects
OLLAMA_PROVIDER=local
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_CLOUD_API_URL=https://api.ollama.ai
OLLAMA_API_KEY=
OLLAMA_DEFAULT_MODEL=deepseek-v4-flash:cloud
AGENT_CONTEXT_SIZE=4096
AGENT_TEMPERATURE=0.7
```

## Endpoints

- `POST /api/projects`
- `GET /api/projects`
- `GET /api/projects/{project_id}`
- `POST /api/projects/{project_id}/files/list`
- `POST /api/projects/{project_id}/files/read`
- `POST /api/projects/{project_id}/files/write`
- `POST /api/projects/{project_id}/files/patch`
- `GET /api/projects/{project_id}/export`
- `POST /agent/stream`
- `POST /api/chat`
- `POST /api/ollama/models`
- `GET /health`

## Streaming

`POST /agent/stream` returns `application/x-ndjson`. Each line is a JSON event. Current event types include:

- `assistant_delta`
- `reasoning_delta`
- `tool_call`
- `tool_result`
- `code_block`
- `artifact`
- `error`
- `done`

## Ollama Providers

### Local

- Keep `OLLAMA_PROVIDER=local`
- Run `ollama serve`
- Pull at least one model such as `ollama pull mistral`

### Cloud

- Set `OLLAMA_PROVIDER=cloud`
- Set `OLLAMA_API_KEY`
- Optionally override the key per request from the frontend settings menu

## Notes

- File access is constrained by `FileTools._validate_path()`.
- Directory listings skip hidden files and common dependency caches.
- Patch operations replace only the first matching occurrence.
- If Python launchers fail on this machine, recreate the virtual environment after fixing the local Python installation.
