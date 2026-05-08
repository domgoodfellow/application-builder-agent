"use client";

import { use, useState, useEffect } from "react";
import Link from "next/link";
import { getProject, exportProject } from "@/lib/api";
import { Project, AgentConfig } from "@/types";
import ChatPanel from "@/components/ChatPanel";
import FileTree from "@/components/FileTree";
import PreviewPanel from "@/components/PreviewPanel";
import SettingsMenu from "@/components/SettingsMenu";
import { DownloadIcon, ArrowLeftIcon, SettingsIcon } from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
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

  useEffect(() => {
    loadProject();
  }, [projectId]);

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

  async function handleExport() {
    try {
      await exportProject(projectId);
    } catch (error) {
      console.error("Failed to export project:", error);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-900">
        <div className="text-slate-300">Loading project...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-900">
        <div className="text-slate-300">Project not found</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-900">
      {/* Header */}
      <div className="border-b border-slate-700 bg-slate-800 px-4 py-3 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Link href="/">
            <ArrowLeftIcon className="w-5 h-5 text-slate-400 hover:text-white cursor-pointer" />
          </Link>
          <div>
            <h1 className="text-lg font-semibold text-white">{project.name}</h1>
            <p className="text-xs text-slate-500">{projectId}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 hover:bg-slate-700 rounded transition text-slate-400 hover:text-white"
            title="Settings"
          >
            <SettingsIcon className="w-5 h-5" />
          </button>
          <button
            onClick={handleExport}
            className="p-2 hover:bg-slate-700 rounded transition text-slate-400 hover:text-white"
            title="Export as ZIP"
          >
            <DownloadIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Settings Menu */}
      {showSettings && (
        <SettingsMenu config={config} onConfigChange={setConfig} />
      )}

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - File Tree */}
        <div className="w-64 border-r border-slate-700 bg-slate-800 overflow-y-auto">
          <FileTree 
            projectId={projectId}
            selectedFile={selectedFile}
            onSelectFile={setSelectedFile}
          />
        </div>

        {/* Center - Chat and Selected File */}
        <div className="flex-1 flex flex-col">
          {selectedFile && (
            <div className="border-b border-slate-700 bg-slate-800 px-4 py-2">
              <p className="text-sm text-slate-400">
                Editing: <span className="text-white font-mono">{selectedFile}</span>
              </p>
            </div>
          )}
          <div className="flex-1 overflow-hidden">
            <ChatPanel 
              projectId={projectId}
              selectedFile={selectedFile}
              config={config}
            />
          </div>
        </div>

        {/* Right Sidebar - Preview */}
        <div className="w-96 border-l border-slate-700 bg-slate-800 flex flex-col">
          <div className="border-b border-slate-700 px-4 py-3">
            <h3 className="text-sm font-semibold text-white">Preview</h3>
          </div>
          <PreviewPanel projectId={projectId} selectedFile={selectedFile} />
        </div>
      </div>
    </div>
  );
}
