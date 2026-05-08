"use client";

import { useEffect, useState } from "react";
import { readProjectFile } from "@/lib/api";

interface PreviewPanelProps {
  projectId: string;
  selectedFile: string | null;
}

export default function PreviewPanel({
  projectId,
  selectedFile,
}: PreviewPanelProps) {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedFile) {
      return;
    }

    const activeFile = selectedFile;
    let cancelled = false;

    async function loadFileContent() {
      setLoading(true);
      try {
        const fileContent = await readProjectFile(projectId, activeFile);
        if (!cancelled) {
          setContent(fileContent);
        }
      } catch (error) {
        console.error("Failed to load file:", error);
        if (!cancelled) {
          setContent(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadFileContent();

    return () => {
      cancelled = true;
    };
  }, [selectedFile, projectId]);

  if (!selectedFile) {
    return (
      <div className="flex flex-1 items-center justify-center text-slate-500">
        <div className="text-center">
          <p className="text-sm">Select a file to preview</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center text-slate-500">
        <p className="text-sm">Loading...</p>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="flex flex-1 items-center justify-center text-slate-500">
        <p className="text-sm">Unable to load file</p>
      </div>
    );
  }

  const extension = selectedFile.split(".").pop()?.toUpperCase() ?? "FILE";

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="border-b border-white/10 px-4 py-3 text-xs uppercase tracking-[0.2em] text-slate-500">
        {extension} preview
      </div>
      <pre className="flex-1 overflow-auto whitespace-pre-wrap break-words bg-slate-950 p-4 font-mono text-xs text-slate-300">
        <code>{content}</code>
      </pre>
    </div>
  );
}
