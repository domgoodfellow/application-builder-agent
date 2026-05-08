"""API client utilities"""
import { Project, FileInfo } from "@/types";

const API_BASE = "http://localhost:8000";

export async function createProject(name: string, description?: string): Promise<Project> {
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

export async function listProjectFiles(projectId: string, path: string = "."): Promise<FileInfo[]> {
  const response = await fetch(`${API_BASE}/api/projects/${projectId}/files/list`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path }),
  });
  if (!response.ok) throw new Error("Failed to list files");
  const data = await response.json();
  return data.files || [];
}

export async function readProjectFile(projectId: string, path: string): Promise<string> {
  const response = await fetch(`${API_BASE}/api/projects/${projectId}/files/read`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path }),
  });
  if (!response.ok) throw new Error("Failed to read file");
  const data = await response.json();
  return data.content;
}

export async function writeProjectFile(projectId: string, path: string, content: string): Promise<void> {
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

export function getWebSocketUrl(projectId: string): string {
  return `ws://localhost:8000/ws/chat/${projectId}`;
}

export async function exportProject(projectId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/api/projects/${projectId}/export`);
  if (!response.ok) throw new Error("Failed to export project");
  
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${projectId}.zip`;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}
