"""File management tools for project workspaces"""
import os
from pathlib import Path
from typing import List, Optional
import aiofiles

from .models import FileInfo


class FileTools:
    """Safe file management within project boundaries"""
    
    def __init__(self, project_id: str, projects_base_dir: str):
        self.project_id = project_id
        self.project_root = Path(projects_base_dir) / project_id
        self.project_root.mkdir(parents=True, exist_ok=True)
    
    def _validate_path(self, file_path: str) -> Path:
        """Validate that the path is within project boundaries"""
        # Normalize the path
        if file_path == "." or file_path == "":
            return self.project_root
        
        # Convert to absolute path relative to project
        target_path = (self.project_root / file_path).resolve()
        
        # Ensure the path is within project bounds
        try:
            target_path.relative_to(self.project_root)
        except ValueError:
            raise ValueError(f"Path {file_path} is outside project boundaries")
        
        return target_path
    
    async def list_files(self, path: str = ".") -> List[FileInfo]:
        """List files in a directory"""
        dir_path = self._validate_path(path)
        
        if not dir_path.exists():
            raise ValueError(f"Directory {path} does not exist")
        
        if not dir_path.is_dir():
            raise ValueError(f"{path} is not a directory")
        
        files = []
        for item in sorted(dir_path.iterdir()):
            # Skip hidden files and common directories
            if item.name.startswith(".") or item.name in ["node_modules", "__pycache__", ".git"]:
                continue
            
            rel_path = str(item.relative_to(self.project_root))
            size = None
            if item.is_file():
                size = item.stat().st_size
            
            files.append(FileInfo(
                name=item.name,
                path=rel_path,
                is_dir=item.is_dir(),
                size=size,
            ))
        
        return files
    
    async def read_file(self, path: str) -> str:
        """Read a file from the project"""
        file_path = self._validate_path(path)
        
        if not file_path.exists():
            raise FileNotFoundError(f"File {path} not found")
        
        if not file_path.is_file():
            raise ValueError(f"{path} is not a file")
        
        # Limit file size to prevent memory issues
        if file_path.stat().st_size > 1_000_000:  # 1MB limit
            raise ValueError(f"File {path} is too large (max 1MB)")
        
        async with aiofiles.open(file_path, "r", encoding="utf-8") as f:
            return await f.read()
    
    async def write_file(self, path: str, content: str) -> None:
        """Write a file to the project"""
        file_path = self._validate_path(path)
        
        # Create parent directories if needed
        file_path.parent.mkdir(parents=True, exist_ok=True)
        
        # Limit file size
        if len(content) > 1_000_000:  # 1MB limit
            raise ValueError("Content too large (max 1MB)")
        
        async with aiofiles.open(file_path, "w", encoding="utf-8") as f:
            await f.write(content)
    
    async def patch_file(self, path: str, old_text: str, new_text: str) -> None:
        """Patch (modify) a file by replacing text"""
        file_path = self._validate_path(path)
        
        if not file_path.exists():
            raise FileNotFoundError(f"File {path} not found")
        
        if not file_path.is_file():
            raise ValueError(f"{path} is not a file")
        
        # Read current content
        async with aiofiles.open(file_path, "r", encoding="utf-8") as f:
            content = await f.read()
        
        # Check if old_text exists
        if old_text not in content:
            raise ValueError(f"Text to replace not found in {path}")
        
        # Replace (only first occurrence)
        new_content = content.replace(old_text, new_text, 1)
        
        # Limit file size
        if len(new_content) > 1_000_000:  # 1MB limit
            raise ValueError("Resulting content too large (max 1MB)")
        
        # Write back
        async with aiofiles.open(file_path, "w", encoding="utf-8") as f:
            await f.write(new_content)
    
    def get_tool_definitions(self) -> List[dict]:
        """Get available tools for the agent"""
        return [
            {
                "name": "list_files",
                "description": "List files in a project directory",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "path": {"type": "string", "description": "Directory path (default: '.')"}
                    }
                }
            },
            {
                "name": "read_file",
                "description": "Read a file from the project",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "path": {"type": "string", "description": "File path to read"}
                    },
                    "required": ["path"]
                }
            },
            {
                "name": "write_file",
                "description": "Write or create a file in the project",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "path": {"type": "string", "description": "File path"},
                        "content": {"type": "string", "description": "File content"}
                    },
                    "required": ["path", "content"]
                }
            },
            {
                "name": "patch_file",
                "description": "Patch (modify) a file by replacing text",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "path": {"type": "string", "description": "File path"},
                        "old_text": {"type": "string", "description": "Text to replace"},
                        "new_text": {"type": "string", "description": "New text"}
                    },
                    "required": ["path", "old_text", "new_text"]
                }
            }
        ]
