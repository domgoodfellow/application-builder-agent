"use client";

import { use, useDeferredValue, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon, DownloadIcon, SettingsIcon } from "lucide-react";
import ChatPanel from "@/components/ChatPanel";
import FileTree from "@/components/FileTree";
import PreviewPanel from "@/components/PreviewPanel";
import SettingsMenu from "@/components/SettingsMenu";
import { AppShell } from "@/components/shell/AppShell";
import { Sidebar } from "@/components/shell/Sidebar";
import { Topbar } from "@/components/shell/Topbar";
import { Panel } from "@/components/ui/Panel";
import { exportProject, getProject, listOllamaModels } from "@/lib/api";
import { AgentConfig, OllamaModelCatalog, OllamaModelInfo, OllamaProvider, Project } from "@/types";

interface PageProps {
  params: Promise<{ id: string }>;
}

function getProviderModels(
  catalog: OllamaModelCatalog | null,
  provider: OllamaProvider
): OllamaModelInfo[] {
  return catalog?.[provider].models ?? [];
}

function syncConfigWithCatalog(
  current: AgentConfig,
  catalog: OllamaModelCatalog | null
): AgentConfig {
  const providerModels = getProviderModels(catalog, current.provider);

  if (providerModels.length === 0) {
    return current;
  }

  if (providerModels.some((model) => model.name === current.model)) {
    return current;
  }

  return {
    ...current,
    model: providerModels[0].name,
  };
}

export default function BuilderPage({ params }: PageProps) {
  const { id: projectId } = use(params);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [config, setConfig] = useState<AgentConfig>({
    model: "mistral",
    temperature: 0.7,
    mode: "generate",
    provider: "local",
    apiKey: "",
  });
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [modelCatalog, setModelCatalog] = useState<OllamaModelCatalog | null>(null);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState<string | null>(null);
  const deferredApiKey = useDeferredValue(config.apiKey?.trim() ?? "");
  const modelsRequestRef = useRef(0);

  useEffect(() => {
    async function loadProject() {
      try {
        const data = await getProject(projectId);
        setProject(data);
      } catch (error) {
        console.error("Failed to load project:", error);
      } finally {
        setLoading(false);
      }
    }

    loadProject();
  }, [projectId]);

  async function loadModelCatalog(apiKey?: string) {
    const requestId = modelsRequestRef.current + 1;
    modelsRequestRef.current = requestId;
    setModelsLoading(true);
    setModelsError(null);

    try {
      const nextCatalog = await listOllamaModels(apiKey);

      if (modelsRequestRef.current !== requestId) {
        return;
      }

      setModelCatalog(nextCatalog);
      setConfig((current) => syncConfigWithCatalog(current, nextCatalog));
    } catch (error) {
      if (modelsRequestRef.current !== requestId) {
        return;
      }

      setModelsError(
        error instanceof Error ? error.message : "Failed to load Ollama models."
      );
    } finally {
      if (modelsRequestRef.current === requestId) {
        setModelsLoading(false);
      }
    }
  }

  function handleConfigChange(nextConfig: AgentConfig) {
    setConfig(syncConfigWithCatalog(nextConfig, modelCatalog));
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadModelCatalog(deferredApiKey || undefined);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [deferredApiKey]);

  async function handleExport() {
    try {
      await exportProject(projectId);
    } catch (error) {
      console.error("Failed to export project:", error);
    }
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-slate-300">
        <div>Loading project...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-slate-300">
        <div>Project not found</div>
      </div>
    );
  }

  return (
    <AppShell
      sidebar={
        <Sidebar
          title="Builder Merge"
          subtitle={`Working inside project ${project.name}. File operations stay scoped to this project directory.`}
          sections={[
            {
              title: "Navigate",
              items: [
                {
                  href: "/",
                  label: "Projects",
                  description: "Return to the project index.",
                  active: false,
                },
                {
                  href: `/builder/${projectId}`,
                  label: "Active builder",
                  description: "Chat, inspect files, and preview the current project.",
                  active: true,
                },
              ],
            },
            {
              title: "Current context",
              items: [
                {
                  href: `/builder/${projectId}`,
                  label: selectedFile || "No file selected",
                  description: selectedFile
                    ? "The selected file is passed into the agent request context."
                    : "Select a file to preview it and give the agent file-specific context.",
                  active: false,
                },
              ],
            },
          ]}
          footer={
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-sm font-medium text-white">Project ID</div>
              <p className="mt-1 break-all font-mono text-xs text-slate-400">{projectId}</p>
            </div>
          }
        />
      }
      header={
        <Topbar
          eyebrow="Builder Workspace"
          title={project.name}
          description={
            selectedFile
              ? `Selected file: ${selectedFile}`
              : "Choose a file from the tree, preview its contents, and ask the agent to make targeted updates."
          }
          actions={
            <>
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-slate-200 transition hover:bg-white/[0.08]"
              >
                <ArrowLeftIcon className="h-4 w-4" />
                Projects
              </Link>
              <button
                type="button"
                onClick={() => setShowSettings((value) => !value)}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-slate-200 transition hover:bg-white/[0.08]"
              >
                <SettingsIcon className="h-4 w-4" />
                {showSettings ? "Hide settings" : "Show settings"}
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-2 rounded-2xl bg-cyan-400 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-cyan-300"
              >
                <DownloadIcon className="h-4 w-4" />
                Export ZIP
              </button>
            </>
          }
        />
      }
    >
      <div className="space-y-6">
        {showSettings ? (
          <SettingsMenu
            config={config}
            onConfigChange={handleConfigChange}
            modelCatalog={modelCatalog}
            modelsLoading={modelsLoading}
            modelsError={modelsError}
            onRefreshModels={() => void loadModelCatalog(config.apiKey?.trim() || undefined)}
          />
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[280px_minmax(0,1fr)_420px]">
          <Panel
            title="Project files"
            description="Browse the sandboxed project tree. Expanding folders loads nested contents from the backend."
            className="min-h-[720px]"
          >
            <FileTree
              projectId={projectId}
              selectedFile={selectedFile}
              onSelectFile={setSelectedFile}
            />
          </Panel>

          <Panel
            title="Builder agent"
            description="Structured stream responses show agent status, tool calls, tool results, and extracted code blocks."
            className="min-h-[720px]"
          >
            <ChatPanel
              projectId={projectId}
              selectedFile={selectedFile}
              config={config}
            />
          </Panel>

          <Panel
            title="File preview"
            description="Read the selected file inside the same project boundary used by the agent."
            className="min-h-[720px] overflow-hidden p-0"
          >
            <PreviewPanel projectId={projectId} selectedFile={selectedFile} />
          </Panel>
        </div>
      </div>
    </AppShell>
  );
}
