"""Main FastAPI application for AI App Builder"""
import asyncio
import json
import os
from pathlib import Path
from typing import Optional
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
import httpx
import aiofiles

from .config import Settings
from .models import Project, FileOperation, ChatMessage
from .file_tools import FileTools
from .agent import Agent
from .export import create_project_zip

settings = Settings()


# Application lifespan
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("Starting AI App Builder Backend")
    yield
    # Shutdown
    print("Shutting down AI App Builder Backend")


# Initialize FastAPI app
app = FastAPI(
    title="AI App Builder",
    description="Local AI-powered app builder with project file management",
    version="1.0.0",
    lifespan=lifespan,
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request/Response Models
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
    provider: Optional[str] = None  # "local" or "cloud"
    api_key: Optional[str] = None


class ToolCall(BaseModel):
    tool: str
    args: dict


# Project Management
@app.post("/api/projects", response_model=ProjectResponse)
async def create_project(req: CreateProjectRequest):
    """Create a new project"""
    project = Project(name=req.name, description=req.description)
    project_path = Path(settings.PROJECTS_DIR) / project.id
    project_path.mkdir(parents=True, exist_ok=True)
    
    # Create project metadata file
    metadata_file = project_path / "project.json"
    async with aiofiles.open(metadata_file, "w") as f:
        await f.write(project.model_dump_json())
    
    return ProjectResponse(
        id=project.id,
        name=project.name,
        description=project.description,
        path=str(project_path),
        created_at=project.created_at,
    )


@app.get("/api/projects")
async def list_projects():
    """List all projects"""
    projects_dir = Path(settings.PROJECTS_DIR)
    projects_dir.mkdir(parents=True, exist_ok=True)
    
    projects = []
    for project_dir in projects_dir.iterdir():
        if project_dir.is_dir():
            metadata_file = project_dir / "project.json"
            if metadata_file.exists():
                async with aiofiles.open(metadata_file, "r") as f:
                    content = await f.read()
                    project_data = json.loads(content)
                    projects.append(ProjectResponse(
                        id=project_data["id"],
                        name=project_data["name"],
                        description=project_data.get("description"),
                        path=str(project_dir),
                        created_at=project_data["created_at"],
                    ))
    
    return {"projects": projects}


@app.get("/api/projects/{project_id}")
async def get_project(project_id: str):
    """Get project details"""
    project_path = Path(settings.PROJECTS_DIR) / project_id
    metadata_file = project_path / "project.json"
    
    if not metadata_file.exists():
        raise HTTPException(status_code=404, detail="Project not found")
    
    async with aiofiles.open(metadata_file, "r") as f:
        content = await f.read()
        project_data = json.loads(content)
    
    return ProjectResponse(
        id=project_data["id"],
        name=project_data["name"],
        description=project_data.get("description"),
        path=str(project_path),
        created_at=project_data["created_at"],
    )


# File Management Tools
@app.post("/api/projects/{project_id}/files/list")
async def list_files(project_id: str, path: str = "."):
    """List files in project directory"""
    file_tools = FileTools(project_id, settings.PROJECTS_DIR)
    try:
        files = await file_tools.list_files(path)
        return {"files": files}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/projects/{project_id}/files/read")
async def read_file(project_id: str, path: str):
    """Read a file from the project"""
    file_tools = FileTools(project_id, settings.PROJECTS_DIR)
    try:
        content = await file_tools.read_file(path)
        return {"content": content, "path": path}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="File not found")


@app.post("/api/projects/{project_id}/files/write")
async def write_file(project_id: str, request: FileOperation):
    """Write a file to the project"""
    file_tools = FileTools(project_id, settings.PROJECTS_DIR)
    try:
        await file_tools.write_file(request.path, request.content)
        return {"success": True, "path": request.path}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/projects/{project_id}/files/patch")
async def patch_file(project_id: str, request: dict):
    """Patch (modify) a file in the project"""
    file_tools = FileTools(project_id, settings.PROJECTS_DIR)
    path = request.get("path")
    old_text = request.get("old_text")
    new_text = request.get("new_text")
    
    if not all([path, old_text, new_text]):
        raise HTTPException(status_code=400, detail="Missing required fields")
    
    try:
        await file_tools.patch_file(path, old_text, new_text)
        return {"success": True, "path": path}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="File not found")


# Chat with Agent
@app.websocket("/ws/chat/{project_id}")
async def websocket_chat(websocket: WebSocket, project_id: str):
    """WebSocket endpoint for streaming chat with the agent"""
    await websocket.accept()
    
    agent = Agent(project_id, settings)
    file_tools = FileTools(project_id, settings.PROJECTS_DIR)
    
    try:
        while True:
            data = await websocket.receive_json()
            message = data.get("message", "")
            model = data.get("model", "mistral")
            provider = data.get("provider")
            api_key = data.get("api_key")
            temperature = data.get("temperature", 0.7)
            
            if not message:
                await websocket.send_json({"error": "Empty message"})
                continue
            
            try:
                # Stream chat response
                async for chunk in agent.chat_stream(
                    message,
                    model=model,
                    file_tools=file_tools,
                    temperature=temperature,
                    provider=provider,
                    api_key=api_key,
                ):
                    await websocket.send_json(chunk)
            except Exception as e:
                await websocket.send_json({"error": str(e)})
    except Exception as e:
        print(f"WebSocket error: {e}")


@app.post("/api/chat")
async def chat_endpoint(request: ChatRequest):
    """REST endpoint for chat (non-streaming)"""
    agent = Agent(request.project_id, settings)
    file_tools = FileTools(request.project_id, settings.PROJECTS_DIR)
    
    try:
        response_text = ""
        async for chunk in agent.chat_stream(
            request.message,
            model=request.model,
            file_tools=file_tools,
            temperature=request.temperature or 0.7,
            provider=request.provider,
            api_key=request.api_key,
        ):
            if "content" in chunk:
                response_text += chunk["content"]
        
        return {"response": response_text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Export
@app.get("/api/projects/{project_id}/export")
async def export_project(project_id: str):
    """Export project as ZIP file"""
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
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Health check
@app.get("/health")
async def health():
    """Health check endpoint"""
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(
        app,
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
    )
