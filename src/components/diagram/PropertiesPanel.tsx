"use client";

import { useEffect, useState } from "react";
import { CATALOG_BY_TYPE } from "@/data/catalog";

interface ComponentData {
  id: string;
  type: string;
  label: string;
  config: {
    instances?: number;
    provider?: string;
    notes?: string;
    [key: string]: unknown;
  };
}

interface PropertiesPanelProps {
  component: ComponentData | null;
  onUpdate: (id: string, updates: { label?: string; config?: object }) => void;
  onDelete: (id: string) => void;
}

export default function PropertiesPanel({
  component,
  onUpdate,
  onDelete,
}: PropertiesPanelProps) {
  const [label, setLabel] = useState("");
  const [instances, setInstances] = useState(1);
  const [provider, setProvider] = useState("");
  const [notes, setNotes] = useState("");

  // Sync local state when selected component changes
  useEffect(() => {
    if (component) {
      setLabel(component.label);
      setInstances(component.config.instances ?? 1);
      setProvider(component.config.provider ?? "");
      setNotes(component.config.notes ?? "");
    }
  }, [component]);

  if (!component) {
    return (
      <aside className="w-80 bg-bg-base border-l border-border-default flex items-center justify-center h-full">
        <div className="text-center px-6">
          <div className="w-12 h-12 rounded-full bg-bg-surface border border-border-default flex items-center justify-center mx-auto mb-3">
            <span className="text-text-muted text-lg">?</span>
          </div>
          <p className="text-sm text-text-secondary">Select a component</p>
          <p className="text-xs text-text-muted mt-1">
            Click a node on the canvas to view and edit its properties.
          </p>
        </div>
      </aside>
    );
  }

  const catalog = CATALOG_BY_TYPE[component.type];
  const scaleNotes = catalog?.scaleNotes ?? {};

  const handleSave = () => {
    onUpdate(component.id, {
      label,
      config: { instances, provider, notes },
    });
  };

  return (
    <aside className="w-80 bg-bg-base border-l border-border-default flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-border-subtle">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
          Properties
        </h2>
        <p className="text-sm text-text-secondary mt-0.5 truncate">
          {catalog?.name ?? component.type}
        </p>
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {/* Label */}
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1">
            Label
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="w-full px-2.5 py-1.5 text-sm rounded-md bg-bg-surface border border-border-default
                       text-text-primary focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>

        {/* Type info (read-only) */}
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1">
            Type
          </label>
          <p className="text-sm text-text-muted">
            {component.type.replace(/_/g, " ")}
          </p>
          {catalog && (
            <p className="text-xs text-text-muted mt-1">{catalog.description}</p>
          )}
        </div>

        {/* Instances */}
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1">
            Instances
          </label>
          <input
            type="number"
            min={1}
            value={instances}
            onChange={(e) => setInstances(Math.max(1, Number(e.target.value)))}
            className="w-full px-2.5 py-1.5 text-sm rounded-md bg-bg-surface border border-border-default
                       text-text-primary focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>

        {/* Provider */}
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1">
            Provider
          </label>
          <input
            type="text"
            placeholder="e.g. AWS, GCP, Vercel..."
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            className="w-full px-2.5 py-1.5 text-sm rounded-md bg-bg-surface border border-border-default
                       text-text-primary placeholder:text-text-muted
                       focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1">
            Notes
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Design notes..."
            className="w-full px-2.5 py-1.5 text-sm rounded-md bg-bg-surface border border-border-default
                       text-text-primary placeholder:text-text-muted resize-none
                       focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>

        {/* Scale hints */}
        {Object.keys(scaleNotes).length > 0 && (
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Scale Hints
            </label>
            <div className="space-y-1.5">
              {Object.entries(scaleNotes).map(([users, note]) => (
                <div
                  key={users}
                  className="flex gap-2 text-xs rounded-md bg-bg-surface border border-border-subtle px-2.5 py-2"
                >
                  <span className="text-accent font-mono shrink-0 font-medium">
                    {Number(users).toLocaleString()}
                  </span>
                  <span className="text-text-secondary">{note}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="px-4 py-3 border-t border-border-subtle space-y-2">
        <button
          onClick={handleSave}
          className="w-full py-2 text-sm font-medium rounded-md
                     bg-accent text-white hover:bg-accent-hover
                     transition-colors cursor-pointer"
        >
          Save Changes
        </button>
        <button
          onClick={() => onDelete(component.id)}
          className="w-full py-2 text-sm font-medium rounded-md
                     bg-red-500/10 text-red-400 border border-red-500/20
                     hover:bg-red-500/20 transition-colors cursor-pointer"
        >
          Delete Component
        </button>
      </div>
    </aside>
  );
}
