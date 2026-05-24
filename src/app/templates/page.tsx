"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { ARCHITECTURE_TEMPLATES, type ArchitectureTemplate } from "@/data/templates";
import { createProject, getDesign, saveDesign } from "@/lib/store";
import { SCALE_LEVELS } from "@/data/levels";

// --- Helpers -----------------------------------------------------------------

const CATEGORY_COLORS: Record<string, string> = {
  streaming: "bg-purple-500/10 text-purple-400",
  "ride-sharing": "bg-emerald-500/10 text-emerald-400",
  messaging: "bg-blue-500/10 text-blue-400",
  social: "bg-orange-500/10 text-orange-400",
};

const DIFFICULTY_COLORS: Record<string, string> = {
  beginner: "bg-emerald-500/10 text-emerald-400",
  intermediate: "bg-yellow-500/10 text-yellow-400",
  advanced: "bg-purple-500/10 text-purple-400",
};

function Badge({ label, colorClass }: { label: string; colorClass: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide ${colorClass}`}
    >
      {label}
    </span>
  );
}

// --- Template Card -----------------------------------------------------------

function TemplateCard({
  template,
  onSelect,
}: {
  template: ArchitectureTemplate;
  onSelect: (t: ArchitectureTemplate) => void;
}) {
  const levelInfo = SCALE_LEVELS.find((l) => l.ordinal === template.scaleLevel);

  return (
    <button
      onClick={() => onSelect(template)}
      className="group rounded-xl border border-border-default bg-bg-surface p-6 text-left transition-all duration-200 hover:border-accent/30 hover:shadow-lg hover:shadow-accent/5"
    >
      <div className="flex items-start justify-between mb-4">
        <h3 className="text-lg font-semibold text-text-primary group-hover:text-accent transition-colors">
          {template.name}
        </h3>
        <Badge
          label={template.difficulty}
          colorClass={DIFFICULTY_COLORS[template.difficulty]}
        />
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <Badge
          label={template.category}
          colorClass={CATEGORY_COLORS[template.category] ?? "bg-gray-500/10 text-gray-400"}
        />
        {levelInfo && (
          <Badge
            label={`Level ${template.scaleLevel} -- ${levelInfo.userCountLabel}`}
            colorClass="bg-accent/10 text-accent"
          />
        )}
      </div>

      <p className="text-sm text-text-secondary leading-relaxed mb-5">
        {template.description}
      </p>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-xs text-text-muted">
          <span>{template.components.length} components</span>
          <span>{template.connections.length} connections</span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          Clone
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </span>
      </div>
    </button>
  );
}

// --- Detail Modal ------------------------------------------------------------

function TemplateModal({
  template,
  onClose,
  onClone,
  cloning,
}: {
  template: ArchitectureTemplate;
  onClose: () => void;
  onClone: () => void;
  cloning: boolean;
}) {
  const levelInfo = SCALE_LEVELS.find((l) => l.ordinal === template.scaleLevel);

  // Group components by type for a summary
  const typeCounts: Record<string, number> = {};
  for (const comp of template.components) {
    typeCounts[comp.label] = (typeCounts[comp.label] ?? 0) + 1;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      {/* backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* dialog */}
      <div className="relative w-full max-w-lg rounded-2xl border border-border-default bg-bg-surface p-8 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 rounded-lg p-1.5 text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-all"
          aria-label="Close"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <h2 className="text-2xl font-bold tracking-tight text-text-primary mb-3">
          {template.name}
        </h2>

        <div className="flex flex-wrap gap-2 mb-5">
          <Badge
            label={template.category}
            colorClass={CATEGORY_COLORS[template.category] ?? "bg-gray-500/10 text-gray-400"}
          />
          <Badge
            label={template.difficulty}
            colorClass={DIFFICULTY_COLORS[template.difficulty]}
          />
          {levelInfo && (
            <Badge
              label={`Level ${template.scaleLevel} -- ${levelInfo.userCountLabel}`}
              colorClass="bg-accent/10 text-accent"
            />
          )}
        </div>

        <p className="text-sm text-text-secondary leading-relaxed mb-7">
          {template.description}
        </p>

        <div className="mb-6">
          <h4 className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-3">
            Components ({template.components.length})
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(typeCounts).map(([label, count]) => (
              <span
                key={label}
                className="rounded-lg border border-border-default bg-bg-elevated px-2.5 py-1 text-xs text-text-secondary"
              >
                {label}
                {count > 1 ? ` x${count}` : ""}
              </span>
            ))}
          </div>
        </div>

        <div className="mb-8">
          <h4 className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-3">
            Connections ({template.connections.length})
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {template.connections.map((conn) => (
              <span
                key={conn.id}
                className={`rounded-lg px-2.5 py-1 text-xs ${
                  conn.style === "async"
                    ? "bg-yellow-500/10 text-yellow-400"
                    : "bg-blue-500/10 text-blue-400"
                }`}
              >
                {conn.label}
              </span>
            ))}
          </div>
        </div>

        <button
          onClick={onClone}
          disabled={cloning}
          className="w-full rounded-lg bg-accent py-3 text-sm font-semibold text-white shadow-lg shadow-accent/20 hover:bg-accent-hover transition-all disabled:opacity-50 disabled:shadow-none"
        >
          {cloning ? "Creating project..." : "Clone to My Projects"}
        </button>
      </div>
    </div>
  );
}

// --- Page --------------------------------------------------------------------

export default function TemplatesPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<ArchitectureTemplate | null>(null);
  const [cloning, setCloning] = useState(false);

  function handleClone() {
    if (!selected) return;
    setCloning(true);

    // Create project
    const project = createProject({
      title: `${selected.name} (Template)`,
      description: selected.description,
      category: selected.category,
    });

    // Get the initial design created for level-1 and populate it with template data
    const scaleLevelId = `level-${selected.scaleLevel}`;
    const design = getDesign(project.id, "level-1");
    if (design) {
      // Remap IDs to fresh UUIDs to avoid collisions
      const idMap = new Map<string, string>();
      const components = selected.components.map((comp) => {
        const newId = crypto.randomUUID();
        idMap.set(comp.id, newId);
        return { ...comp, id: newId };
      });
      const connections = selected.connections.map((conn) => ({
        ...conn,
        id: crypto.randomUUID(),
        fromComponentId: idMap.get(conn.fromComponentId) ?? conn.fromComponentId,
        toComponentId: idMap.get(conn.toComponentId) ?? conn.toComponentId,
      }));

      saveDesign({
        ...design,
        scaleLevelId,
        components,
        connections,
      });
    }

    toast.success(`"${selected.name}" cloned to your projects`);
    router.push(`/projects/${project.id}`);
  }

  return (
    <main className="flex-1 px-6 py-12 max-w-5xl mx-auto w-full">
      {/* Header */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary transition-colors mb-8"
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
          <polyline points="15 18 9 12 15 6" />
        </svg>
        Back to Home
      </Link>

      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-text-primary">
          Templates
        </h1>
        <p className="mt-2 text-text-secondary text-sm leading-relaxed max-w-2xl">
          Pre-built system architectures from real companies. Clone one into your
          projects to explore, modify, and learn how they scale.
        </p>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {ARCHITECTURE_TEMPLATES.map((tpl) => (
          <TemplateCard key={tpl.id} template={tpl} onSelect={setSelected} />
        ))}
      </div>

      {/* Modal */}
      {selected && (
        <TemplateModal
          template={selected}
          onClose={() => {
            setSelected(null);
            setCloning(false);
          }}
          onClone={handleClone}
          cloning={cloning}
        />
      )}
    </main>
  );
}
