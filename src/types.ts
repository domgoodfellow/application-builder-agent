"""TypeScript types for the application"""

export interface Project {
  id: string;
  name: string;
  description?: string;
  path: string;
  created_at: string;
}

export interface FileInfo {
  name: string;
  path: string;
  is_dir: boolean;
  size?: number;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export interface ToolCall {
  tool: string;
  args: Record<string, unknown>;
}

export interface AgentConfig {
  model: string;
  temperature: number;
  mode: "generate" | "chat" | "debug";
  provider: "local" | "cloud";
  apiKey?: string;
}
