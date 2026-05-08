"""Pydantic models for the application"""
from datetime import datetime
from typing import Optional
import uuid
from pydantic import BaseModel, Field


class Project(BaseModel):
    """Project model"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4())[:8])
    name: str
    description: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())


class FileInfo(BaseModel):
    """File information model"""
    name: str
    path: str
    is_dir: bool
    size: Optional[int] = None


class FileOperation(BaseModel):
    """File operation model"""
    path: str
    content: str


class ChatMessage(BaseModel):
    """Chat message model"""
    role: str  # "user" or "assistant"
    content: str


class ToolDefinition(BaseModel):
    """Tool definition model"""
    name: str
    description: str
    parameters: dict
