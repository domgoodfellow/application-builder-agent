# Backend Development Skill

**Purpose**: Expert guidance for building and extending FastAPI + Python backend in this AI builder. Covers agent system, file operations with security boundaries, Ollama integration, async patterns, and tool calling architecture.

**When to use**: Implementing new endpoints, extending agent tools, modifying file operations, debugging streaming responses, or working on configuration and integrations.

---

## FastAPI + Python Essentials

### Setup & Running

**Environment**:
```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# Mac/Linux
source venv/bin/activate

pip install -r requirements.txt
```

**Development server**:
```bash
# Option 1: Reload on changes
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000

# Option 2: Using run_backend.py script
python run_backend.py

# Option 3: Direct module run
python -m uvicorn backend.main:app
```

**API Documentation** (auto-generated):
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### Project Structure

```
backend/
├── main.py              # FastAPI app, all endpoints
├── agent.py             # Agent + tool calling, streaming events
├── file_tools.py        # File operations with boundary checking
├── config.py            # Settings via pydantic-settings
├── models.py            # Pydantic request/response models
├── export.py            # ZIP export functionality
├── requirements.txt     # Python dependencies
├── .env                 # Environment variables (not in git)
├── .env.example         # Template for .env
├── README.md            # Backend-specific docs
└── projects/            # Per-project directories (not in git)
    └── <project-id>/
        ├── project.json # Project metadata
        └── <files>
```

---

## Architecture: Agent System

### Tool Calling Flow

**High-level flow** (see [backend/agent.py](backend/agent.py)):

```
1. Frontend sends chat message → POST /agent/stream
2. Backend creates Agent instance
3. Agent sends system prompt + message to Ollama
4. Ollama responds (streaming)
5. Agent parses response for tool calls via regex:
   - Extracts: [TOOL: list_files] {"path": "."}
   - Stores raw delta in buffer
6. When complete tool call found:
   - Emit tool_call event with name + args
   - Execute tool (e.g., list_files)
   - Emit tool_result event with output
   - Append result to context, continue
7. Stream all events (assistant_delta, tool_call, tool_result, etc.) as NDJSON
8. When Ollama finishes, emit "done" event
```

### Tool Format

Tools are extracted from Ollama response using regex pattern:

```
[TOOL: <tool_name>] {"key": "value"}
```

**Example tool calls in Ollama response**:
```
I'll help you explore the project. Let me list the files first.

[TOOL: list_files] {"path": "."}

Great! I can see the structure. Now let me read the main file:

[TOOL: read_file] {"path": "src/main.tsx"}
```

**Critical**: Tool calls MUST be on separate lines and properly formatted JSON.

### System Prompt Structure

System prompt is constructed in `agent.py` and includes:

1. **Role definition**: "You are an AI assistant helping to build applications..."
2. **Tool definitions**: List of available tools with signatures
3. **Context**: Selected file, project structure
4. **Mode-specific instructions**: "generate" (create files), "chat" (discuss), "debug" (fix)

**Adding a new tool**:
1. Add to system prompt template
2. Add elif branch in agent.py event loop to handle execution
3. Return JSON-serializable result (dict, list, string, number, bool)

### Event Types (NDJSON Stream)

Each line streamed to frontend is a JSON event:

```typescript
// Text generation (token streaming)
{ "type": "assistant_delta", "data": "some text" }

// Tool identified
{ "type": "tool_call", "tool_name": "list_files", "args": {"path": "."} }

// Tool result
{ "type": "tool_result", "data": "[project.json, src/, ...]" }

// Code block
{ "type": "code_block", "language": "python", "content": "..." }

// Error
{ "type": "error", "message": "Failed to read file: permission denied" }

// Stream end
{ "type": "done" }
```

---

## File Operations & Security

### Path Validation (Critical for Security)

All file operations MUST validate paths via `FileTools._validate_path()`:

```python
from pathlib import Path

def _validate_path(self, path: str) -> Path:
    """Ensures path is within project_root (prevents directory escapes)."""
    project_root = Path(self.project_root)
    target = (project_root / path).resolve()
    
    # This check ensures target is inside project_root
    try:
        target.relative_to(project_root)
    except ValueError:
        raise ValueError(f"Path {path} escapes project directory")
    
    return target
```

