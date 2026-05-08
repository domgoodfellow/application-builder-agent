# AI App Builder

A local AI-powered application builder combining Next.js frontend with Python FastAPI backend, connected to Ollama for generative AI capabilities.

## Features

- **Projects Dashboard**: Create and manage multiple projects
- **Builder Workspace**: Edit active project with:
  - File tree navigation
  - Chat panel with streaming AI responses
  - File content preview
  - Settings for model selection and agent configuration
- **AI Integration**: Connect to local Ollama instance
- **File Management**: Safe, scoped file operations (list, read, write, patch)
- **Export**: Download projects as ZIP files
- **Agent System**: Controlled tool system where AI requests file actions through backend

## Project Structure

```
builder-up/
├── src/                          # Next.js frontend
│   ├── app/
│   │   ├── layout.tsx            # Root layout
│   │   ├── page.tsx              # Projects page
│   │   └── builder/
│   │       └── [id]/
│   │           └── page.tsx      # Builder workspace
│   ├── components/
│   │   ├── ChatPanel.tsx         # Chat interface with streaming
│   │   ├── FileTree.tsx          # Project file browser
│   │   ├── PreviewPanel.tsx      # File content preview
│   │   └── SettingsMenu.tsx      # Configuration options
│   ├── lib/
│   │   └── api.ts                # API client functions
│   └── types.ts                  # TypeScript type definitions
├── backend/                       # FastAPI backend
│   ├── main.py                   # FastAPI application
│   ├── config.py                 # Settings configuration
│   ├── models.py                 # Pydantic models
│   ├── file_tools.py             # File management with boundaries
│   ├── agent.py                  # AI agent with tool calling
│   ├── export.py                 # ZIP export functionality
│   ├── requirements.txt          # Python dependencies
│   ├── README.md                 # Backend documentation
│   └── .env.example              # Environment variables template
├── package.json                  # Frontend dependencies
├── next.config.ts                # Next.js configuration
├── tailwind.config.ts            # Tailwind CSS configuration
└── README.md                      # This file
```

## Prerequisites

- **Node.js 18+**: For Next.js frontend
- **Python 3.8+**: For FastAPI backend
- **Ollama**: Either local installation OR Ollama Cloud account

## Quick Start

### 1. Choose Your Ollama Provider

**Option A: Local Ollama** (Recommended for development)

