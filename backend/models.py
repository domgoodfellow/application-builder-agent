"""Pydantic models for the application."""
from datetime import datetime
from typing import Literal, Optional
import uuid

from pydantic import BaseModel, Field


class Project(BaseModel):
    """Project model."""

    id: str = Field(default_factory=lambda: str(uuid.uuid4())[:8])
    name: str
    description: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())


class FileInfo(BaseModel):
    """File information model."""

    name: str
    path: str
    is_dir: bool
    size: Optional[int] = None


class FileOperation(BaseModel):
    """File operation model."""

    path: str
    content: str


class PathRequest(BaseModel):
    """File path request body."""

    path: str = "."


class PatchFileRequest(BaseModel):
    """Patch file request body."""

    path: str
    old_text: str
    new_text: str


class AgentStreamRequest(BaseModel):
    """Streaming agent request."""

    project_id: str
    message: str
    model: Optional[str] = "mistral"
    temperature: Optional[float] = 0.7
    provider: Optional[str] = None
    api_key: Optional[str] = None
    selected_file: Optional[str] = None
    mode: Literal["generate", "chat", "debug"] = "generate"


class OllamaModelCatalogRequest(BaseModel):
    """Model catalog request."""

    api_key: Optional[str] = None


class OllamaModelInfo(BaseModel):
    """Normalized model metadata for the frontend."""

    id: str
    name: str
    display_name: str
    provider: Literal["local", "cloud"]
    size: Optional[int] = None
    size_label: Optional[str] = None
    parameter_size: Optional[str] = None
    quantization_level: Optional[str] = None
    modified_at: Optional[str] = None


class OllamaProviderCatalog(BaseModel):
    """Per-provider model list and availability state."""

    available: bool = False
    models: list[OllamaModelInfo] = Field(default_factory=list)
    error: Optional[str] = None


class OllamaModelCatalogResponse(BaseModel):
    """Combined local and cloud model catalog."""

    local: OllamaProviderCatalog
    cloud: OllamaProviderCatalog


class ToolDefinition(BaseModel):
    """Tool definition model."""

    name: str
    description: str
    parameters: dict