**Why this matters**:
- ❌ BAD: `read_file("../../../etc/passwd")` — would escape project!
- ✅ GOOD: Path validation rejects anything outside project_root

### File Operations

**List Files** ([file_tools.py](backend/file_tools.py)):
```python
async def list_files(self, path: str = ".") -> list[dict]:
    """List files/dirs in path, skipping hidden/build dirs."""
    target = self._validate_path(path)
    
    if not target.is_dir():
        raise ValueError(f"{path} is not a directory")
    
    items = []
    for item in sorted(target.iterdir()):
        # Skip: ., .git, node_modules, __pycache__, .env
        if item.name.startswith(".") or item.name in SKIP_DIRS:
            continue
        
        items.append({
            "name": item.name,
            "type": "dir" if item.is_dir() else "file",
            "path": str(item.relative_to(target)),
        })
    
    return items
```

**Read File** (1MB limit):
```python
async def read_file(self, path: str) -> str:
    target = self._validate_path(path)
    
    if not target.is_file():
        raise ValueError(f"{path} is not a file")
    
    size = target.stat().st_size
    if size > 1024 * 1024:  # 1MB limit
        raise ValueError(f"File too large: {size} bytes (max 1MB)")
    
    async with aiofiles.open(target, "r") as f:
        return await f.read()
```

**Write File** (creates parents, 1MB limit):
```python
async def write_file(self, path: str, content: str) -> dict:
    target = self._validate_path(path)
    
    if len(content) > 1024 * 1024:
        raise ValueError(f"Content too large: {len(content)} bytes (max 1MB)")
    
    # Create parent directories if needed
    target.parent.mkdir(parents=True, exist_ok=True)
    
    async with aiofiles.open(target, "w") as f:
        await f.write(content)
    
    return {"path": path, "size": len(content), "created": not target.exists()}
```

**Patch File** (first occurrence only):
```python
async def patch_file(self, path: str, old_text: str, new_text: str) -> dict:
    """Replace first occurrence of old_text with new_text."""
    content = await self.read_file(path)
    
    if old_text not in content:
        raise ValueError(f"Text not found in {path}")
    
    # Single replacement (first occurrence)
    new_content = content.replace(old_text, new_text, 1)
    
    await self.write_file(path, new_content)
    
    return {"path": path, "replaced": True}
```

### Boundaries Checklist

Before adding ANY file operation:
- [ ] Validate path via `_validate_path()`
- [ ] Check file size (prevent memory exhaustion)
- [ ] Document in system prompt why agents should use it
- [ ] Test with path like `../../../etc/passwd` (should fail)
- [ ] Test with absolute paths (should fail)

---

## Configuration & Environment

### Settings ([backend/config.py](backend/config.py))

Uses `pydantic-settings` to load from `.env`:

```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    HOST: str = "127.0.0.1"
    PORT: int = 8000
    DEBUG: bool = True
    PROJECTS_DIR: str = "./projects"
    
    OLLAMA_PROVIDER: str = "local"  # "local" or "cloud"
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_DEFAULT_MODEL: str = "mistral"
    OLLAMA_API_KEY: Optional[str] = None  # For cloud mode
    
    AGENT_TEMPERATURE: float = 0.7
    AGENT_CONTEXT_SIZE: int = 4096
    
    class Config:
        env_file = ".env"
        case_sensitive = True
```

### Environment Variables (.env)

Create `.env` file in `backend/` (not committed):

```bash
# Server
HOST=127.0.0.1
PORT=8000
DEBUG=True
PROJECTS_DIR=./projects

# Ollama Local (default)
OLLAMA_PROVIDER=local
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_DEFAULT_MODEL=mistral

# OR Ollama Cloud (uncomment to switch)
# OLLAMA_PROVIDER=cloud
# OLLAMA_API_KEY=your_key_here

# Agent
AGENT_TEMPERATURE=0.7
AGENT_CONTEXT_SIZE=4096
```

### Reading Settings

