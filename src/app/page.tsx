"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, FolderPlusIcon, SparklesIcon } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { Sidebar } from "@/components/shell/Sidebar";
import { Topbar } from "@/components/shell/Topbar";
import { Panel } from "@/components/ui/Panel";
import { createProject, listProjects } from "@/lib/api";
import { Project } from "@/types";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [newProjectName, setNewProjectName] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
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

    loadProjects();
  }, []);

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    if (!newProjectName.trim()) {
      return;
    }

    setCreating(true);
    try {
      const project = await createProject(newProjectName);
      setProjects((currentProjects) => [...currentProjects, project]);
      setNewProjectName("");
    } catch (error) {
      console.error("Failed to create project:", error);
    } finally {
      setCreating(false);
    }
  }

  return (
    <AppShell
      sidebar={
        <Sidebar
          title="Builder Merge"
          subtitle="One local builder app with a stronger shell, structured agent streaming, and project-safe file tools."
          sections={[
            {
              title: "Workspace",
              items: [
                {
                  href: "/",
                  label: "Projects",
                  description: "Create a project and jump into the active builder workspace.",
                  active: true,
                },
              ],
            },
            {
              title: "What lives here",
              items: [
                {
                  href: "/",
                  label: "Local sandbox",
                  description: "Projects stay isolated behind the backend file boundary rules.",
                  active: false,
                },
              ],
            },
          ]}
          footer={
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-sm font-medium text-white">Projects in this workspace</div>
              <p className="mt-1 text-sm text-slate-400">
                {loading
                  ? "Loading project count..."
                  : `${projects.length} project${projects.length === 1 ? "" : "s"} available`}
              </p>
            </div>
          }
        />
      }
      header={
        <Topbar
          eyebrow="Project Studio"
          title="Builder workspace index"
          description="Create a local app project, open the builder, and let the agent inspect or modify files inside the project sandbox."
          actions={
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-slate-300">
              Structured agent streaming is enabled in this merge branch.
            </div>
          }
        />
      }
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Panel
          title="Create a project"
          description="New projects get a dedicated workspace folder, metadata, and builder session."
        >
          <form onSubmit={handleCreateProject} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              placeholder="Project name"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-white placeholder:text-slate-500 focus:border-cyan-300/40 focus:outline-none"
            />
            <button
              type="submit"
              disabled={creating || !newProjectName.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-cyan-400 px-5 py-3 font-medium text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FolderPlusIcon className="h-4 w-4" />
              {creating ? "Creating..." : "Create project"}
            </button>
          </form>
        </Panel>

        <Panel
          title="What changed in the merge"
          description="This branch keeps the builder backend and adopts the stronger shell and stream-driven agent surface."
        >
          <div className="grid gap-3">
            {[
              "Unified shell and topbar across the project index and builder route.",
              "Structured agent responses now support status, tool, and code blocks.",
              "Project file navigation and previews stay tied to the backend sandbox.",
            ].map((item) => (
              <div
                key={item}
                className="flex items-start gap-3 rounded-2xl border border-white/10 bg-slate-950/70 p-4"
              >
                <SparklesIcon className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                <p className="text-sm leading-6 text-slate-300">{item}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel
          title="Projects"
          description="Open a project to launch the builder workspace, browse files, and chat with the agent."
          className="xl:col-span-2"
        >
          {loading ? (
            <div className="py-12 text-center text-slate-400">Loading projects...</div>
          ) : projects.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              No projects yet. Create one to get started.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {projects.map((project) => (
                <Link
                  key={project.id}
                  href={`/builder/${project.id}`}
                  className="group rounded-3xl border border-white/10 bg-slate-950/70 p-5 transition hover:border-cyan-300/40 hover:bg-slate-950"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-white">{project.name}</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        {project.description ||
                          "No description yet. Open the project and let the agent scaffold the first files."}
                      </p>
                    </div>
                    <ArrowRightIcon className="h-5 w-5 text-slate-500 transition group-hover:text-cyan-300" />
                  </div>

                  <div className="mt-6 flex items-center justify-between text-xs uppercase tracking-[0.2em] text-slate-500">
                    <span>{project.id}</span>
                    <span>{new Date(project.created_at).toLocaleDateString()}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </AppShell>
  );
}
