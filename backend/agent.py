"""AI Agent for streaming builder responses and tool activity."""
import json
import re
from typing import Any, AsyncGenerator, Optional

import httpx

from .config import Settings
from .file_tools import FileTools
from .models import AgentStreamRequest
from .ollama import build_ollama_api_url, get_ollama_base_url_and_headers


TOOL_CALL_PATTERN = re.compile(
    r"\[TOOL:\s*(\w+)\]\s*(\{.*?\})(?=\s*(?:\n|$))",
    re.DOTALL,
)
CODE_BLOCK_PATTERN = re.compile(r"```(?P<language>[^\n`]*)\n(?P<code>.*?)```", re.DOTALL)
STREAM_TAIL_GUARD = 240


class Agent:
    """Agent that interacts with Ollama and executes file tools."""

    def __init__(self, project_id: str, settings: Settings):
        self.project_id = project_id
        self.settings = settings

    def _build_system_prompt(
        self, file_tools: Optional[FileTools], mode: str
    ) -> str:
        prompt = f"""You are an AI assistant for a local app builder workspace.

The current agent mode is "{mode}".
Help the user build or improve React and Next.js projects inside the current sandbox.

You have access to file management tools. If you need a tool, emit it at the end of your response using this exact format on its own line:
- [TOOL: list_files] {{"path": "."}}
- [TOOL: read_file] {{"path": "src/app/page.tsx"}}
- [TOOL: write_file] {{"path": "src/app/page.tsx", "content": "..."}}
- [TOOL: patch_file] {{"path": "src/app/page.tsx", "old_text": "...", "new_text": "..."}}

Rules:
- Keep the user-facing explanation clear and concise.
- Put tool calls after the explanation, not inside the explanation.
- Use fenced code blocks when sharing code.
- Never reference files outside the current project sandbox."""

        if file_tools:
            prompt += "\n\nAvailable tools:\n"
            for tool in file_tools.get_tool_definitions():
                prompt += f"- {tool['name']}: {tool['description']}\n"

        return prompt

    def _build_prompt(self, request: AgentStreamRequest) -> str:
        parts = [f"Project ID: {self.project_id}"]

        if request.selected_file:
            parts.append(f"Selected file: {request.selected_file}")

        parts.append(f"User request:\n{request.message}")
        return "\n\n".join(parts)

    def _strip_tool_markup(self, text: str) -> str:
        return TOOL_CALL_PATTERN.sub("", text).strip()

    def _extract_tool_calls(self, text: str) -> list[tuple[str, dict[str, Any]]]:
        tool_calls: list[tuple[str, dict[str, Any]]] = []

        for tool_name, args_str in TOOL_CALL_PATTERN.findall(text):
            try:
                args = json.loads(args_str)
            except json.JSONDecodeError:
                continue

            if isinstance(args, dict):
                tool_calls.append((tool_name, args))

        return tool_calls

    def _extract_code_blocks(self, text: str) -> list[tuple[str, str]]:
        blocks: list[tuple[str, str]] = []

        for match in CODE_BLOCK_PATTERN.finditer(text):
            language = match.group("language").strip() or "text"
            code = match.group("code").strip()
            if code:
                blocks.append((language, code))

        return blocks

    async def _execute_tool(
        self, tool_name: str, args: dict[str, Any], file_tools: FileTools
    ) -> str:
        if tool_name == "list_files":
            files = await file_tools.list_files(str(args.get("path", ".")))
            return json.dumps([file.model_dump() for file in files], indent=2)

        if tool_name == "read_file":
            path = args.get("path")
            if not path:
                raise ValueError("Missing 'path' argument")
            return await file_tools.read_file(str(path))

        if tool_name == "write_file":
            path = args.get("path")
            content = args.get("content")
            if not path or content is None:
                raise ValueError("Missing 'path' or 'content' argument")
            await file_tools.write_file(str(path), str(content))
            return f"File {path} written successfully."

        if tool_name == "patch_file":
            path = args.get("path")
            old_text = args.get("old_text")
            new_text = args.get("new_text")
            if not all([path, old_text, new_text]):
                raise ValueError("Missing required patch arguments")
            await file_tools.patch_file(str(path), str(old_text), str(new_text))
            return f"File {path} patched successfully."

        raise ValueError(f"Unknown tool: {tool_name}")

    async def stream_events(
        self,
        request: AgentStreamRequest,
        file_tools: Optional[FileTools] = None,
    ) -> AsyncGenerator[dict[str, Any], None]:
        model = request.model or self.settings.OLLAMA_DEFAULT_MODEL
        temperature = request.temperature or self.settings.AGENT_TEMPERATURE
        base_url, headers = get_ollama_base_url_and_headers(
            self.settings, request.provider, request.api_key
        )

        yield {
            "type": "reasoning_delta",
            "text": "Received request. Preparing project context.\n",
        }

        system_prompt = self._build_system_prompt(file_tools, request.mode)
        formatted_message = self._build_prompt(request)

        raw_output = ""
        emitted_length = 0

        async with httpx.AsyncClient(timeout=None) as client:
            try:
                async with client.stream(
                    "POST",
                    build_ollama_api_url(base_url, "/api/generate"),
                    json={
                        "model": model,
                        "prompt": formatted_message,
                        "system": system_prompt,
                        "temperature": temperature,
                        "stream": True,
                    },
                    headers=headers,
                ) as response:
                    response.raise_for_status()

                    async for line in response.aiter_lines():
                        if not line:
                            continue

                        try:
                            data = json.loads(line)
                        except json.JSONDecodeError:
                            continue

                        content = data.get("response", "")
                        if content:
                            raw_output += content
                            cleaned = self._strip_tool_markup(raw_output)
                            safe_visible = (
                                cleaned[:-STREAM_TAIL_GUARD]
                                if len(cleaned) > STREAM_TAIL_GUARD
                                else ""
                            )
                            if len(safe_visible) > emitted_length:
                                delta = safe_visible[emitted_length:]
                                emitted_length = len(safe_visible)
                                yield {"type": "assistant_delta", "text": delta}

                    cleaned = self._strip_tool_markup(raw_output)
                    if len(cleaned) > emitted_length:
                        yield {
                            "type": "assistant_delta",
                            "text": cleaned[emitted_length:],
                        }

            except httpx.RequestError as error:
                yield {
                    "type": "error",
                    "message": f"Failed to connect to Ollama: {error}",
                }
                return
            except Exception as error:
                yield {"type": "error", "message": str(error)}
                return

        if file_tools:
            tool_calls = self._extract_tool_calls(raw_output)
            if tool_calls:
                yield {
                    "type": "reasoning_delta",
                    "text": "Executing requested file tools.\n",
                }

            for tool_name, tool_args in tool_calls:
                yield {
                    "type": "tool_call",
                    "name": tool_name,
                    "arguments": tool_args,
                }

                try:
                    result = await self._execute_tool(tool_name, tool_args, file_tools)
                    yield {
                        "type": "tool_result",
                        "name": tool_name,
                        "result": result,
                    }
                except Exception as error:
                    yield {
                        "type": "tool_result",
                        "name": tool_name,
                        "result": f"Tool execution failed: {error}",
                    }

        for language, code in self._extract_code_blocks(raw_output):
            yield {
                "type": "code_block",
                "language": language,
                "code": code,
            }

        yield {"type": "done", "message": "Agent finished."}
