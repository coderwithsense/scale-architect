"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";

/** Color map for category-based icon backgrounds */
const TYPE_COLORS: Record<string, string> = {
  client: "#6366f1",       // indigo
  api_server: "#3b82f6",   // blue
  load_balancer: "#8b5cf6", // violet
  cdn: "#06b6d4",          // cyan
  api_gateway: "#f59e0b",  // amber
  database: "#10b981",     // emerald
  nosql_database: "#14b8a6", // teal
  cache: "#ef4444",        // red
  object_storage: "#64748b", // slate
  search_engine: "#f97316", // orange
  queue: "#a855f7",        // purple
  worker: "#ec4899",       // pink
  message_broker: "#84cc16", // lime
};

export interface ComponentNodeData {
  type: string;
  label: string;
  config: Record<string, unknown>;
  [key: string]: unknown;
}

function ComponentNodeInner({ data, selected }: NodeProps) {
  const nodeData = data as unknown as ComponentNodeData;
  const color = TYPE_COLORS[nodeData.type] ?? "#4f8ff7";
  const letter = (nodeData.type ?? "?")[0].toUpperCase();

  return (
    <div
      className={`
        relative px-4 py-3 min-w-[140px] rounded-lg border shadow-lg
        bg-bg-surface border-border-default
        transition-shadow duration-150
        ${selected ? "ring-2 ring-accent shadow-[0_0_12px_rgba(79,143,247,0.35)]" : ""}
      `}
    >
      {/* Target handle — top */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-2.5 !h-2.5 !bg-accent !border-bg-surface !border-2 !-top-1.5"
      />

      <div className="flex items-center gap-2.5">
        {/* Icon placeholder */}
        <div
          className="w-8 h-8 rounded-md flex items-center justify-center text-sm font-bold text-white shrink-0"
          style={{ backgroundColor: color }}
        >
          {letter}
        </div>

        <div className="min-w-0">
          <div className="text-sm font-medium text-text-primary truncate">
            {nodeData.label}
          </div>
          <div className="text-[11px] text-text-muted truncate">
            {nodeData.type.replace(/_/g, " ")}
          </div>
        </div>
      </div>

      {/* Source handle — bottom */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-2.5 !h-2.5 !bg-accent !border-bg-surface !border-2 !-bottom-1.5"
      />
    </div>
  );
}

export const ComponentNode = memo(ComponentNodeInner);
export default ComponentNode;
