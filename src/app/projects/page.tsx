"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { getProjects, deleteProject } from "@/lib/store";
import type { Project } from "@/data/types";
import { SCALE_LEVELS } from "@/data/levels";
import ConfirmModal from "@/components/ui/ConfirmModal";

const CATEGORY_COLORS: Record<string, string> = {
  messaging: "bg-blue-500/10 text-blue-400",
  ecommerce: "bg-emerald-500/10 text-emerald-400",
  streaming: "bg-purple-500/10 text-purple-400",
  social: "bg-pink-500/10 text-pink-400",
  saas: "bg-amber-500/10 text-amber-400",
  gaming: "bg-red-500/10 text-red-400",
  other: "bg-gray-500/10 text-gray-400",
};

function CategoryBadge({ category }: { category: string }) {
  const colors = CATEGORY_COLORS[category] ?? CATEGORY_COLORS.other;
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize tracking-wide ${colors}`}
    >
      {category}
    </span>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function levelLabel(level: number) {
  const l = SCALE_LEVELS.find((s) => s.ordinal === level);
  return l ? `${l.name} (${l.userCountLabel})` : `Level ${level}`;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  useEffect(() => {
    setProjects(getProjects());
    setLoaded(true);
  }, []);

  function handleDelete(id: string) {
    setDeleteTarget(id);
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    deleteProject(deleteTarget);
    setProjects(getProjects());
    setDeleteTarget(null);
    toast.success("Project deleted");
  }

  if (!loaded) return null;

  return (
    <main className="flex-1 px-6 py-12 max-w-4xl mx-auto w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-text-primary">
          Projects
        </h1>
        <Link
          href="/projects/new"
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-accent/20 hover:bg-accent-hover transition-all"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Project
        </Link>
      </div>

      {/* Empty state */}
      {projects.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-border-default bg-bg-surface py-28 px-8 text-center">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-accent"
            >
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-text-primary">
            No projects yet
          </h2>
          <p className="mt-2 text-text-secondary text-sm max-w-sm leading-relaxed">
            Create your first project to start designing and scaling an
            architecture from 100 users to 1 million.
          </p>
          <Link
            href="/projects/new"
            className="mt-8 rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-accent/20 hover:bg-accent-hover transition-all"
          >
            Create your first project
          </Link>
        </div>
      )}

      {/* Project cards */}
      {projects.length > 0 && (
        <div className="grid gap-3">
          {projects.map((project) => (
            <div
              key={project.id}
              className="group relative rounded-xl border border-border-default bg-bg-surface hover:border-accent/30 transition-all duration-200"
            >
              <Link
                href={`/projects/${project.id}`}
                className="block p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-3">
                      <h2 className="text-lg font-semibold text-text-primary truncate">
                        {project.title}
                      </h2>
                      <CategoryBadge category={project.category} />
                    </div>
                    {project.description && (
                      <p className="mt-2 text-sm text-text-secondary line-clamp-2 leading-relaxed">
                        {project.description}
                      </p>
                    )}
                    <div className="mt-3 flex items-center gap-4 text-xs text-text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent/60" />
                        Level {project.currentLevel} &middot; {levelLabel(project.currentLevel)}
                      </span>
                      <span>Updated {formatDate(project.updatedAt)}</span>
                    </div>
                  </div>
                </div>
              </Link>

              {/* Delete button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(project.id);
                }}
                className="absolute top-4 right-4 rounded-lg p-2 text-text-muted opacity-0 group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-400 transition-all duration-200"
                title="Delete project"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  <line x1="10" y1="11" x2="10" y2="17" />
                  <line x1="14" y1="11" x2="14" y2="17" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={deleteTarget !== null}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        title="Delete Project"
        description="This will permanently delete this project and all its designs."
        confirmText="Delete"
        variant="danger"
      />
    </main>
  );
}
