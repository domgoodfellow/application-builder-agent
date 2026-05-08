"""Main FastAPI application for AI App Builder."""
import asyncio
import json
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

import aiofiles
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel, Field

from .agent import Agent
from .config import Settings
from .export import create_project_zip
from .file_tools import FileTools
from .models import (
    AgentStreamRequest,
    FileOperation,
    OllamaModelCatalogRequest,
    OllamaModelCatalogResponse,
    OllamaProviderCatalog,
    PatchFileRequest,
    PathRequest,
    Project,
)
from .ollama import list_models

settings = Settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Starting AI App Builder Backend")
    yield
    print("Shutting down AI App Builder Backend")


app = FastAPI(
    title="AI App Builder",
    description="Local AI-powered app builder with project file management",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class CreateProjectRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None


class ProjectResponse(BaseModel):
    id: str
    name: str
    description: Optional[str]
    path: str
    created_at: str


class ChatRequest(BaseModel):
    message: str
    project_id: str
    model: Optional[str] = "mistral"
    temperature: Optional[float] = 0.7
    provider: Optional[str] = None
    api_key: Optional[str] = None


def _format_model_catalog_error(provider: str, error: Exception) -> str:
    if isinstance(error, ValueError):
        return str(error)

    if isinstance(error, httpx.HTTPStatusError):
        return (
            f"{provider.title()} Ollama request failed with "
            f"HTTP {error.response.status_code}."
        )

    if isinstance(error, httpx.RequestError):
        if provider == "local":
            return f"Unable to reach local Ollama at {settings.OLLAMA_BASE_URL}."
        return "Unable to reach Ollama Cloud."

    return str(error)


async def _load_provider_catalog(
    provider: str, api_key: Optional[str]
) -> OllamaProviderCatalog:
    try:
        models = await list_models(settings, provider=provider, api_key=api_key)
        return OllamaProviderCatalog(available=True, models=models)
    except Exception as error:
        return OllamaProviderCatalog(
            available=False,
            error=_format_model_catalog_error(provider, error),
        )


@app.post("/api/projects", response_model=ProjectResponse)
async def create_project(req: CreateProjectRequest):
    project = Project(name=req.name, description=req.description)
    project_path = Path(settings.PROJECTS_DIR) / project.id
    project_path.mkdir(parents=True, exist_ok=True)

    metadata_file = project_path / "project.json"
    async with aiofiles.open(metadata_file, "w") as handle:
        await handle.write(project.model_dump_json())

    return ProjectResponse(
        id=project.id,
        name=project.name,
        description=project.description,
        path=str(project_path),
        created_at=project.created_at,
    )


@app.get("/api/projects")
async def list_projects():
    projects_dir = Path(settings.PROJECTS_DIR)
    projects_dir.mkdir(parents=True, exist_ok=True)

    projects = []
    for project_dir in projects_dir.iterdir():
        if project_dir.is_dir():
            metadata_file = project_dir / "project.json"
            if metadata_file.exists():
                async with aiofiles.open(metadata_file, "r") as handle:
                    content = await handle.read()
                    project_data = json.loads(content)
                    projects.append(
                        ProjectResponse(
                            id=project_data["id"],
                            name=project_data["name"],
                            description=project_data.get("description"),
                            path=str(project_dir),
                            created_at=project_data["created_at"],
                        )
                    )

    return {"projects": projects}


@app.get("/api/projects/{project_id}")
async def get_project(project_id: str):
    project_path = Path(settings.PROJECTS_DIR) / project_id
    metadata_file = project_path / "project.json"

    if not metadata_file.exists():
        raise HTTPException(status_code=404, detail="Project not found")

    async with aiofiles.open(metadata_file, "r") as handle:
        content = await handle.read()
        project_data = json.loads(content)

    return ProjectResponse(
        id=project_data["id"],
        name=project_data["name"],
        description=project_data.get("description"),
        path=str(project_path),
        created_at=project_data["created_at"],
    )


@app.post("/api/projects/{project_id}/files/list")
async def list_files(project_id: str, request: PathRequest):
    file_tools = FileTools(project_id, settings.PROJECTS_DIR)
    try:
        files = await file_tools.list_files(request.path)
        return {"files": files}
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.post("/api/projects/{project_id}/files/read")
async def read_file(project_id: str, request: PathRequest):
    file_tools = FileTools(project_id, settings.PROJECTS_DIR)
    try:
        content = await file_tools.read_file(request.path)
        return {"content": content, "path": request.path}
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="File not found")


@app.post("/api/projects/{project_id}/files/write")
async def write_file(project_id: str, request: FileOperation):
    file_tools = FileTools(project_id, settings.PROJECTS_DIR)
    try:
        await file_tools.write_file(request.path, request.content)
        return {"success": True, "path": request.path}
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.post("/api/projects/{project_id}/files/patch")
async def patch_file(project_id: str, request: PatchFileRequest):
    file_tools = FileTools(project_id, settings.PROJECTS_DIR)
    try:
        await file_tools.patch_file(request.path, request.old_text, request.new_text)
        return {"success": True, "path": request.path}
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="File not found")


@app.post("/agent/stream")
async def stream_agent(request: AgentStreamRequest):
    agent = Agent(request.project_id, settings)
    file_tools = FileTools(request.project_id, settings.PROJECTS_DIR)

    async def event_stream():
        async for event in agent.stream_events(request, file_tools=file_tools):
            yield json.dumps(event, ensure_ascii=False) + "\n"

    return StreamingResponse(
        event_stream(),
        media_type="application/x-ndjson",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "X-Content-Type-Options": "nosniff",
        },
    )


@app.post("/api/ollama/models", response_model=OllamaModelCatalogResponse)
async def ollama_model_catalog(request: OllamaModelCatalogRequest):
    local_catalog, cloud_catalog = await asyncio.gather(
        _load_provider_catalog("local", request.api_key),
        _load_provider_catalog("cloud", request.api_key),
    )

    return OllamaModelCatalogResponse(
        local=local_catalog,
        cloud=cloud_catalog,
    )


@app.post("/api/chat")
async def chat_endpoint(request: ChatRequest):
    stream_request = AgentStreamRequest(
        project_id=request.project_id,
        message=request.message,
        model=request.model,
        temperature=request.temperature,
        provider=request.provider,
        api_key=request.api_key,
    )
    agent = Agent(request.project_id, settings)
    file_tools = FileTools(request.project_id, settings.PROJECTS_DIR)

    try:
        response_text = ""
        async for event in agent.stream_events(stream_request, file_tools=file_tools):
            if event.get("type") == "assistant_delta":
                response_text += event.get("text", "")
        return {"response": response_text}
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.get("/api/projects/{project_id}/export")
async def export_project(project_id: str):
    project_path = Path(settings.PROJECTS_DIR) / project_id

    if not project_path.exists():
        raise HTTPException(status_code=404, detail="Project not found")

    try:
        zip_buffer = await create_project_zip(str(project_path))
        return FileResponse(
            path=zip_buffer,
            filename=f"{project_id}.zip",
            media_type="application/zip",
        )
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.get("/health")
async def health():
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app,
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
    )
