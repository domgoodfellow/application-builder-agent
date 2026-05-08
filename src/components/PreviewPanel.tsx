"use client";

import { useState, useEffect } from "react";
import { readProjectFile } from "@/lib/api";

interface PreviewPanelProps {
  projectId: string;
  selectedFile: string | null;
}

export default function PreviewPanel({ projectId, selectedFile }: PreviewPanelProps) {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedFile) {
      setContent(null);
      return;
    }

    loadFileContent();
  }, [selectedFile, projectId]);

  async function loadFileContent() {
    if (!selectedFile) return;

    setLoading(true);
    try {
      const fileContent = await readProjectFile(projectId, selectedFile);
      setContent(fileContent);
    } catch (error) {
      console.error("Failed to load file:", error);
      setContent(null);
    } finally {
      setLoading(false);
    }
  }

  if (!selectedFile) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-500">
        <div className="text-center">
          <p className="text-sm">Select a file to preview</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-500">
        <p className="text-sm">Loading...</p>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-500">
        <p className="text-sm">Unable to load file</p>
      </div>
    );
  }

  // Check if it's a React/JSX file for syntax highlighting
  const isJSX = selectedFile?.endsWith(".jsx") || selectedFile?.endsWith(".tsx");
  const isJSON = selectedFile?.endsWith(".json");

  return (
    <div className="flex-1 overflow-auto p-4">
      <pre className={`text-xs ${isJSX || isJSON ? "text-slate-300" : "text-slate-400"} whitespace-pre-wrap break-words font-mono bg-slate-900 p-3 rounded border border-slate-700`}>
        <code>{content}</code>
      </pre>
    </div>
  );
}