```python
from backend.config import Settings

settings = Settings()  # Loads from .env automatically

print(settings.OLLAMA_PROVIDER)  # "local" or "cloud"
print(settings.OLLAMA_DEFAULT_MODEL)  # "mistral"
```

---

## Ollama Integration

### Local Mode

**Prerequisites**:
- Ollama installed and running: `ollama serve`
- Model pulled: `ollama pull mistral`
- Accessible at `http://localhost:11434`

**API calls** (via `httpx`):
```python
import httpx

async def generate(prompt: str, model: str) -> str:
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "http://localhost:11434/api/generate",
            json={"model": model, "prompt": prompt, "stream": True},
            timeout=None,  # No timeout for long responses
        )
        response.raise_for_status()
        
        # Stream responses
        async for line in response.aiter_lines():
            data = json.loads(line)
            yield data.get("response", "")
```

### Cloud Mode

**Prerequisites**:
- Ollama Cloud account
- API key from account settings

**Configuration**:
```bash
OLLAMA_PROVIDER=cloud
OLLAMA_API_KEY=xxx
```

**API calls** (include Bearer auth):
```python
async def generate(prompt: str, model: str, api_key: str) -> str:
    headers = {"Authorization": f"Bearer {api_key}"}
    async with httpx.AsyncClient(headers=headers) as client:
        response = await client.post(
            "https://api.ollama.ai/api/generate",  # Different endpoint
            json={"model": model, "prompt": prompt, "stream": True},
            timeout=None,
        )
        response.raise_for_status()
        
        async for line in response.aiter_lines():
            data = json.loads(line)
            yield data.get("response", "")
```

### Error Handling

```python
import httpx

try:
    response = await client.post(...)
except httpx.RequestError as e:
    # Network error, server down, etc.
    yield {
        "type": "error",
        "message": f"Ollama connection failed: {e}"
    }
except httpx.HTTPStatusError as e:
    # HTTP error (4xx, 5xx)
    yield {
        "type": "error",
        "message": f"Ollama error: {e.response.status_code}"
    }
```

---

## Async Patterns

### Async Functions

Always use `async def` for I/O operations:

```python
# ✅ GOOD: Async file read
async def read_file_async(path: str) -> str:
    async with aiofiles.open(path, "r") as f:
        return await f.read()

# ❌ AVOID: Sync file read in async context
async def read_file_sync(path: str) -> str:
    with open(path, "r") as f:  # Blocks event loop!
        return f.read()

# ✅ GOOD: Async HTTP
async def fetch_data(url: str) -> dict:
    async with httpx.AsyncClient() as client:
        response = await client.get(url)
        return response.json()

# ❌ AVOID: Sync HTTP
async def fetch_data_sync(url: str) -> dict:
    import requests
    return requests.get(url).json()  # Blocks!
```

### FastAPI Route Handlers

```python
from fastapi import FastAPI

app = FastAPI()

# ✅ GOOD: Async endpoint (non-blocking)
@app.post("/api/files/read")
async def read_file_endpoint(req: ReadRequest) -> ReadResponse:
    content = await file_tools.read_file(req.path)
    return ReadResponse(content=content)

# ✅ GOOD: Streaming response
@app.post("/agent/stream")
async def agent_stream(req: AgentStreamRequest):
    async def event_generator():
        async for event in agent.stream_events(req):
            yield f"{json.dumps(event)}\n"
    
    return StreamingResponse(
        event_generator(),
        media_type="application/x-ndjson"
    )
```

### Concurrent Operations

Use `asyncio.gather()` for parallel operations:

```python
import asyncio

async def process_files(file_paths: list[str]) -> list[str]:
    """Read multiple files concurrently."""
    tasks = [read_file(path) for path in file_paths]
    contents = await asyncio.gather(*tasks)
    return contents
```

---

## Pydantic Models

### Request Models

```python
from pydantic import BaseModel, Field

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=10000)
    project_id: str
    model: str = "mistral"
    temperature: float = Field(0.7, ge=0.0, le=2.0)

class FilePathRequest(BaseModel):
    path: str = Field(..., description="Relative path within project")
```

### Response Models

