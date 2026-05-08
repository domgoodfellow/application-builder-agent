"""AI Agent for handling chat and tool calls"""
import json
import re
from typing import AsyncGenerator, Optional

import httpx

from .config import Settings
from .file_tools import FileTools


class Agent:
    """Agent that interacts with Ollama and manages tool calls"""
    
    def __init__(self, project_id: str, settings: Settings):
        self.project_id = project_id
        self.settings = settings
    
    def _get_ollama_url_and_headers(
        self, provider: Optional[str] = None, api_key: Optional[str] = None
    ) -> tuple[str, dict]:
        """Get the correct Ollama URL and headers based on provider"""
        provider = provider or self.settings.OLLAMA_PROVIDER
        api_key = api_key or self.settings.OLLAMA_API_KEY
        
        headers = {"Content-Type": "application/json"}
        
        if provider == "cloud":
            if not api_key:
                raise ValueError("API key required for Ollama Cloud")
            url = self.settings.OLLAMA_CLOUD_API_URL
            headers["Authorization"] = f"Bearer {api_key}"
        else:
            url = self.settings.OLLAMA_BASE_URL
        
        return url, headers
    
    async def chat_stream(
        self,
        message: str,
        model: Optional[str] = None,
        file_tools: Optional[FileTools] = None,
        temperature: float = 0.7,
        provider: Optional[str] = None,
        api_key: Optional[str] = None,
    ) -> AsyncGenerator[dict, None]:
        """Stream chat response from Ollama with tool support"""
        if model is None:
            model = self.settings.OLLAMA_DEFAULT_MODEL
        
        # Get correct URL and headers
        url, headers = self._get_ollama_url_and_headers(provider, api_key)
        
        # Build system prompt with available tools
        system_prompt = self._build_system_prompt(file_tools)
        
        # Format the message with context
        formatted_message = f"{message}"
        
        # Call Ollama streaming API
        async with httpx.AsyncClient(timeout=None) as client:
            try:
                async with client.stream(
                    "POST",
                    f"{url}/api/generate",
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
                    
                    buffer = ""
                    async for line in response.aiter_lines():
                        if line:
                            try:
                                data = json.loads(line)
                                content = data.get("response", "")
                                
                                if content:
                                    buffer += content
                                    yield {"content": content, "type": "text"}
                                
                                # Check if response is complete
                                if data.get("done", False):
                                    # Try to extract and execute tool calls
                                    if file_tools:
                                        tool_results = await self._process_tool_calls(
                                            buffer, file_tools
                                        )
                                        if tool_results:
                                            yield tool_results
                            except json.JSONDecodeError:
                                pass
            except httpx.RequestError as e:
                yield {
                    "type": "error",
                    "error": f"Failed to connect to Ollama: {str(e)}",
                }
            except Exception as e:
                yield {"type": "error", "error": str(e)}
    
    def _build_system_prompt(self, file_tools: Optional[FileTools]) -> str:
        """Build system prompt with tool instructions"""
        prompt = """You are an AI assistant for an app builder. You help users create React/Next.js applications.

You have access to file management tools to read and modify project files.

When you need to perform file operations, format them clearly:
- To list files: [TOOL: list_files] {"path": "."}
- To read files: [TOOL: read_file] {"path": "src/page.tsx"}
- To write files: [TOOL: write_file] {"path": "src/page.tsx", "content": "..."}
- To patch files: [TOOL: patch_file] {"path": "src/page.tsx", "old_text": "...", "new_text": "..."}

You can generate React components using Tailwind CSS. Keep responses clear and helpful.
Always validate that file paths are correct before suggesting operations."""
        
        if file_tools:
            tools = file_tools.get_tool_definitions()
            prompt += "\n\nAvailable tools:\n"
            for tool in tools:
                prompt += f"- {tool['name']}: {tool['description']}\n"
        
        return prompt
    
    async def _process_tool_calls(
        self, response_text: str, file_tools: FileTools
    ) -> Optional[dict]:
        """Extract and process tool calls from response"""
        tool_calls = self._extract_tool_calls(response_text)
        
        if not tool_calls:
            return None
        
        results = []
        for tool_name, tool_args in tool_calls:
            try:
                result = await self._execute_tool(tool_name, tool_args, file_tools)
                results.append({
                    "tool": tool_name,
                    "status": "success",
                    "result": result,
                })
            except Exception as e:
                results.append({
                    "tool": tool_name,
                    "status": "error",
                    "error": str(e),
                })
        
        if results:
            return {"type": "tools", "calls": results}
        return None
    
    def _extract_tool_calls(self, text: str) -> list:
        """Extract tool calls from response text"""
        tool_calls = []
        
        # Look for [TOOL: name] {...} pattern
        pattern = r"\[TOOL:\s*(\w+)\]\s*(\{[^}]+\})"
        matches = re.findall(pattern, text)
        
        for tool_name, args_str in matches:
            try:
                args = json.loads(args_str)
                tool_calls.append((tool_name, args))
            except json.JSONDecodeError:
                pass
        
        return tool_calls
    
    async def _execute_tool(
        self, tool_name: str, args: dict, file_tools: FileTools
    ) -> str:
        """Execute a tool call"""
        try:
            if tool_name == "list_files":
                files = await file_tools.list_files(args.get("path", "."))
                return json.dumps(
                    [f.model_dump() for f in files],
                    indent=2
                )
            
            elif tool_name == "read_file":
                path = args.get("path")
                if not path:
                    raise ValueError("Missing 'path' argument")
                content = await file_tools.read_file(path)
                return content
            
            elif tool_name == "write_file":
                path = args.get("path")
                content = args.get("content")
                if not path or content is None:
                    raise ValueError("Missing 'path' or 'content' argument")
                await file_tools.write_file(path, content)
                return f"File {path} written successfully"
            
            elif tool_name == "patch_file":
                path = args.get("path")
                old_text = args.get("old_text")
                new_text = args.get("new_text")
                if not all([path, old_text, new_text]):
                    raise ValueError("Missing required arguments")
                await file_tools.patch_file(path, old_text, new_text)
                return f"File {path} patched successfully"
            
            else:
                raise ValueError(f"Unknown tool: {tool_name}")
        
        except Exception as e:
            raise ValueError(f"Tool execution failed: {str(e)}")

    
    def _build_system_prompt(self, file_tools: Optional[FileTools]) -> str:
        """Build system prompt with tool instructions"""
        prompt = """You are an AI assistant for an app builder. You help users create React/Next.js applications.

You have access to file management tools to read and modify project files.

When you need to perform file operations, format them clearly:
- To list files: [TOOL: list_files] {"path": "."}
- To read files: [TOOL: read_file] {"path": "src/page.tsx"}
- To write files: [TOOL: write_file] {"path": "src/page.tsx", "content": "..."}
- To patch files: [TOOL: patch_file] {"path": "src/page.tsx", "old_text": "...", "new_text": "..."}

You can generate React components using Tailwind CSS. Keep responses clear and helpful.
Always validate that file paths are correct before suggesting operations."""
        
        if file_tools:
            tools = file_tools.get_tool_definitions()
            prompt += "\n\nAvailable tools:\n"
            for tool in tools:
                prompt += f"- {tool['name']}: {tool['description']}\n"
        
        return prompt
    
    async def _process_tool_calls(
        self, response_text: str, file_tools: FileTools
    ) -> Optional[dict]:
        """Extract and process tool calls from response"""
        tool_calls = self._extract_tool_calls(response_text)
        
        if not tool_calls:
            return None
        
        results = []
        for tool_name, tool_args in tool_calls:
            try:
                result = await self._execute_tool(tool_name, tool_args, file_tools)
                results.append({
                    "tool": tool_name,
                    "status": "success",
                    "result": result,
                })
            except Exception as e:
                results.append({
                    "tool": tool_name,
                    "status": "error",
                    "error": str(e),
                })
        
        if results:
            return {"type": "tools", "calls": results}
        return None
    
    def _extract_tool_calls(self, text: str) -> list:
        """Extract tool calls from response text"""
        tool_calls = []
        
        # Look for [TOOL: name] {...} pattern
        pattern = r"\[TOOL:\s*(\w+)\]\s*(\{[^}]+\})"
        matches = re.findall(pattern, text)
        
        for tool_name, args_str in matches:
            try:
                args = json.loads(args_str)
                tool_calls.append((tool_name, args))
            except json.JSONDecodeError:
                pass
        
        return tool_calls
    
    async def _execute_tool(
        self, tool_name: str, args: dict, file_tools: FileTools
    ) -> str:
        """Execute a tool call"""
        try:
            if tool_name == "list_files":
                files = await file_tools.list_files(args.get("path", "."))
                return json.dumps(
                    [f.model_dump() for f in files],
                    indent=2
                )
            
            elif tool_name == "read_file":
                path = args.get("path")
                if not path:
                    raise ValueError("Missing 'path' argument")
                content = await file_tools.read_file(path)
                return content
            
            elif tool_name == "write_file":
                path = args.get("path")
                content = args.get("content")
                if not path or content is None:
                    raise ValueError("Missing 'path' or 'content' argument")
                await file_tools.write_file(path, content)
                return f"File {path} written successfully"
            
            elif tool_name == "patch_file":
                path = args.get("path")
                old_text = args.get("old_text")
                new_text = args.get("new_text")
                if not all([path, old_text, new_text]):
                    raise ValueError("Missing required arguments")
                await file_tools.patch_file(path, old_text, new_text)
                return f"File {path} patched successfully"
            
            else:
                raise ValueError(f"Unknown tool: {tool_name}")
        
        except Exception as e:
            raise ValueError(f"Tool execution failed: {str(e)}")
