"""Configuration settings for the FastAPI backend"""
from pathlib import Path
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings"""
    
    # Server
    HOST: str = "127.0.0.1"
    PORT: int = 8000
    DEBUG: bool = True
    
    # Projects
    PROJECTS_DIR: str = "./projects"
    
    # Ollama Provider (local or cloud)
    OLLAMA_PROVIDER: str = "local"  # "local" or "cloud"
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_CLOUD_API_URL: str = "https://api.ollama.ai"
    OLLAMA_API_KEY: str = ""  # Required for cloud provider
    OLLAMA_DEFAULT_MODEL: str = "deepseek-v4-flash:cloud"
    
    # Agent
    AGENT_CONTEXT_SIZE: int = 4096
    AGENT_TEMPERATURE: float = 0.7
    
    class Config:
        env_file = ".env"
        case_sensitive = True

