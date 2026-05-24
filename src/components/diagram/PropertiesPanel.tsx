"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { CATALOG_BY_TYPE } from "@/data/catalog";
import ConfirmModal from "@/components/ui/ConfirmModal";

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
  const [deleteOpen, setDeleteOpen] = useState(false);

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
        <div className="text-center px-8">
          <div className="w-14 h-14 rounded-xl bg-bg-surface border border-border-default flex items-center justify-center mx-auto mb-4">
            <span className="text-text-muted text-xl">?</span>
          </div>
          <p className="text-sm font-medium text-text-secondary">Select a component</p>
          <p className="text-xs text-text-muted mt-2 leading-relaxed">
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
    toast.success("Changes saved");
  };

  return (
    <aside className="w-80 bg-bg-base border-l border-border-default flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="px-5 pt-5 pb-4 border-b border-border-subtle">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
          Properties
        </h2>
        <p className="text-sm font-medium text-text-secondary mt-1 truncate">
          {catalog?.name ?? component.type}
        </p>
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
        {/* Label */}
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Label
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg bg-bg-surface border border-border-default
                       text-text-primary focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] focus:border-[#8B5CF6]/50"
          />
        </div>

        {/* Type info (read-only) */}
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Type
          </label>
          <p className="text-sm text-text-muted">
            {component.type.replace(/_/g, " ")}
          </p>
          {catalog && (
            <p className="text-xs text-text-muted mt-1.5 leading-relaxed">{catalog.description}</p>
          )}
        </div>

        {/* Instances */}
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Instances
          </label>
          <input
            type="number"
            min={1}
            value={instances}
            onChange={(e) => setInstances(Math.max(1, Number(e.target.value)))}
            className="w-full px-3 py-2 text-sm rounded-lg bg-bg-surface border border-border-default
                       text-text-primary focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] focus:border-[#8B5CF6]/50"
          />
        </div>

        {/* Provider */}
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Provider
          </label>
          <input
            type="text"
            placeholder="e.g. AWS, GCP, Vercel..."
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg bg-bg-surface border border-border-default
                       text-text-primary placeholder:text-text-muted
                       focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] focus:border-[#8B5CF6]/50"
          />
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Notes
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Design notes..."
            className="w-full px-3 py-2 text-sm rounded-lg bg-bg-surface border border-border-default
                       text-text-primary placeholder:text-text-muted resize-none
                       focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] focus:border-[#8B5CF6]/50"
          />
        </div>

        {/* Scale hints */}
        {Object.keys(scaleNotes).length > 0 && (
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-2">
              Scale Hints
            </label>
            <div className="space-y-2">
              {Object.entries(scaleNotes).map(([users, note]) => (
                <div
                  key={users}
                  className="flex gap-2.5 text-xs rounded-lg bg-bg-surface border border-border-subtle px-3 py-2.5"
                >
                  <span className="text-[#8B5CF6] font-mono shrink-0 font-medium">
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
      <div className="px-5 py-4 border-t border-border-subtle space-y-3">
        <button
          onClick={handleSave}
          className="w-full py-2.5 text-sm font-semibold rounded-lg
                     bg-[#8B5CF6] text-white hover:bg-[#7C3AED]
                     transition-colors cursor-pointer"
        >
          Save Changes
        </button>
        <button
          onClick={() => setDeleteOpen(true)}
          className="w-full py-2 text-sm font-medium
                     text-text-muted hover:text-red-400
                     transition-colors cursor-pointer"
        >
          Delete Component
        </button>
      </div>

      <ConfirmModal
        isOpen={deleteOpen}
        onConfirm={() => {
          onDelete(component.id);
          setDeleteOpen(false);
          toast.success("Component removed");
        }}
        onCancel={() => setDeleteOpen(false)}
        title="Delete Component"
        description="Remove this component and all its connections?"
        confirmText="Delete"
        variant="danger"
      />
    </aside>
  );
}
