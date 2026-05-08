import { FileInfo, OllamaModelCatalog, Project } from "@/types";

const API_BASE =
  process.env.NEXT_PUBLIC_BACKEND_BASE_URL || "http://localhost:8000";

export async function createProject(
  name: string,
  description?: string
): Promise<Project> {
  const response = await fetch(`${API_BASE}/api/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, description }),
  });
  if (!response.ok) throw new Error("Failed to create project");
  return response.json();
}

export async function listProjects(): Promise<Project[]> {
  const response = await fetch(`${API_BASE}/api/projects`);
  if (!response.ok) throw new Error("Failed to fetch projects");
  const data = await response.json();
  return data.projects || [];
}

export async function getProject(projectId: string): Promise<Project> {
  const response = await fetch(`${API_BASE}/api/projects/${projectId}`);
  if (!response.ok) throw new Error("Failed to fetch project");
  return response.json();
}

export async function listProjectFiles(
  projectId: string,
  path = "."
): Promise<FileInfo[]> {
  const response = await fetch(`${API_BASE}/api/projects/${projectId}/files/list`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path }),
  });
  if (!response.ok) throw new Error("Failed to list files");
  const data = await response.json();
  return data.files || [];
}

export async function readProjectFile(
  projectId: string,
  path: string
): Promise<string> {
  const response = await fetch(`${API_BASE}/api/projects/${projectId}/files/read`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path }),
  });
  if (!response.ok) throw new Error("Failed to read file");
  const data = await response.json();
  return data.content;
}

export async function writeProjectFile(
  projectId: string,
  path: string,
  content: string
): Promise<void> {
  const response = await fetch(`${API_BASE}/api/projects/${projectId}/files/write`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, content }),
  });
  if (!response.ok) throw new Error("Failed to write file");
}

export async function patchProjectFile(
  projectId: string,
  path: string,
  oldText: string,
  newText: string
): Promise<void> {
  const response = await fetch(`${API_BASE}/api/projects/${projectId}/files/patch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, old_text: oldText, new_text: newText }),
  });
  if (!response.ok) throw new Error("Failed to patch file");
}

export async function exportProject(projectId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/api/projects/${projectId}/export`);
  if (!response.ok) throw new Error("Failed to export project");

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${projectId}.zip`;
  document.body.appendChild(anchor);
  anchor.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(anchor);
}

export async function listOllamaModels(
  apiKey?: string
): Promise<OllamaModelCatalog> {
  const response = await fetch(`${API_BASE}/api/ollama/models`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ api_key: apiKey || null }),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch Ollama models");
  }

  return response.json();
}