Download and install from [ollama.ai](https://ollama.ai), then pull a model:

```bash
ollama pull mistral
# Or other models: llama2, neural-chat, dolphin-mixtral
ollama serve
```

Ollama will run on `http://localhost:11434`

**Option B: Ollama Cloud** (No installation needed)

1. Create an account at [ollama.ai](https://ollama.ai)
2. Get your API key from account settings
3. You'll use this key when configuring the backend

### 2. Start Frontend

```bash
cd path/to/builder-up
npm install
npm run dev
```

Frontend: `http://localhost:3000`

### 3. Start Backend

Open a new terminal:

```bash
cd path/to/builder-up/backend
python -m venv venv

# Activate venv
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt

# For local Ollama (default):
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000

# OR for Ollama Cloud, set environment variables first:
# Windows:
set OLLAMA_PROVIDER=cloud
set OLLAMA_API_KEY=your_api_key_here

# Mac/Linux:
export OLLAMA_PROVIDER=cloud
export OLLAMA_API_KEY=your_api_key_here

python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

Backend: `http://localhost:8000`
API Docs: `http://localhost:8000/docs`

## How It Works

### Frontend Flow
1. User creates a project on the Projects page
2. Enters the Builder workspace for that project
3. Browses files in the file tree
4. Selects files to view in the preview panel
5. Sends requests to the AI agent via chat panel
6. AI agent streams responses and can request file operations
7. User can export project as ZIP

### Backend Flow
1. FastAPI server handles project management
2. File operations are scoped to project directory boundaries
3. Agent receives user message and available tools
4. Agent uses controlled tool calling to request file operations
5. File tools execute within project sandbox
6. Responses stream back to frontend via WebSocket
7. Export endpoint creates ZIP of project files

### Security Model
- All file paths validated against project root
- Files outside project directory rejected
- File size limits (1MB default)
- Hidden files and common directories filtered
- No direct filesystem access - only through tool system

## API Endpoints

### Projects
- `POST /api/projects` - Create project
- `GET /api/projects` - List projects
- `GET /api/projects/{id}` - Get project details

### Files
- `POST /api/projects/{id}/files/list` - List files
- `POST /api/projects/{id}/files/read` - Read file
- `POST /api/projects/{id}/files/write` - Write file
- `POST /api/projects/{id}/files/patch` - Patch file

### Chat
- `WS /ws/chat/{id}` - WebSocket for streaming chat
- `POST /api/chat` - REST chat endpoint

### Export
- `GET /api/projects/{id}/export` - Download project ZIP

### System
- `GET /health` - Health check

## Configuration

### Backend (.env)

**For Local Ollama:**
```
HOST=127.0.0.1
PORT=8000
DEBUG=True
PROJECTS_DIR=./projects
OLLAMA_PROVIDER=local
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_DEFAULT_MODEL=mistral
AGENT_CONTEXT_SIZE=4096
AGENT_TEMPERATURE=0.7
```

**For Ollama Cloud:**
```
HOST=127.0.0.1
PORT=8000
DEBUG=True
PROJECTS_DIR=./projects
OLLAMA_PROVIDER=cloud
OLLAMA_CLOUD_API_URL=https://api.ollama.ai
OLLAMA_API_KEY=your_api_key_here
OLLAMA_DEFAULT_MODEL=mistral
AGENT_CONTEXT_SIZE=4096
AGENT_TEMPERATURE=0.7
```

### Runtime Configuration

You can also switch providers and configure settings directly in the UI:

1. Click the **Settings** gear icon in the builder
2. Select your provider: "Local Ollama" or "Ollama Cloud"
3. For cloud, enter your API key
4. Choose your model, temperature, and agent mode
5. Settings are sent with each chat request

### Frontend
Edit `src/lib/api.ts` to change API base URL:
```typescript
const API_BASE = "http://localhost:8000";
```

## Agent System

### Available Tools
The agent has access to these tools:
- **list_files**: Browse project directory structure
- **read_file**: Read file contents
- **write_file**: Create or overwrite files
- **patch_file**: Modify files by replacing text

### Tool Format
Agent responses with tool calls use this format:
```
[TOOL: tool_name] {"arg1": "value1", "arg2": "value2"}
```

Example:
```
[TOOL: write_file] {"path": "src/components/Button.tsx", "content": "..."}
```

### System Prompt
The agent is instructed to:
- Generate React/Tailwind components
- Use file tools to manage project structure
- Provide clear, helpful responses
- Validate file paths before operations

## Development

### Add New Tools
1. Add tool method to `FileTools` class in `backend/file_tools.py`
2. Add tool definition to `get_tool_definitions()` method
3. Add execution handler in `Agent._execute_tool()` in `backend/agent.py`
4. Update agent system prompt

### Customize Model
Change default model in backend config or through UI settings:
```
OLLAMA_DEFAULT_MODEL=llama2
```

Ensure model is available: `ollama pull llama2`

### Adjust Temperature
- `0.0-0.3`: Deterministic (good for code generation)
- `0.3-0.7`: Balanced (good for general use)
- `0.7-1.0`: Creative (good for brainstorming)

## Troubleshooting

### Backend connection fails
- Check Ollama is running (for local): `ollama serve`
- Verify backend running on port 8000
- Check CORS settings if frontend on different origin
- For cloud, verify internet connection

### Ollama model not found
- **Local**: Run `ollama pull mistral` (or desired model), then restart Ollama
- **Cloud**: Verify model is available in your Ollama Cloud account
- Check available models: `ollama list` (local) or account settings (cloud)

### Invalid API key (Ollama Cloud)
- Get your API key from [ollama.ai](https://ollama.ai) account settings
- Ensure the key is valid and not expired
- Check environment variable: `echo $OLLAMA_API_KEY` (Mac/Linux) or `echo %OLLAMA_API_KEY%` (Windows)
- Try updating the key in the Settings UI

### Cloud authentication errors
- Verify OLLAMA_PROVIDER is set to "cloud"
- Check OLLAMA_API_KEY is set correctly (no extra spaces)
- Ensure internet connection is stable
- Try re-entering the API key in the UI settings

### File operations fail
- Ensure file paths are within project directory
- Check file size is under 1MB
- Verify write permissions in project directory

### WebSocket connection issues
- Check browser console for detailed error
- Verify backend WebSocket endpoint accessible
- Try refreshing page
- Check firewall settings if using cloud provider

## Limitations

- Currently no drag-and-drop editor
- File size limit: 1MB per file
- Text-based files only
- Single model context per session
- No multi-project concurrent chat

## Future Enhancements

- [ ] Drag-and-drop component builder
- [ ] Real-time collaboration
- [ ] Code syntax highlighting
- [ ] Component library
- [ ] Version control integration
- [ ] Custom tool creation UI
- [ ] Model fine-tuning
- [ ] Image generation support

## License

MIT

## Contributing

Contributions welcome! Please submit issues and pull requests.

## Support

For issues or questions:
1. Check troubleshooting section
2. Review API documentation at `http://localhost:8000/docs`
3. Check backend logs for errors
4. Open an issue on GitHub
