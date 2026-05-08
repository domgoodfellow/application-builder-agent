"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { listProjects, createProject } from "@/lib/api";
import { Project } from "@/types";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [newProjectName, setNewProjectName] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadProjects();
  }, []);

  async function loadProjects() {
    try {
      const data = await listProjects();
      setProjects(data);
    } catch (error) {
      console.error("Failed to load projects:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    setCreating(true);
    try {
      const project = await createProject(newProjectName);
      setProjects([...projects, project]);
      setNewProjectName("");
    } catch (error) {
      console.error("Failed to create project:", error);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-white mb-2">AI App Builder</h1>
          <p className="text-slate-400 text-lg">Build React apps with AI assistance</p>
        </div>

        {/* New Project Form */}
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-6 mb-12">
          <h2 className="text-xl font-semibold text-white mb-4">Create New Project</h2>
          <form onSubmit={handleCreateProject} className="flex gap-2">
            <input
              type="text"
              placeholder="Project name..."
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              className="flex-1 px-4 py-2 bg-slate-700 border border-slate-600 rounded text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={creating || !newProjectName.trim()}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 text-white font-medium rounded transition"
            >
              {creating ? "Creating..." : "Create"}
            </button>
          </form>
        </div>

        {/* Projects Grid */}
        {loading ? (
          <div className="text-center text-slate-400">Loading projects...</div>
        ) : projects.length === 0 ? (
          <div className="text-center text-slate-400 py-12">
            No projects yet. Create one to get started!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <Link key={project.id} href={`/builder/${project.id}`}>
                <div className="bg-slate-800 border border-slate-700 hover:border-blue-500 rounded-lg p-6 cursor-pointer transition transform hover:scale-105">
                  <h3 className="text-lg font-semibold text-white mb-2">{project.name}</h3>
                  {project.description && (
                    <p className="text-slate-400 text-sm mb-4">{project.description}</p>
                  )}
                  <div className="flex justify-between items-center text-xs text-slate-500">
                    <span>ID: {project.id}</span>
                    <span>{new Date(project.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
