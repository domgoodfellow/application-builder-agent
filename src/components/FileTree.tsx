"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronRightIcon, FileIcon, FolderIcon, FolderOpenIcon } from "lucide-react";
import { listProjectFiles } from "@/lib/api";
import { FileInfo } from "@/types";

interface FileTreeProps {
  projectId: string;
  selectedFile: string | null;
  onSelectFile: (path: string) => void;
}

interface TreeNode extends FileInfo {
  children?: TreeNode[];
}

function sortNodes(files: FileInfo[]) {
  return [...files].sort((a, b) => {
    if (a.is_dir !== b.is_dir) {
      return a.is_dir ? -1 : 1;
    }

    return a.name.localeCompare(b.name);
  });
}

export default function FileTree({
  projectId,
  selectedFile,
  onSelectFile,
}: FileTreeProps) {
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedDirs, setExpandedDirs] = useState<Set<string>>(new Set());
  const [loadingDirs, setLoadingDirs] = useState<Set<string>>(new Set());

  useEffect(() => {
    async function loadTree() {
      try {
        const files = await listProjectFiles(projectId, ".");
        setTree(sortNodes(files));
        setExpandedDirs(new Set());
      } catch (error) {
        console.error("Failed to load files:", error);
      } finally {
        setLoading(false);
      }
    }

    loadTree();
  }, [projectId]);

  function updateNodeChildren(
    nodes: TreeNode[],
    targetPath: string,
    children: TreeNode[]
  ): TreeNode[] {
    return nodes.map((node) => {
      if (node.path === targetPath) {
        return { ...node, children };
      }

      if (node.children) {
        return {
          ...node,
          children: updateNodeChildren(node.children, targetPath, children),
        };
      }

      return node;
    });
  }

  function findNode(nodes: TreeNode[], targetPath: string): TreeNode | null {
    for (const node of nodes) {
      if (node.path === targetPath) {
        return node;
      }

      if (node.children) {
        const childMatch = findNode(node.children, targetPath);
        if (childMatch) {
          return childMatch;
        }
      }
    }

    return null;
  }

  async function toggleDir(dirPath: string) {
    const nextExpanded = new Set(expandedDirs);

    if (nextExpanded.has(dirPath)) {
      nextExpanded.delete(dirPath);
      setExpandedDirs(nextExpanded);
      return;
    }

    const targetNode = findNode(tree, dirPath);
    if (targetNode?.children) {
      nextExpanded.add(dirPath);
      setExpandedDirs(nextExpanded);
      return;
    }

    setLoadingDirs((current) => new Set(current).add(dirPath));

    try {
      const files = await listProjectFiles(projectId, dirPath);
      setTree((currentTree) =>
        updateNodeChildren(currentTree, dirPath, sortNodes(files))
      );
      nextExpanded.add(dirPath);
      setExpandedDirs(nextExpanded);
    } catch (error) {
      console.error("Failed to load directory:", error);
    } finally {
      setLoadingDirs((current) => {
        const next = new Set(current);
        next.delete(dirPath);
        return next;
      });
    }
  }

  function renderNode(node: TreeNode, depth = 0): ReactNode {
    const isExpanded = expandedDirs.has(node.path);
    const isLoadingDir = loadingDirs.has(node.path);

    if (node.is_dir) {
      return (
        <div key={node.path}>
          <div
            onClick={() => toggleDir(node.path)}
            className="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-2 text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
            style={{ paddingLeft: `${depth * 12 + 8}px` }}
          >
            <ChevronRightIcon
              className={`h-4 w-4 transition ${isExpanded ? "rotate-90" : ""}`}
            />
            {isExpanded ? (
              <FolderOpenIcon className="h-4 w-4 text-cyan-300" />
            ) : (
              <FolderIcon className="h-4 w-4 text-cyan-300" />
            )}
            <span className="text-sm">{node.name}</span>
          </div>

          {isExpanded ? (
            <div>
              {isLoadingDir ? (
                <div
                  className="px-2 py-1 text-xs text-slate-500"
                  style={{ paddingLeft: `${depth * 12 + 32}px` }}
                >
                  Loading folder...
                </div>
              ) : node.children?.length ? (
                node.children.map((child) => renderNode(child, depth + 1))
              ) : (
                <div
                  className="px-2 py-1 text-xs text-slate-500"
                  style={{ paddingLeft: `${depth * 12 + 32}px` }}
                >
                  Empty folder
                </div>
              )}
            </div>
          ) : null}
        </div>
      );
    }

    return (
      <div
        key={node.path}
        onClick={() => onSelectFile(node.path)}
        className={`flex cursor-pointer items-center gap-2 rounded-xl px-2 py-2 text-slate-300 transition hover:text-white ${
          selectedFile === node.path ? "bg-cyan-400/15 text-white" : "hover:bg-white/[0.05]"
        }`}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        <FileIcon className="h-4 w-4 text-slate-500" />
        <span className="truncate text-sm">{node.name}</span>
      </div>
    );
  }

  if (loading) {
    return <div className="p-4 text-sm text-slate-400">Loading files...</div>;
  }

  return (
    <div className="p-2">
      <div className="mb-2 px-2 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
        Project files
      </div>
      <div className="space-y-1">
        {tree.length === 0 ? (
          <div className="px-2 py-2 text-xs text-slate-500">No files yet</div>
        ) : (
          tree.map((node) => renderNode(node))
        )}
      </div>
    </div>
  );
}
