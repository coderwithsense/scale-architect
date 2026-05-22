"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getProjects, deleteProject } from "@/lib/store";
import type { Project } from "@/data/types";
import { SCALE_LEVELS } from "@/data/levels";

const CATEGORY_COLORS: Record<string, string> = {
  messaging: "bg-blue-500/15 text-blue-400",
  ecommerce: "bg-emerald-500/15 text-emerald-400",
  streaming: "bg-purple-500/15 text-purple-400",
  social: "bg-pink-500/15 text-pink-400",
  saas: "bg-amber-500/15 text-amber-400",
  gaming: "bg-red-500/15 text-red-400",
  other: "bg-gray-500/15 text-gray-400",
};

function CategoryBadge({ category }: { category: string }) {
  const colors = CATEGORY_COLORS[category] ?? CATEGORY_COLORS.other;
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${colors}`}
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

  useEffect(() => {
    setProjects(getProjects());
    setLoaded(true);
  }, []);

  function handleDelete(id: string) {
    if (!confirm("Delete this project? This cannot be undone.")) return;
    deleteProject(id);
    setProjects(getProjects());
  }

  if (!loaded) return null;

  return (
    <main className="flex-1 px-6 py-12 max-w-5xl mx-auto w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-3xl font-bold text-text-primary">My Projects</h1>
          <p className="mt-1 text-text-secondary text-sm">
            Your architecture design projects
          </p>
        </div>
        <Link
          href="/projects/new"
          className="rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-accent-hover transition"
        >
          + New Project
        </Link>
      </div>

      {/* Empty state */}
      {projects.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-border-default bg-bg-surface py-24 px-6 text-center">
          <div className="text-5xl mb-4 opacity-40">&#128736;</div>
          <h2 className="text-xl font-semibold text-text-primary">
            No projects yet
          </h2>
          <p className="mt-2 text-text-secondary text-sm max-w-md">
            Create your first project to start designing and scaling an
            architecture from 100 users to 1 million.
          </p>
          <Link
            href="/projects/new"
            className="mt-6 rounded-lg bg-accent px-6 py-3 text-sm font-medium text-white hover:bg-accent-hover transition"
          >
            Create your first project
          </Link>
        </div>
      )}

      {/* Project cards */}
      {projects.length > 0 && (
        <div className="grid gap-4">
          {projects.map((project) => (
            <div
              key={project.id}
              className="group relative rounded-xl border border-border-default bg-bg-surface hover:bg-bg-elevated transition"
            >
              <Link
                href={`/projects/${project.id}`}
                className="block px-6 py-5"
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
                      <p className="mt-1.5 text-sm text-text-secondary line-clamp-2">
                        {project.description}
                      </p>
                    )}
                    <div className="mt-3 flex items-center gap-4 text-xs text-text-muted">
                      <span>Level {project.currentLevel} &middot; {levelLabel(project.currentLevel)}</span>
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
                className="absolute top-4 right-4 rounded-md p-1.5 text-text-muted opacity-0 group-hover:opacity-100 hover:bg-red-500/15 hover:text-red-400 transition"
                title="Delete project"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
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
    </main>
  );
}
