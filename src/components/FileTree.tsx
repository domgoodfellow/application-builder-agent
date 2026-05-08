"use client";

import { useState, useEffect } from "react";
import { FileInfo } from "@/types";
import { listProjectFiles } from "@/lib/api";
import { ChevronRightIcon, FileIcon, FolderIcon, FolderOpenIcon } from "lucide-react";

interface FileTreeProps {
  projectId: string;
  selectedFile: string | null;
  onSelectFile: (path: string) => void;
}

interface TreeNode extends FileInfo {
  expanded?: boolean;
  children?: TreeNode[];
}

export default function FileTree({ projectId, selectedFile, onSelectFile }: FileTreeProps) {
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedDirs, setExpandedDirs] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadTree();
  }, [projectId]);

  async function loadTree() {
    try {
      const files = await listProjectFiles(projectId, ".");
      setTree(files.sort((a, b) => (b.is_dir ? 1 : -1) - (a.is_dir ? 1 : -1)));
    } catch (error) {
      console.error("Failed to load files:", error);
    } finally {
      setLoading(false);
    }
  }

  async function toggleDir(dirPath: string) {
    const newExpanded = new Set(expandedDirs);
    if (newExpanded.has(dirPath)) {
      newExpanded.delete(dirPath);
    } else {
      newExpanded.add(dirPath);
    }
    setExpandedDirs(newExpanded);
  }

  function renderNode(node: TreeNode, depth: number = 0) {
    const isExpanded = expandedDirs.has(node.path);

    if (node.is_dir) {
      return (
        <div key={node.path}>
          <div
            onClick={() => toggleDir(node.path)}
            className="flex items-center gap-1 px-2 py-1 hover:bg-slate-700 cursor-pointer text-slate-300 hover:text-white transition"
            style={{ paddingLeft: `${depth * 12 + 8}px` }}
          >
            <ChevronRightIcon
              className={`w-4 h-4 transition ${isExpanded ? "rotate-90" : ""}`}
            />
            {isExpanded ? (
              <FolderOpenIcon className="w-4 h-4 text-yellow-500" />
            ) : (
              <FolderIcon className="w-4 h-4 text-yellow-500" />
            )}
            <span className="text-sm">{node.name}</span>
          </div>
          {isExpanded && (
            <div>
              {/* Placeholder for child files - would load on expand */}
              <div
                className="text-xs text-slate-600 px-2 py-1"
                style={{ paddingLeft: `${depth * 12 + 32}px` }}
              >
                [folder contents]
              </div>
            </div>
          )}
        </div>
      );
    }

    return (
      <div
        key={node.path}
        onClick={() => onSelectFile(node.path)}
        className={`flex items-center gap-1 px-2 py-1 cursor-pointer transition text-slate-300 hover:text-white ${
          selectedFile === node.path ? "bg-blue-700 text-white" : "hover:bg-slate-700"
        }`}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        <FileIcon className="w-4 h-4 text-slate-500" />
        <span className="text-sm truncate">{node.name}</span>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-4 text-slate-400 text-sm">
        Loading files...
      </div>
    );
  }

  return (
    <div className="p-2">
      <div className="text-xs font-semibold text-slate-400 px-2 py-2 mb-2">
        PROJECT FILES
      </div>
      <div className="space-y-1">
        {tree.length === 0 ? (
          <div className="text-xs text-slate-500 px-2 py-2">No files yet</div>
        ) : (
          tree.map((node) => renderNode(node))
        )}
      </div>
    </div>
  );
}
