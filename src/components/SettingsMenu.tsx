"use client";

import { useState } from "react";
import { LoaderIcon, RefreshCwIcon } from "lucide-react";
import { AgentConfig, OllamaModelCatalog } from "@/types";

interface SettingsMenuProps {
  config: AgentConfig;
  onConfigChange: (config: AgentConfig) => void;
  modelCatalog: OllamaModelCatalog | null;
  modelsLoading: boolean;
  modelsError: string | null;
  onRefreshModels: () => void;
}

const MODES = [
  { id: "generate", name: "Generate Mode", description: "Generate components and code" },
  { id: "chat", name: "Chat Mode", description: "Interactive chat with context" },
  { id: "debug", name: "Debug Mode", description: "Verbose logging and analysis" },
];

const PROVIDERS = [
  { id: "local", name: "Local Ollama", description: "http://localhost:11434" },
  { id: "cloud", name: "Ollama Cloud", description: "API key required" },
];

export default function SettingsMenu({
  config,
  onConfigChange,
  modelCatalog,
  modelsLoading,
  modelsError,
  onRefreshModels,
}: SettingsMenuProps) {
  const [showModelSizes, setShowModelSizes] = useState(true);

  function updateConfig(updates: Partial<AgentConfig>) {
    onConfigChange({ ...config, ...updates });
  }

  const providerCatalog = modelCatalog?.[config.provider];
  const availableModels = providerCatalog?.models ?? [];
  const selectedModel =
    availableModels.find((model) => model.name === config.model) ?? null;
  const modelOptions = availableModels.map((model) => ({
    ...model,
    optionLabel:
      showModelSizes && model.size_label
        ? `${model.display_name} - ${model.size_label}`
        : model.display_name,
  }));

  const providerSummary = providerCatalog?.available
    ? `${availableModels.length} model${availableModels.length === 1 ? "" : "s"} available`
    : providerCatalog?.error || "No models available yet.";

  return (
    <div className="space-y-4 rounded-3xl border border-white/10 bg-white/[0.04] p-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Provider
          </label>
          <select
            value={config.provider}
            onChange={(e) =>
              updateConfig({ provider: e.target.value as "local" | "cloud" })
            }
            className="w-full rounded-2xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white focus:border-cyan-300/40 focus:outline-none"
          >
            {PROVIDERS.map((provider) => (
              <option key={provider.id} value={provider.id}>
                {provider.name}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-500">
            {PROVIDERS.find((provider) => provider.id === config.provider)?.description}
          </p>
          <p className="mt-1 text-xs text-slate-500">{providerSummary}</p>
        </div>

        {config.provider === "cloud" ? (
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              API Key
            </label>
            <input
              type="password"
              placeholder="Enter Ollama Cloud API key..."
              value={config.apiKey || ""}
              onChange={(e) => updateConfig({ apiKey: e.target.value })}
              className="w-full rounded-2xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-300/40 focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-500">Get your key from ollama.com</p>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label className="block text-sm font-medium text-slate-300">
              Ollama Model
            </label>
            <button
              type="button"
              onClick={onRefreshModels}
              disabled={modelsLoading}
              className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-1 text-xs text-slate-300 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {modelsLoading ? (
                <LoaderIcon className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCwIcon className="h-3.5 w-3.5" />
              )}
              Refresh
            </button>
          </div>
          <select
            value={config.model}
            onChange={(e) => updateConfig({ model: e.target.value })}
            disabled={modelOptions.length === 0}
            className="w-full rounded-2xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white focus:border-cyan-300/40 focus:outline-none"
          >
            {modelOptions.length > 0 ? (
              modelOptions.map((model) => (
                <option key={model.id} value={model.name}>
                  {model.optionLabel}
                </option>
              ))
            ) : (
              <option value={config.model}>
                {modelsLoading ? "Loading models..." : "No models available"}
              </option>
            )}
          </select>
          <label className="mt-2 flex items-center gap-2 text-xs text-slate-400">
            <input
              type="checkbox"
              checked={showModelSizes}
              onChange={(e) => setShowModelSizes(e.target.checked)}
              className="h-4 w-4 rounded border-white/10 bg-slate-950 text-cyan-400 focus:ring-cyan-300/40"
            />
            Show model sizes in the list
          </label>
          {selectedModel ? (
            <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-400">
              {selectedModel.parameter_size ? (
                <span className="rounded-full border border-white/10 px-2 py-1">
                  {selectedModel.parameter_size}
                </span>
              ) : null}
              {selectedModel.size_label ? (
                <span className="rounded-full border border-white/10 px-2 py-1">
                  Download size {selectedModel.size_label}
                </span>
              ) : null}
              {selectedModel.quantization_level ? (
                <span className="rounded-full border border-white/10 px-2 py-1">
                  {selectedModel.quantization_level}
                </span>
              ) : null}
            </div>
          ) : null}
          {providerCatalog?.error ? (
            <p className="mt-2 text-xs text-amber-300">{providerCatalog.error}</p>
          ) : null}
          {modelsError ? (
            <p className="mt-2 text-xs text-amber-300">{modelsError}</p>
          ) : null}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Temperature: {config.temperature.toFixed(2)}
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={config.temperature}
            onChange={(e) =>
              updateConfig({ temperature: parseFloat(e.target.value) })
            }
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-950"
          />
          <div className="mt-1 text-xs text-slate-500">
            {config.temperature < 0.3
              ? "Deterministic"
              : config.temperature < 0.7
                ? "Balanced"
                : "Creative"}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            Agent Mode
          </label>
          <select
            value={config.mode}
            onChange={(e) =>
              updateConfig({ mode: e.target.value as AgentConfig["mode"] })
            }
            className="w-full rounded-2xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white focus:border-cyan-300/40 focus:outline-none"
          >
            {MODES.map((mode) => (
              <option key={mode.id} value={mode.id}>
                {mode.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-950/80 p-3 text-sm text-slate-300">
        <p className="mb-1 font-medium text-slate-200">
          {MODES.find((mode) => mode.id === config.mode)?.name}
        </p>
        <p className="text-slate-400">
          {MODES.find((mode) => mode.id === config.mode)?.description}
        </p>
      </div>
    </div>
  );
}
