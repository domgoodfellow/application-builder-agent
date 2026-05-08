# AI App Builder — Agent Instructions

**Quick Summary**: Full-stack local AI app builder. Next.js frontend + FastAPI backend + Ollama integration. Project-scoped file operations with streaming AI agent responses.

## 🔴 CRITICAL: Next.js 16 Breaking Changes

**This is NOT the Next.js you know.** Before writing code:
- Read `node_modules/next/dist/docs/` for API differences
- React 19 introduces `use()` hook for Promise unwrapping in async component params
- Heed all deprecation notices in Next.js docs

## Architecture Overview

```
┌─ Next.js (port 3000) ──────────────────────┐
│ ChatPanel, FileTree, PreviewPanel          │
│ ↓ POST /api/agent (proxies to backend)     │
└─ FastAPI (port 8000) ─────────────────────┐
  │ Agent + FileTools (scoped to project)     │
  │ ↓ calls Ollama (localhost:11434)          │
  └─ Ollama (local or cloud)                  │
```

- **Frontend**: React 19 components + TypeScript + Tailwind
- **Backend**: FastAPI + Pydantic models + async file I/O
- **Integration**: Streaming NDJSON responses over HTTP
- **File Safety**: All file ops constrained to project directory via `FileTools._validate_path()`

## Development Workflow

**Start frontend:**
```bash
npm install && npm run dev  # http://localhost:3000
```

**Start backend** (in new terminal):
```bash
cd backend && python -m venv venv
# Activate: venv\Scripts\activate (Windows) or source venv/bin/activate
pip install -r requirements.txt
python run_backend.py  # or: python -m uvicorn backend.main:app --reload
```

**Start Ollama** (if local mode):
```bash
ollama serve  # http://localhost:11434
ollama pull mistral  # or chosen model
```

## Frontend Conventions

**Component Organization**:
- `src/components/shell/` — Layout wrappers (AppShell, Sidebar, Topbar)
- `src/components/ai/` — AI-specific rendering (ChatBlockRenderer, types)
- `src/components/ui/` — Reusable UI primitives (Panel)
- Top-level: Domain components (ChatPanel, FileTree, PreviewPanel, SettingsMenu)

**Key Patterns**:
- Use `"use client"` directive on interactive components
- State via React hooks only (no Redux/Zustand)
- Streaming: Use `response.body.getReader()` + `TextDecoder` to parse NDJSON lines
- Messages: Immutable state, spread operator for updates, typed `blocks` array

**TypeScript**:
- Strict mode enabled, path alias `@/*`
- Core types in [src/types.ts](src/types.ts): `Project`, `FileInfo`, `AgentConfig`
- AI types in [src/components/ai/types.ts](src/components/ai/types.ts): Discriminated unions for `ChatBlock` and `AgentEvent`

**API Client** ([lib/api.ts](src/lib/api.ts)):
- Functions per endpoint: `createProject()`, `listProjects()`, `readProjectFile()`, etc.
- Environment: `NEXT_PUBLIC_BACKEND_BASE_URL` (defaults to `http://localhost:8000`)
- File ops use POST (not GET) with JSON bodies
- Errors: Simple `.ok` checks with generic messages

## Backend Conventions

**Project Structure**:
- Projects stored as subdirectories in `./projects/` (configurable via `PROJECTS_DIR`)
- Metadata in `project.json` per project
- Each file operation scoped via `FileTools._validate_path()` (prevents directory escapes)

**Agent System** ([backend/agent.py](backend/agent.py)):
- **Tool format**: `[TOOL: <name>] {"key": "value"}` — regex parsed from Ollama response
- **Events**: `assistant_delta`, `tool_call`, `tool_result`, `error`, `done` (NDJSON streamed to client)
- **Streaming guard**: Holds back last 240 chars to avoid splitting tool calls mid-line
- **System prompt**: Injected with tool definitions and agent mode (generate/chat/debug)
- **Tool calling**: Emits `tool_call` before execution, `tool_result` after

**File Operations** ([backend/file_tools.py](backend/file_tools.py)):
- **Boundaries**: `.resolve().relative_to(project_root)` ensures no escapes
- **Safe ops**: `list_files` (skips `.`, `node_modules`, `__pycache__`), `read_file`, `write_file`, `patch_file`
- **Limits**: 1MB max file size for read/write (prevents memory issues)
- **Patch**: Single text replacement only (first occurrence)
- **Async**: Uses `aiofiles` for non-blocking I/O

**Configuration** ([backend/config.py](backend/config.py)):
- Environment variables via `.env` (use `.env.example` as template)
- **Ollama modes**:
  - `OLLAMA_PROVIDER=local` → `http://localhost:11434` (default)
  - `OLLAMA_PROVIDER=cloud` → requires `OLLAMA_API_KEY` header
- Model: Defaults to `"mistral"`, configurable per request
- Port: `8000` (FastAPI dev server)

**API Endpoints**:
- `POST /api/projects` — Create project
- `GET /api/projects` — List projects
- `GET /api/projects/{id}/files` — List files (path query param)
- `POST /api/projects/{id}/files/read` — Read file (JSON body: `{path: string}`)
- `POST /api/projects/{id}/files/write` — Write file (JSON body: `{path: string, content: string}`)
- `POST /api/projects/{id}/files/patch` — Patch file (JSON body: `{path, old_text, new_text}`)
- `POST /agent/stream` — Stream agent responses (body: `AgentStreamRequest`)
- `POST /api/projects/{id}/export` — Download as ZIP