```python
class ChatResponse(BaseModel):
    id: str
    text: str
    role: str = "assistant"

class FileListResponse(BaseModel):
    items: list[dict]
    path: str
```

### Validation

```python
try:
    request = ChatRequest(**json_data)
except ValidationError as e:
    # e.errors() contains field-level errors
    return {"error": str(e)}
```

---

## Common Backend Tasks

### Task: Add a New Agent Tool

1. **Update system prompt** in [backend/agent.py](backend/agent.py):
   ```python
   system_prompt_template = """
   Available tools:
   1. list_files: List files in a directory
      Format: [TOOL: list_files] {"path": "."}
   
   2. read_file: Read file contents
      Format: [TOOL: read_file] {"path": "src/main.py"}
   
   3. analyze_code: NEW TOOL - Analyze Python code structure
      Format: [TOOL: analyze_code] {"path": "src/main.py", "language": "python"}
   """
   ```

2. **Implement tool in FileTools or Agent**:
   ```python
   # In agent.py stream_events method
   elif tool_name == "analyze_code":
       result = await file_tools.analyze_code(args["path"], args["language"])
       yield {
           "type": "tool_result",
           "data": json.dumps(result)
       }
   ```

3. **Document in docstring** and **test** with curl:
   ```bash
   curl -X POST http://localhost:8000/agent/stream \
     -H "Content-Type: application/json" \
     -d '{"message": "analyze src/main.py", "project_id": "test-id"}'
   ```

### Task: Add a New Endpoint

1. **Define request/response models** in [backend/models.py](backend/models.py):
   ```python
   class AnalyzeRequest(BaseModel):
       path: str
       language: str
   
   class AnalyzeResponse(BaseModel):
       functions: list[str]
       classes: list[str]
   ```

2. **Add endpoint** in [backend/main.py](backend/main.py):
   ```python
   @app.post("/api/projects/{project_id}/analyze")
   async def analyze_project(
       project_id: str,
       request: AnalyzeRequest
   ) -> AnalyzeResponse:
       project_path = Path(settings.PROJECTS_DIR) / project_id
       file_tools = FileTools(str(project_path))
       
       result = await file_tools.analyze_code(request.path, request.language)
       return AnalyzeResponse(**result)
   ```

3. **Call from frontend** via [src/lib/api.ts](src/lib/api.ts)

### Task: Modify File Size Limit

Edit in [backend/file_tools.py](backend/file_tools.py):

```python
# Current
MAX_FILE_SIZE = 1024 * 1024  # 1MB

# To increase to 5MB
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB
```

Then update frontend error handling and test with large files.

### Task: Switch Ollama Provider at Runtime

Frontend sends `provider` and `api_key` in request:

```python
@app.post("/agent/stream")
async def agent_stream(req: AgentStreamRequest):
    # Use request provider if provided, else use config default
    provider = req.provider or settings.OLLAMA_PROVIDER
    api_key = req.api_key or settings.OLLAMA_API_KEY
    
    agent = Agent(
        project_path=project_path,
        model=req.model,
        provider=provider,
        api_key=api_key,
    )
    
    async for event in agent.stream_events(req.message):
        yield f"{json.dumps(event)}\n"
```

---

## Testing & Debugging

### Manual Testing with curl

**Test agent streaming**:
```bash
curl -X POST http://localhost:8000/agent/stream \
  -H "Content-Type: application/json" \
  -d '{
    "message": "List the files in this project",
    "project_id": "test-project",
    "model": "mistral",
    "temperature": 0.7
  }'
```

**Test file operations**:
```bash
# Read file
curl -X POST http://localhost:8000/api/projects/test/files/read \
  -H "Content-Type: application/json" \
  -d '{"path": "test.txt"}'

# List files
curl -X GET "http://localhost:8000/api/projects/test/files?path=."
```

### Debugging with Swagger UI

Visit `http://localhost:8000/docs` to:
- See all endpoints with parameter docs
- Test endpoints with "Try it out" button
- View request/response schemas
- Copy curl commands

### Logging

