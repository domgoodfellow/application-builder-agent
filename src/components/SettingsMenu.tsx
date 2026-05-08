"use client";

import { AgentConfig } from "@/types";
import { ChevronDownIcon } from "lucide-react";

interface SettingsMenuProps {
  config: AgentConfig;
  onConfigChange: (config: AgentConfig) => void;
}

const MODELS = [
  { id: "mistral", name: "Mistral" },
  { id: "llama2", name: "Llama 2" },
  { id: "neural-chat", name: "Neural Chat" },
  { id: "dolphin-mixtral", name: "Dolphin Mixtral" },
];

const MODES = [
  { id: "generate", name: "Generate Mode", description: "Generate components and code" },
  { id: "chat", name: "Chat Mode", description: "Interactive chat with context" },
  { id: "debug", name: "Debug Mode", description: "Verbose logging and analysis" },
];

const PROVIDERS = [
  { id: "local", name: "Local Ollama", description: "http://localhost:11434" },
  { id: "cloud", name: "Ollama Cloud", description: "API key required" },
];

export default function SettingsMenu({ config, onConfigChange }: SettingsMenuProps) {
  function updateConfig(updates: Partial<AgentConfig>) {
    onConfigChange({ ...config, ...updates });
  }

  return (
    <div className="bg-slate-800 border-b border-slate-700 p-4 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Provider Selection */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Provider
          </label>
          <select
            value={config.provider}
            onChange={(e) => updateConfig({ provider: e.target.value as "local" | "cloud" })}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white text-sm focus:outline-none focus:border-blue-500"
          >
            {PROVIDERS.map((provider) => (
              <option key={provider.id} value={provider.id}>
                {provider.name}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500 mt-1">
            {PROVIDERS.find((p) => p.id === config.provider)?.description}
          </p>
        </div>

        {/* API Key Input (only for cloud) */}
        {config.provider === "cloud" && (
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              API Key
            </label>
            <input
              type="password"
              placeholder="Enter Ollama Cloud API key..."
              value={config.apiKey || ""}
              onChange={(e) => updateConfig({ apiKey: e.target.value })}
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white text-sm placeholder-slate-400 focus:outline-none focus:border-blue-500"
            />
            <p className="text-xs text-slate-500 mt-1">
              Get your key from ollama.ai
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Model Selection */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Ollama Model
          </label>
          <select
            value={config.model}
            onChange={(e) => updateConfig({ model: e.target.value })}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white text-sm focus:outline-none focus:border-blue-500"
          >
            {MODELS.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name}
              </option>
            ))}
          </select>
        </div>

        {/* Temperature */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Temperature: {config.temperature.toFixed(2)}
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={config.temperature}
            onChange={(e) => updateConfig({ temperature: parseFloat(e.target.value) })}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
          />
          <div className="text-xs text-slate-500 mt-1">
            {config.temperature < 0.3
              ? "Deterministic"
              : config.temperature < 0.7
              ? "Balanced"
              : "Creative"}
          </div>
        </div>

        {/* Mode Selection */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Agent Mode
          </label>
          <select
            value={config.mode}
            onChange={(e) => updateConfig({ mode: e.target.value as AgentConfig["mode"] })}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white text-sm focus:outline-none focus:border-blue-500"
          >
            {MODES.map((mode) => (
              <option key={mode.id} value={mode.id}>
                {mode.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mode Description */}
      <div className="bg-slate-700 rounded p-3 text-sm text-slate-300">
        <p className="font-medium text-slate-200 mb-1">
          {MODES.find((m) => m.id === config.mode)?.name}
        </p>
        <p className="text-slate-400">
          {MODES.find((m) => m.id === config.mode)?.description}
        </p>
      </div>
    </div>
  );
}
