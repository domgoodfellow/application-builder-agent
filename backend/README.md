# Backend Setup Instructions

## Installation

1. Create a Python virtual environment:
```bash
python -m venv venv
```

2. Activate the virtual environment:
```bash
# On Windows
venv\Scripts\activate

# On Mac/Linux
source venv/bin/activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

## Running the Backend

### Option 1: Local Ollama (Default)

Make sure you have Ollama running locally:
```bash
ollama serve
```

Then start the FastAPI backend:
```bash
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

### Option 2: Ollama Cloud

1. Sign up for Ollama Cloud at [ollama.ai](https://ollama.ai)
2. Get your API key from your account settings
3. Set environment variables:
```bash
# On Windows
set OLLAMA_PROVIDER=cloud
set OLLAMA_API_KEY=your_api_key_here

# On Mac/Linux
export OLLAMA_PROVIDER=cloud
export OLLAMA_API_KEY=your_api_key_here
```

4. Start the backend:
```bash
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

Or simply:
```bash
python run_backend.py
```

The API will be available at `http://localhost:8000`
- API docs: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Configuration

Create a `.env` file in the backend directory to customize settings:

```
HOST=127.0.0.1
PORT=8000
DEBUG=True
PROJECTS_DIR=./projects

# Local Ollama (default)
OLLAMA_PROVIDER=local
OLLAMA_BASE_URL=http://localhost:11434

# OR Ollama Cloud
# OLLAMA_PROVIDER=cloud
# OLLAMA_CLOUD_API_URL=https://api.ollama.ai
# OLLAMA_API_KEY=your_api_key_here

OLLAMA_DEFAULT_MODEL=mistral
```

## Switching Providers at Runtime

You can also switch between local and cloud providers in the UI:
1. Click the settings icon in the builder
2. Select "Provider" dropdown
3. Choose "Local Ollama" or "Ollama Cloud"
4. If using cloud, enter your API key
5. Start chatting!

The frontend will pass your configuration to the backend for each request.

## API Endpoints

- `GET /health` - Health check
- `POST /api/projects` - Create a new project
- `GET /api/projects` - List all projects
- `GET /api/projects/{project_id}` - Get project details
- `POST /api/projects/{project_id}/files/list` - List files
- `POST /api/projects/{project_id}/files/read` - Read a file
- `POST /api/projects/{project_id}/files/write` - Write a file
- `POST /api/projects/{project_id}/files/patch` - Patch a file
- `WS /ws/chat/{project_id}` - WebSocket for streaming chat
- `POST /api/chat` - REST endpoint for chat

## Notes

- All file operations are scoped to the project directory
- Files larger than 1MB cannot be read or written
- The agent cannot access files outside the project workspace
- WebSocket connection is recommended for streaming responses
- For Ollama Cloud, you must have a valid API key in the configuration or provide it via the UI