```python
import logging

logger = logging.getLogger(__name__)

@app.post("/agent/stream")
async def agent_stream(req: AgentStreamRequest):
    logger.info(f"Streaming for project: {req.project_id}")
    
    try:
        async for event in agent.stream_events(req.message):
            logger.debug(f"Event: {event['type']}")
            yield f"{json.dumps(event)}\n"
    except Exception as e:
        logger.error(f"Stream error: {e}", exc_info=True)
        yield json.dumps({"type": "error", "message": str(e)}) + "\n"
```

### Debugging Streaming Issues

**Problem**: Tool calls not parsed correctly

**Checklist**:
1. Check tool format in Ollama response: `[TOOL: name] {json}`
2. Look at `STREAM_TAIL_GUARD` constant (240 chars) — might be cutting off
3. Print raw buffer in agent.py to see what's being parsed
4. Check regex pattern matches: `TOOL_CALL_PATTERN`, `CODE_BLOCK_PATTERN`

**Problem**: File operations failing

**Checklist**:
1. Verify path validation: `_validate_path()` rejects `/etc/passwd`?
2. Check file size: Is it under 1MB?
3. Check permissions: Can backend write to `projects/` dir?
4. Test with absolute vs relative paths

---

## Common Pitfalls & Solutions

| Pitfall | Symptom | Solution |
|---------|---------|----------|
| **Blocking I/O in async** | Slow responses, other requests stall | Use `aiofiles`, `httpx` (async), not `open()` or `requests` |
| **Missing await** | Code runs sync, futures not awaited | Check `async def`, add `await` before every async call |
| **Path escape vulnerability** | Security breach, `read_file("../../../etc/passwd")` works | Always call `_validate_path()` first |
| **Ollama not running** | "Connection refused" error | Ensure `ollama serve` is running on correct port |
| **File size > 1MB** | Truncated reads, memory issues | Check size before read, reject large files |
| **Regex tool parsing fails** | Tool calls ignored, response continues | Check tool format matches regex, verify JSON validity |
| **Unhandled exceptions in streaming** | Stream stops abruptly, no error message | Wrap stream in try-catch, emit error event |
| **CORS errors from frontend** | 403 response, headers rejected | Check `allow_origins` in CORS middleware |
| **Environment variable not loaded** | Settings default to hardcoded values | Verify `.env` file exists, restart backend after editing |

---

## Files to Review Before Coding

Before implementing backend features, review:

- [backend/main.py](backend/main.py) — Endpoint structure, error handling
- [backend/agent.py](backend/agent.py) — Agent architecture, tool parsing
- [backend/file_tools.py](backend/file_tools.py) — Path validation, file ops, boundaries
- [backend/config.py](backend/config.py) — Settings, environment loading
- [backend/models.py](backend/models.py) — Request/response types
- [AGENTS.md](AGENTS.md) — Full-stack overview
- [backend/README.md](backend/README.md) — Running backend, provider switching

---

## Dependencies Reference

See [backend/requirements.txt](backend/requirements.txt):

| Package | Version | Purpose |
|---------|---------|---------|
| `fastapi` | 0.104.1 | Web framework |
| `uvicorn` | 0.24.0 | ASGI server |
| `pydantic` | 2.5.0 | Data validation |
| `pydantic-settings` | 2.1.0 | Environment config |
| `httpx` | 0.25.1 | Async HTTP client (Ollama) |
| `aiofiles` | 23.2.1 | Async file I/O |
| `python-dotenv` | 1.0.0 | .env loader |

**To add a dependency**:
1. `pip install <package>`
2. Add to `requirements.txt`
3. Add to `backend/imports` if needed
4. Update `.env.example` if adds new settings
5. Document in [backend/README.md](backend/README.md)

---

## Resources

- [FastAPI Docs](https://fastapi.tiangolo.com/) — Official docs, tutorials
- [Pydantic Docs](https://docs.pydantic.dev/) — Data validation, models
- [AsyncIO Guide](https://docs.python.org/3/library/asyncio.html) — Async patterns
- [Ollama API Docs](https://github.com/ollama/ollama/blob/main/docs/api.md) — Endpoints, streaming
- [HTTPX Docs](https://www.python-httpx.org/) — Async HTTP client
- Local files: See "Files to Review" section above
