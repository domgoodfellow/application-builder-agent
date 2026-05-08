"""ZIP export functionality for projects"""
import os
import io
import zipfile
from pathlib import Path
from typing import BinaryIO


async def create_project_zip(project_path: str) -> BinaryIO:
    """Create a ZIP file of the entire project"""
    project_path_obj = Path(project_path)
    
    if not project_path_obj.exists():
        raise ValueError(f"Project path {project_path} does not exist")
    
    # Create ZIP in memory
    zip_buffer = io.BytesIO()
    
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        # Walk through project directory
        for root, dirs, files in os.walk(project_path_obj):
            # Skip hidden directories and common ignore patterns
            dirs[:] = [
                d for d in dirs
                if not d.startswith(".") and d not in ["node_modules", "__pycache__"]
            ]
            
            for file in files:
                if file.startswith("."):
                    continue
                
                file_path = Path(root) / file
                arcname = file_path.relative_to(project_path_obj.parent)
                zf.write(file_path, arcname=arcname)
    
    zip_buffer.seek(0)
    return zip_buffer
