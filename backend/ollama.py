"""Shared helpers for talking to local or cloud Ollama endpoints."""
from typing import Any, Literal, Optional

import httpx

from .config import Settings

OllamaProvider = Literal["local", "cloud"]


def get_ollama_base_url_and_headers(
    settings: Settings,
    provider: Optional[OllamaProvider] = None,
    api_key: Optional[str] = None,
) -> tuple[str, dict[str, str]]:
    selected_provider = provider or settings.OLLAMA_PROVIDER
    resolved_api_key = api_key or settings.OLLAMA_API_KEY

    headers = {"Content-Type": "application/json"}

    if selected_provider == "cloud":
        if not resolved_api_key:
            raise ValueError("API key required for Ollama Cloud")
        base_url = settings.OLLAMA_CLOUD_API_URL
        headers["Authorization"] = f"Bearer {resolved_api_key}"
    else:
        base_url = settings.OLLAMA_BASE_URL

    return base_url.rstrip("/"), headers


def build_ollama_api_url(base_url: str, path: str) -> str:
    normalized_base = base_url.rstrip("/")
    normalized_path = "/" + path.lstrip("/")

    if normalized_base.endswith("/api") and normalized_path.startswith("/api/"):
        return normalized_base + normalized_path[4:]

    return normalized_base + normalized_path


def format_model_size(size: Optional[int]) -> Optional[str]:
    if size is None:
        return None

    size_value = float(size)
    units = ["B", "KB", "MB", "GB", "TB"]

    for unit in units:
        if size_value < 1024 or unit == units[-1]:
            if unit == "B":
                return f"{int(size_value)} {unit}"
            return f"{size_value:.1f} {unit}"
        size_value /= 1024

    return None


def normalize_model(raw_model: dict[str, Any], provider: OllamaProvider) -> dict[str, Any]:
    details = raw_model.get("details")
    details = details if isinstance(details, dict) else {}

    model_name = str(raw_model.get("model") or raw_model.get("name") or "")
    display_name = str(raw_model.get("name") or model_name)
    raw_size = raw_model.get("size")
    size = int(raw_size) if isinstance(raw_size, (int, float)) else None

    return {
        "id": f"{provider}:{model_name}",
        "name": model_name,
        "display_name": display_name,
        "provider": provider,
        "size": size,
        "size_label": format_model_size(size),
        "parameter_size": details.get("parameter_size"),
        "quantization_level": details.get("quantization_level"),
        "modified_at": raw_model.get("modified_at"),
    }


async def list_models(
    settings: Settings,
    provider: OllamaProvider,
    api_key: Optional[str] = None,
) -> list[dict[str, Any]]:
    base_url, headers = get_ollama_base_url_and_headers(
        settings, provider=provider, api_key=api_key
    )
    url = build_ollama_api_url(base_url, "/api/tags")

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(url, headers=headers)
        response.raise_for_status()

    payload = response.json()
    raw_models = payload.get("models", [])
    if not isinstance(raw_models, list):
        return []

    return [
        normalize_model(raw_model, provider)
        for raw_model in raw_models
        if isinstance(raw_model, dict)
    ]
