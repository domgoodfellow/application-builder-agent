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

export type AgentMode = "generate" | "chat" | "debug";
export type OllamaProvider = "local" | "cloud";

export interface AgentConfig {
  model: string;
  temperature: number;
  mode: AgentMode;
  provider: OllamaProvider;
  apiKey?: string;
}

export interface OllamaModelInfo {
  id: string;
  name: string;
  display_name: string;
  provider: OllamaProvider;
  size?: number;
  size_label?: string;
  parameter_size?: string;
  quantization_level?: string;
  modified_at?: string;
}

export interface OllamaProviderCatalog {
  available: boolean;
  models: OllamaModelInfo[];
  error?: string;
}

export interface OllamaModelCatalog {
  local: OllamaProviderCatalog;
  cloud: OllamaProviderCatalog;
}