## Integration Details

**Chat Flow**:
1. Frontend sends `{message, project_id, model, temperature}` to `POST /api/agent`
2. Next.js route proxies to `POST http://localhost:8000/agent/stream`
3. Backend creates `Agent`, streams events as NDJSON
4. Frontend reads lines, parses JSON, dispatches per event type

**Streaming Protocol**:
- Media type: `application/x-ndjson`
- Each line is valid JSON: `{type, data, ...}`
- Event types: `assistant_delta`, `tool_call`, `tool_result`, `code_block`, `artifact`, `error`, `done`

**Error Handling**:
- Frontend: Catch fetch errors, display error blocks
- Backend: HTTPException for validation, `error` event type for runtime failures
- Ollama: RequestErrors caught and yielded as error events

## Important Gotchas ⚠️

1. **Ollama must be running** for local mode (`localhost:11434`)
2. **Project isolation**: File ops constrained to project directory — paths outside raise `ValueError`
3. **File size limits**: 1MB max for read/write operations
4. **CORS permissive** (`allow_origins=["*"]`) — OK for local dev, not production
5. **No transaction support**: Concurrent file writes may conflict
6. **Streaming tail guard**: Last 240 chars held to avoid splitting tool calls — if tools parse incorrectly, check this
7. **Patch is first-match only**: Single text replacement per call
8. **React 19 `use()` hook**: Required for async component params (see [builder/[id]/page.tsx](src/app/builder/[id]/page.tsx#L13))
9. **Environment variables**: Use `NEXT_PUBLIC_*` prefix for frontend exposure
10. **Hidden files**: Listings skip `.git`, `.env`, etc., but can be explicitly read/written

## Common Tasks

### Add a new API endpoint
1. Define route handler in `src/app/api/{path}/route.ts` (Next.js App Router)
2. Implement backend endpoint in `backend/main.py`
3. Add client function in `src/lib/api.ts`
4. Call from component via `useSuspense()` or `useEffect()` hook

### Modify file operations
- Logic in [backend/file_tools.py](backend/file_tools.py)
- Always validate paths via `_validate_path()` to prevent escapes
- Update size limits in the same file

### Add a new agent tool
1. Add tool definition to system prompt in [backend/agent.py](backend/agent.py) (`system_prompt_template`)
2. Implement execution logic in same file (add elif branch for `tool_name`)
3. Emit `tool_call` event before, `tool_result` after
4. Return JSON payload as tool result

### Configure Ollama
- Local: Ensure `ollama serve` is running, model pulled via `ollama pull <model>`
- Cloud: Set `OLLAMA_PROVIDER=cloud` and `OLLAMA_API_KEY` in `.env`
- Frontend: Users can switch providers via SettingsMenu

### Debug streaming responses
- Frontend: Check browser DevTools Network tab, inspect streamed NDJSON lines
- Backend: Add `print()` statements, check `http://localhost:8000/docs` (Swagger UI)
- Verify NDJSON format: one valid JSON object per line

## Key Files Reference

**Frontend**:
- [src/app/builder/[id]/page.tsx](src/app/builder/[id]/page.tsx) — Builder workspace (uses React 19 `use()`)
- [src/components/ChatPanel.tsx](src/components/ChatPanel.tsx) — Chat with streaming
- [src/components/FileTree.tsx](src/components/FileTree.tsx) — File browser
- [src/lib/api.ts](src/lib/api.ts) — API client
- [src/types.ts](src/types.ts) — Core types

**Backend**:
- [backend/main.py](backend/main.py) — FastAPI app + endpoints
- [backend/agent.py](backend/agent.py) — Agent + tool calling
- [backend/file_tools.py](backend/file_tools.py) — File operations + boundaries
- [backend/config.py](backend/config.py) — Settings + env vars
- [backend/models.py](backend/models.py) — Pydantic models

**Config**:
- [package.json](package.json) — Frontend deps + scripts
- [backend/requirements.txt](backend/requirements.txt) — Backend deps
- [next.config.ts](next.config.ts) — Next.js config
- [tsconfig.json](tsconfig.json) — TypeScript strict mode + paths
- [eslint.config.mjs](eslint.config.mjs) — Next.js ESLint rules

## Documentation References

**Agent Skills** (specialized guidance for specific tasks):
- [.skills/frontend-development/SKILL.md](.skills/frontend-development/SKILL.md) — React 19, Next.js 16, streaming patterns, component organization, TypeScript strictness
- [.skills/backend-development/SKILL.md](.skills/backend-development/SKILL.md) — FastAPI, agent system, file operations, Ollama integration, async patterns

**Project Documentation**:
- [README.md](README.md) — Feature overview, installation & quick start, Ollama setup, environment variables
- [backend/README.md](backend/README.md) — Backend setup, Ollama provider switching, API endpoint docs
- [CHANGELOG.md](CHANGELOG.md) — Release history & conventions for documenting changes
